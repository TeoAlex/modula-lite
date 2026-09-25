<?php
/**
 * REST: media folder collection (flat CRUD).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\Folder_Repository;
use WPChill\Folders\Folders\Wpdb_Folder_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Memberships\Wpdb_Membership_Repository;
use WPChill\Folders\Objects\Wp_Attachment_Object_Provider;
use WPChill\Folders\Plugin;
use WPChill\Folders\Storage\Folder_Transfer_State;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folders_Controller
 */
final class Folders_Controller {

	/**
	 * @var Folder_Service|null
	 */
	private static $service = null;

	/**
	 * @var Membership_Service|null
	 */
	private static $membership_service = null;

	/**
	 * @var Folder_Repository|null
	 */
	private static $folder_repository = null;

	/**
	 * @return Folder_Repository
	 */
	public static function folder_repository() {
		if ( null === self::$folder_repository ) {
			self::$folder_repository = new Wpdb_Folder_Repository();
		}
		return self::$folder_repository;
	}

	/**
	 * @return void
	 */
	public static function register_routes() {
		if ( ! function_exists( 'register_rest_route' ) ) {
			return;
		}

		$namespace = WPCHILL_FOLDERS_REST_NAMESPACE;

		register_rest_route(
			$namespace,
			'/folders',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_folders' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'create_folder' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'name'          => array(
							'required'          => true,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
						'parent_id'     => array(
							'required' => false,
							'type'     => 'integer',
						),
						'menu_order'    => array(
							'required' => false,
							'type'     => 'integer',
						),
						'connection_id' => array(
							'required'          => false,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
						'remote_prefix' => array(
							'required'          => false,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
					),
				),
			)
		);

		register_rest_route(
			$namespace,
			'/folders/tree',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_folder_tree' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			$namespace,
			'/folders/(?P<id>\d+)',
			array(
				array(
					'methods'             => 'PATCH',
					'callback'            => array( __CLASS__, 'update_folder' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'name'       => array(
							'required'          => false,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
						'parent_id'  => array(
							'required' => false,
							'type'     => 'integer',
						),
						'menu_order' => array(
							'required' => false,
							'type'     => 'integer',
						),
					),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'delete_folder' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
			)
		);
	}

	/**
	 * @return bool|\WP_Error
	 */
	public static function can_manage() {
		return Status_Controller::can_view_status();
	}

	/**
	 * @return Folder_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			$connections    = null;
			$transfer_state = null;
			if ( self::storage_enabled() ) {
				$connections    = Connections_Controller::service();
				$transfer_state = new Folder_Transfer_State();
			}
			self::$service = new Folder_Service(
				self::folder_repository(),
				new Wpdb_Membership_Repository(),
				$connections,
				$transfer_state
			);
		}
		return self::$service;
	}

	/**
	 * @param Folder_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_service( Folder_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @return Membership_Service
	 */
	public static function membership_service() {
		if ( null === self::$membership_service ) {
			$service = new Membership_Service(
				new Wpdb_Membership_Repository(),
				self::folder_repository(),
				new Wp_Attachment_Object_Provider()
			);
			$service->set_favorites( Favorites_Controller::service()->repository() );
			self::$membership_service = $service;
		}
		return self::$membership_service;
	}

	/**
	 * @param Membership_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_membership_service( Membership_Service $service ) {
		self::$membership_service = $service;
	}

	/**
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function list_folders() {
		return rest_ensure_response( self::service()->list_flat() );
	}

	/**
	 * @return \WP_REST_Response|array{tree:array[],all_count:int,uncategorized_count:int}
	 */
	public static function list_folder_tree() {
		$payload = self::membership_service()->tree_payload( self::service()->list_tree() );
		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $payload );
		}
		return $payload;
	}

	/**
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function create_folder( $request ) {
		$input = array(
			'name' => $request->get_param( 'name' ),
		);
		if ( null !== $request->get_param( 'parent_id' ) ) {
			$input['parent_id'] = $request->get_param( 'parent_id' );
		}
		if ( null !== $request->get_param( 'menu_order' ) ) {
			$input['menu_order'] = $request->get_param( 'menu_order' );
		}
		$connection_id = $request->get_param( 'connection_id' );
		if ( null !== $connection_id && '' !== trim( (string) $connection_id ) ) {
			if ( ! self::storage_enabled() ) {
				$message = function_exists( '__' )
					? __( 'Storage is not enabled.', 'wpchill-folders' )
					: 'Storage is not enabled.';
				return new \WP_Error(
					'wpchill_folders_storage_disabled',
					$message,
					array( 'status' => 404 )
				);
			}
			$input['connection_id'] = $connection_id;
		}
		$remote_prefix = $request->get_param( 'remote_prefix' );
		if ( null !== $remote_prefix && '' !== trim( (string) $remote_prefix ) ) {
			if ( ! self::storage_enabled() ) {
				$message = function_exists( '__' )
					? __( 'Storage is not enabled.', 'wpchill-folders' )
					: 'Storage is not enabled.';
				return new \WP_Error(
					'wpchill_folders_storage_disabled',
					$message,
					array( 'status' => 404 )
				);
			}
			$input['remote_prefix'] = $remote_prefix;
		}

		$result = self::service()->create( $input );
		if ( self::is_service_error( $result ) ) {
			return $result;
		}
		return rest_ensure_response( $result );
	}

	/**
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function update_folder( $request ) {
		$input = array();
		if ( null !== $request->get_param( 'name' ) ) {
			$input['name'] = $request->get_param( 'name' );
		}
		if ( $request->has_param( 'parent_id' ) ) {
			$input['parent_id'] = $request->get_param( 'parent_id' );
		}
		if ( $request->has_param( 'menu_order' ) ) {
			$input['menu_order'] = $request->get_param( 'menu_order' );
		}

		if ( empty( $input ) ) {
			return new \WP_Error(
				'wpchill_folders_empty_update',
				'Provide at least one of name, parent_id, or menu_order.',
				array( 'status' => 400 )
			);
		}

		$result = self::service()->update( (int) $request['id'], $input );
		if ( self::is_service_error( $result ) ) {
			return $result;
		}
		return rest_ensure_response( $result );
	}

	/**
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function delete_folder( $request ) {
		$result = self::service()->delete( (int) $request['id'] );
		if ( self::is_service_error( $result ) ) {
			return $result;
		}
		return rest_ensure_response(
			array(
				'deleted' => true,
				'id'      => (int) $request['id'],
			)
		);
	}

	/**
	 * @param mixed $result Service result.
	 * @return bool
	 */
	private static function is_service_error( $result ) {
		if ( function_exists( 'is_wp_error' ) && \is_wp_error( $result ) ) {
			return true;
		}
		return is_array( $result ) && isset( $result['code'], $result['message'] );
	}

	/**
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}
}
