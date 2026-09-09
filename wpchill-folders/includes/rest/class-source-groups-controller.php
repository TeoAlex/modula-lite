<?php
/**
 * REST: registered source groups (storage entitlement required).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Plugin;
use WPChill\Folders\Storage\Ingest_Service;
use WPChill\Folders\Storage\Library_Offload_Service;
use WPChill\Folders\Storage\Offload_Transfer_Service;
use WPChill\Folders\Storage\Option_Provider_Map_Repository;
use WPChill\Folders\Storage\Provider_Map_Repository;
use WPChill\Folders\Storage\S3_Compatible_Object_Store;
use WPChill\Folders\Storage\S3_Compatible_Source_Group_List_Adapter;
use WPChill\Folders\Storage\Source_Group_List_Adapter;
use WPChill\Folders\Storage\WordPress_Image_Size_Key;

defined( 'ABSPATH' ) || exit;

/**
 * Class Source_Groups_Controller
 */
final class Source_Groups_Controller {

	/**
	 * @var Ingest_Service|null
	 */
	private static $ingest_service = null;

	/**
	 * @var Provider_Map_Repository|null
	 */
	private static $provider_maps = null;

	/**
	 * @var Offload_Transfer_Service|null
	 */
	private static $transfer_service = null;

	/**
	 * @var Library_Offload_Service|null
	 */
	private static $offload_service = null;

	/**
	 * @var Folder_Service|null
	 */
	private static $folder_service = null;

	/**
	 * @return void
	 */
	public static function register_routes() {
		if ( ! function_exists( 'register_rest_route' ) ) {
			return;
		}

		if ( ! self::storage_enabled() ) {
			return;
		}

		register_rest_route(
			WPCHILL_FOLDERS_REST_NAMESPACE,
			'/source-groups',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'get_source_groups' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
			)
		);

		register_rest_route(
			WPCHILL_FOLDERS_REST_NAMESPACE,
			'/source-groups/(?P<id>[a-zA-Z0-9\-]+)/children',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'get_children' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => array(
					'parent_key' => array(
						'required'          => false,
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);

		register_rest_route(
			WPCHILL_FOLDERS_REST_NAMESPACE,
			'/source-groups/(?P<id>[a-zA-Z0-9\-]+)/ingest',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'ingest' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => array(
					'key'       => array(
						'required'          => true,
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
					'folder_id' => array(
						'required'          => false,
						'type'              => 'integer',
						'sanitize_callback' => 'absint',
					),
				),
			)
		);

		register_rest_route(
			WPCHILL_FOLDERS_REST_NAMESPACE,
			'/source-groups/(?P<id>[a-zA-Z0-9\-]+)/transfer',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'transfer' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => array(
					'parent_key' => array(
						'required'          => false,
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);

		register_rest_route(
			WPCHILL_FOLDERS_REST_NAMESPACE,
			'/source-groups/(?P<id>[a-zA-Z0-9\-]+)/offload',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'offload' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => array(
					'scope'          => array(
						'required'          => true,
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
					'attachment_ids' => array(
						'required'          => false,
						'type'              => 'array',
						'sanitize_callback' => array( __CLASS__, 'sanitize_attachment_ids' ),
					),
					'folder'         => array(
						'required'          => false,
						'sanitize_callback' => array( __CLASS__, 'sanitize_offload_folder' ),
					),
					'after'          => array(
						'required'          => false,
						'type'              => 'integer',
						'sanitize_callback' => 'absint',
					),
					'limit'          => array(
						'required'          => false,
						'type'              => 'integer',
						'sanitize_callback' => 'absint',
					),
				),
			)
		);
	}

	/**
	 * @param Ingest_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_ingest_service( Ingest_Service $service ) {
		self::$ingest_service = $service;
	}

	/**
	 * @param Provider_Map_Repository $maps Maps override (tests).
	 * @return void
	 */
	public static function set_provider_maps( Provider_Map_Repository $maps ) {
		self::$provider_maps = $maps;
	}

	/**
	 * @param Offload_Transfer_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_transfer_service( Offload_Transfer_Service $service ) {
		self::$transfer_service = $service;
	}

	/**
	 * @param Library_Offload_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_offload_service( Library_Offload_Service $service ) {
		self::$offload_service = $service;
	}

	/**
	 * @param Folder_Service $service Folder service override (tests).
	 * @return void
	 */
	public static function set_folder_service( Folder_Service $service ) {
		self::$folder_service = $service;
	}

	/**
	 * @return Ingest_Service
	 */
	public static function ingest_service() {
		if ( null === self::$ingest_service ) {
			self::$ingest_service = new Ingest_Service(
				Connections_Controller::service(),
				self::provider_maps(),
				Folders_Controller::membership_service()
			);
		}
		return self::$ingest_service;
	}

	/**
	 * @return Provider_Map_Repository
	 */
	public static function provider_maps() {
		if ( null === self::$provider_maps ) {
			self::$provider_maps = new Option_Provider_Map_Repository();
		}
		return self::$provider_maps;
	}

	/**
	 * @return Offload_Transfer_Service
	 */
	public static function transfer_service() {
		if ( null === self::$transfer_service ) {
			self::$transfer_service = new Offload_Transfer_Service(
				self::ingest_service(),
				new S3_Compatible_Object_Store(),
				Connections_Controller::service()
			);
		}
		return self::$transfer_service;
	}

	/**
	 * @return Library_Offload_Service
	 */
	public static function offload_service() {
		if ( null === self::$offload_service ) {
			self::$offload_service = new Library_Offload_Service(
				self::transfer_service(),
				self::provider_maps(),
				Folders_Controller::membership_service(),
				Connections_Controller::service()
			);
		}
		return self::$offload_service;
	}

	/**
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function get_source_groups() {
		if ( ! self::storage_enabled() ) {
			if ( function_exists( 'rest_ensure_response' ) ) {
				return new \WP_Error(
					'wpchill_folders_storage_disabled',
					__( 'Storage is not enabled.', 'wpchill-folders' ),
					array( 'status' => 404 )
				);
			}
			return array(
				'code'    => 'wpchill_folders_storage_disabled',
				'message' => 'Storage is not enabled.',
			);
		}

		$payload = self::get_source_groups_payload();

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, 200 );
		}

		return $payload;
	}

	/**
	 * Observable source-group list for the REST seam (also used by CLI tests).
	 *
	 * Saved storage connections are source groups. Host-registered groups
	 * (dummy adapters in tests, later host extras) follow when their ids differ.
	 *
	 * @return array
	 */
	public static function get_source_groups_payload() {
		$groups = array();
		$seen   = array();

		if ( Plugin::is_loaded() && Plugin::instance()->config()->storage() ) {
			foreach ( Connections_Controller::service()->list_all() as $row ) {
				$id = isset( $row['id'] ) ? (string) $row['id'] : '';
				if ( '' === $id || isset( $seen[ $id ] ) ) {
					continue;
				}
				$label       = isset( $row['bucket'] ) ? (string) $row['bucket'] : $id;
				$groups[]    = array(
					'id'    => $id,
					'label' => $label,
				);
				$seen[ $id ] = true;
			}

			foreach ( Plugin::instance()->source_groups()->summaries() as $group ) {
				$id = isset( $group['id'] ) ? (string) $group['id'] : '';
				if ( '' === $id || isset( $seen[ $id ] ) ) {
					continue;
				}
				$groups[]    = array(
					'id'    => $id,
					'label' => (string) $group['label'],
				);
				$seen[ $id ] = true;
			}
		}

		return array(
			'groups' => $groups,
		);
	}

	/**
	 * @param object $request Request with id and optional parent_key.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function get_children( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::error(
				'wpchill_folders_storage_disabled',
				__( 'Storage is not enabled.', 'wpchill-folders' ),
				404
			);
		}

		$payload = self::get_children_payload( $request );
		if ( self::is_error( $payload ) ) {
			return $payload;
		}

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, 200 );
		}

		return $payload;
	}

	/**
	 * Prefix-scoped children for a source group (live list; does not ingest).
	 *
	 * @param object $request Request with id and optional parent_key.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public static function get_children_payload( $request ) {
		$id         = is_object( $request ) && method_exists( $request, 'get_param' )
			? (string) $request->get_param( 'id' )
			: '';
		$parent_key = '';
		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$raw = $request->get_param( 'parent_key' );
			if ( null !== $raw ) {
				$parent_key = (string) $raw;
			}
		}

		$adapter = self::adapter_for( $id );
		if ( null === $adapter ) {
			return self::error(
				'wpchill_folders_source_group_not_found',
				__( 'Source group not found.', 'wpchill-folders' ),
				404
			);
		}

		$children = $adapter->list_children( $parent_key );
		if ( ! is_array( $children ) ) {
			$children = array();
		}

		$children = WordPress_Image_Size_Key::omit_from_children( $children );
		$children = self::mark_ingested_children( $id, $children );

		$folder_service = self::folder_service();
		if ( null !== $folder_service ) {
			$children = self::merge_folder_residence_children(
				$parent_key,
				$children,
				$folder_service->list_for_connection( $id )
			);
		}

		return array(
			'children' => array_values( $children ),
		);
	}

	/**
	 * Paint storage-residence media folders in place of matching live prefixes.
	 *
	 * Empty folders (WordPress rows with no marker object) still appear. A live
	 * prefix with no media folder stays an unmanaged prefix.
	 *
	 * @param string  $parent_key    Remote prefix of the listing, empty at connection root.
	 * @param array[] $live_children Live delimiter children.
	 * @param array[] $folders       Media folders with storage residence on this connection.
	 * @return array[]
	 */
	public static function merge_folder_residence_children( $parent_key, array $live_children, array $folders ) {
		$folders_here = array();
		foreach ( $folders as $folder ) {
			if ( ! is_array( $folder ) ) {
				continue;
			}
			$prefix = isset( $folder['remote_prefix'] ) ? (string) $folder['remote_prefix'] : '';
			if ( ! self::is_direct_child_prefix( (string) $parent_key, $prefix ) ) {
				continue;
			}
			$folders_here[ $prefix ] = $folder;
		}

		$emitted  = array();
		$prefixes = array();
		$objects  = array();

		foreach ( $live_children as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$kind = isset( $row['kind'] ) ? (string) $row['kind'] : '';
			$key  = isset( $row['key'] ) ? (string) $row['key'] : '';
			if ( 'object' === $kind ) {
				$objects[] = $row;
				continue;
			}
			if ( 'prefix' === $kind && isset( $folders_here[ $key ] ) ) {
				$prefixes[]      = self::present_residence_child( $folders_here[ $key ] );
				$emitted[ $key ] = true;
				continue;
			}
			$prefixes[] = $row;
		}

		foreach ( $folders_here as $key => $folder ) {
			if ( isset( $emitted[ $key ] ) ) {
				continue;
			}
			$prefixes[] = self::present_residence_child( $folder );
		}

		return array_merge( $prefixes, $objects );
	}

	/**
	 * @param object $request Request with id, key, optional folder_id.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function ingest( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::error(
				'wpchill_folders_storage_disabled',
				__( 'Storage is not enabled.', 'wpchill-folders' ),
				404
			);
		}

		$payload = self::ingest_payload( $request );
		if ( self::is_error( $payload ) ) {
			return $payload;
		}

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, 200 );
		}

		return $payload;
	}

	/**
	 * Lazy ingest seam (also used by CLI tests and later offload/bind callers).
	 *
	 * @param object $request Request with id, key, optional folder_id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public static function ingest_payload( $request ) {
		$id        = '';
		$key       = '';
		$folder_id = null;

		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$id  = (string) $request->get_param( 'id' );
			$key = (string) $request->get_param( 'key' );
			$raw = $request->get_param( 'folder_id' );
			if ( null !== $raw && '' !== $raw ) {
				$folder_id = (int) $raw;
			}
		}

		return self::ingest_service()->ingest( $id, $key, $folder_id );
	}

	/**
	 * @param object $request Request with id, optional parent_key, and a file.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function transfer( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::error(
				'wpchill_folders_storage_disabled',
				__( 'Storage is not enabled.', 'wpchill-folders' ),
				404
			);
		}

		$payload = self::transfer_payload( $request );
		if ( self::is_error( $payload ) ) {
			return $payload;
		}

		$prepared = self::prepare_upload_response( $payload );

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $prepared, 200 );
		}

		return $prepared;
	}

	/**
	 * Offload transfer seam (CLI tests and REST). Reuses ingest after the file is on the provider.
	 *
	 * @param object $request Request with id, optional parent_key, and a file.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public static function transfer_payload( $request ) {
		$id         = '';
		$parent_key = '';
		$folder_id  = null;

		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$id  = (string) $request->get_param( 'id' );
			$raw = $request->get_param( 'parent_key' );
			if ( null !== $raw ) {
				$parent_key = (string) $raw;
			}
			$folder_raw = $request->get_param( 'folder_id' );
			if ( null !== $folder_raw && '' !== $folder_raw ) {
				$folder_id = (int) $folder_raw;
			}
		}

		$result = self::transfer_service()->transfer( $id, $parent_key, self::file_from_request( $request ) );
		if ( self::is_error( $result ) ) {
			return $result;
		}

		if ( null !== $folder_id && $folder_id > 0 && isset( $result['attachment_id'] ) ) {
			$assigned = Folders_Controller::membership_service()->assign(
				array(
					'folder_id'   => $folder_id,
					'object_id'   => (int) $result['attachment_id'],
					'object_type' => 'attachment',
				)
			);
			if ( self::is_error( $assigned ) ) {
				return $assigned;
			}
			$result['folder_id'] = $folder_id;
		}

		return $result;
	}

	/**
	 * @param object $request Request with id, scope, optional attachment_ids/folder/after/limit.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function offload( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::error(
				'wpchill_folders_storage_disabled',
				__( 'Storage is not enabled.', 'wpchill-folders' ),
				404
			);
		}

		$payload = self::offload_payload( $request );
		if ( self::is_error( $payload ) ) {
			return $payload;
		}

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, 200 );
		}

		return $payload;
	}

	/**
	 * Library offload seam (CLI tests and REST). Reuses transfer put, ingest, and size-push.
	 *
	 * @param object $request Request with id, scope, optional attachment_ids/folder/after/limit.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public static function offload_payload( $request ) {
		$id    = '';
		$scope = '';
		$args  = array();

		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$id    = (string) $request->get_param( 'id' );
			$scope = (string) $request->get_param( 'scope' );

			$ids = $request->get_param( 'attachment_ids' );
			if ( is_array( $ids ) ) {
				$args['attachment_ids'] = $ids;
			}

			$folder = $request->get_param( 'folder' );
			if ( null !== $folder && '' !== $folder ) {
				$args['folder'] = $folder;
			}

			$after = $request->get_param( 'after' );
			if ( null !== $after && '' !== $after ) {
				$args['after'] = (int) $after;
			}

			$limit = $request->get_param( 'limit' );
			if ( null !== $limit && '' !== $limit ) {
				$args['limit'] = (int) $limit;
			}
		}

		return self::offload_service()->offload( $id, $scope, $args );
	}

	/**
	 * Shape WordPress media uploader (plupload) expects after FileUploaded.
	 *
	 * @param array $payload Transfer result.
	 * @return array{success:bool,data:array}
	 */
	private static function prepare_upload_response( array $payload ) {
		$id = isset( $payload['attachment_id'] ) ? (int) $payload['attachment_id'] : 0;
		if ( $id > 0 && function_exists( 'wp_prepare_attachment_for_js' ) ) {
			$data = wp_prepare_attachment_for_js( $id );
			if ( is_array( $data ) ) {
				return array(
					'success' => true,
					'data'    => $data,
				);
			}
		}

		$url = '';
		if ( $id > 0 && function_exists( 'wp_get_attachment_url' ) ) {
			$found = wp_get_attachment_url( $id );
			$url   = is_string( $found ) ? $found : '';
		}

		$filename = isset( $payload['key'] ) ? basename( (string) $payload['key'] ) : '';

		return array(
			'success' => true,
			'data'    => array(
				'id'       => $id,
				'url'      => $url,
				'filename' => $filename,
			),
		);
	}

	/**
	 * @param object $request Request.
	 * @return array|null
	 */
	private static function file_from_request( $request ) {
		$files = array();
		if ( is_object( $request ) && method_exists( $request, 'get_file_params' ) ) {
			$raw = $request->get_file_params();
			if ( is_array( $raw ) ) {
				$files = $raw;
			}
		}

		foreach ( array( 'file', 'async-upload' ) as $key ) {
			if ( isset( $files[ $key ] ) && is_array( $files[ $key ] ) ) {
				return $files[ $key ];
			}
		}

		return null;
	}

	/**
	 * Flip ingested on object rows that already have a provider map.
	 *
	 * @param string  $connection_id Source group / connection id.
	 * @param array[] $children      List rows.
	 * @return array[]
	 */
	public static function mark_ingested_children( $connection_id, array $children ) {
		$keys = array();
		foreach ( $children as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			if ( isset( $row['kind'], $row['key'] ) && 'object' === $row['kind'] ) {
				$keys[] = (string) $row['key'];
			}
		}

		$ingested = array() === $keys
			? array()
			: self::provider_maps()->ingested_keys( (string) $connection_id, $keys );

		$out = array();
		foreach ( $children as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$key             = isset( $row['key'] ) ? (string) $row['key'] : '';
			$kind            = isset( $row['kind'] ) ? (string) $row['kind'] : '';
			$row['ingested'] = ( 'object' === $kind && isset( $ingested[ $key ] ) );
			$out[]           = $row;
		}

		return $out;
	}

	/**
	 * @param string $id Source group id.
	 * @return \WPChill\Folders\Storage\Source_Group_List_Adapter|null
	 */
	private static function adapter_for( $id ) {
		if ( ! Plugin::is_loaded() ) {
			return null;
		}

		$group = Plugin::instance()->source_groups()->find( $id );
		if ( is_array( $group ) && isset( $group['adapter'] ) && $group['adapter'] instanceof Source_Group_List_Adapter ) {
			return $group['adapter'];
		}

		$row = Connections_Controller::service()->find( $id );
		if ( is_array( $row ) ) {
			return new S3_Compatible_Source_Group_List_Adapter( $row );
		}

		return null;
	}

	/**
	 * @param mixed $value Raw attachment ids.
	 * @return int[]
	 */
	public static function sanitize_attachment_ids( $value ) {
		if ( ! is_array( $value ) ) {
			return array();
		}
		$ids = array();
		foreach ( $value as $id ) {
			$id = absint( $id );
			if ( $id > 0 ) {
				$ids[] = $id;
			}
		}
		return $ids;
	}

	/**
	 * @param mixed $value Raw folder view.
	 * @return string|int
	 */
	public static function sanitize_offload_folder( $value ) {
		if ( is_string( $value ) ) {
			$lower = strtolower( trim( $value ) );
			if ( 'all' === $lower || 'uncategorized' === $lower ) {
				return $lower;
			}
		}
		return absint( $value );
	}

	/**
	 * @param string $code    Code.
	 * @param string $message Message.
	 * @param int    $status  HTTP status.
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private static function error( $code, $message, $status = 400 ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message, array( 'status' => $status ) );
		}
		return array(
			'code'    => $code,
			'message' => $message,
		);
	}

	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	private static function is_error( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return true;
		}
		return is_array( $value ) && isset( $value['code'], $value['message'] );
	}

	/**
	 * @return Folder_Service|null
	 */
	private static function folder_service() {
		if ( null !== self::$folder_service ) {
			return self::$folder_service;
		}

		if ( isset( $GLOBALS['wpdb'] ) && is_object( $GLOBALS['wpdb'] ) ) {
			return Folders_Controller::service();
		}

		return null;
	}

	/**
	 * @param array $folder Presented media folder row.
	 * @return array
	 */
	private static function present_residence_child( array $folder ) {
		return array(
			'key'       => (string) $folder['remote_prefix'],
			'name'      => (string) $folder['name'],
			'kind'      => 'folder',
			'folder_id' => (int) $folder['id'],
			'ingested'  => false,
		);
	}

	/**
	 * Whether $prefix is a direct child of $parent_key (one extra slug segment).
	 *
	 * @param string $parent_key Parent remote prefix, empty at connection root.
	 * @param string $prefix     Candidate remote prefix.
	 * @return bool
	 */
	private static function is_direct_child_prefix( $parent_key, $prefix ) {
		$parent_key = (string) $parent_key;
		$prefix     = (string) $prefix;
		if ( '' === $prefix || $parent_key === $prefix ) {
			return false;
		}
		if ( '/' !== substr( $prefix, -1 ) ) {
			return false;
		}
		if ( '' !== $parent_key ) {
			if ( 0 !== strpos( $prefix, $parent_key ) ) {
				return false;
			}
			$prefix = substr( $prefix, strlen( $parent_key ) );
		}
		$slug = substr( $prefix, 0, -1 );
		return '' !== $slug && false === strpos( $slug, '/' );
	}

	/**
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}
}
