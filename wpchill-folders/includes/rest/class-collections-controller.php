<?php
/**
 * REST: collections (coloured labels). Registered only when Folders entitlement is on.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Collections\Collection_Service;
use WPChill\Folders\Collections\Wpdb_Collection_Repository;
use WPChill\Folders\Memberships\Wpdb_Membership_Repository;

defined( 'ABSPATH' ) || exit;

/**
 * Class Collections_Controller
 */
final class Collections_Controller {

	/**
	 * @var Collection_Service|null
	 */
	private static $service = null;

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
			'/collections',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_collections' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'create_collection' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'name'  => array(
							'required'          => true,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
						'color' => array(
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
			'/collections/(?P<id>\d+)',
			array(
				array(
					'methods'             => 'PATCH',
					'callback'            => array( __CLASS__, 'update_collection' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'name'  => array(
							'required'          => false,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
						'color' => array(
							'required'          => false,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_text_field',
						),
					),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'delete_collection' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			$namespace,
			'/collections/(?P<id>\d+)/labels',
			array(
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'label_object' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'unlabel_object' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
			)
		);

		register_rest_route(
			$namespace,
			'/collections/(?P<id>\d+)/objects',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_objects' ),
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
	 * @return Collection_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			self::$service = new Collection_Service( new Wpdb_Collection_Repository() );
		}
		return self::$service;
	}

	/**
	 * @param Collection_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_service( Collection_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @return array|\WP_REST_Response
	 */
	public static function list_collections() {
		return self::respond( self::service()->list_all() );
	}

	/**
	 * @param object $request REST request.
	 * @return array|\WP_REST_Response|\WP_Error
	 */
	public static function create_collection( $request ) {
		$input = array(
			'name' => $request->get_param( 'name' ),
		);
		if ( null !== $request->get_param( 'color' ) ) {
			$input['color'] = $request->get_param( 'color' );
		}
		return self::respond( self::service()->create( $input ) );
	}

	/**
	 * @param object $request REST request.
	 * @return array|\WP_REST_Response|\WP_Error
	 */
	public static function update_collection( $request ) {
		$input = array();
		if ( null !== $request->get_param( 'name' ) ) {
			$input['name'] = $request->get_param( 'name' );
		}
		if ( null !== $request->get_param( 'color' ) ) {
			$input['color'] = $request->get_param( 'color' );
		}
		return self::respond( self::service()->update( (int) $request['id'], $input ) );
	}

	/**
	 * @param object $request REST request.
	 * @return array|\WP_REST_Response|\WP_Error
	 */
	public static function delete_collection( $request ) {
		$result = self::service()->delete( (int) $request['id'] );
		if ( self::is_error( $result ) ) {
			return self::respond( $result );
		}
		return self::respond(
			array(
				'deleted' => true,
				'id'      => (int) $request['id'],
			)
		);
	}

	/**
	 * @param object $request REST request.
	 * @return array|\WP_REST_Response|\WP_Error
	 */
	public static function label_object( $request ) {
		return self::respond( self::service()->label( self::label_input( $request ) ) );
	}

	/**
	 * @param object $request REST request.
	 * @return array|\WP_REST_Response|\WP_Error
	 */
	public static function unlabel_object( $request ) {
		return self::respond( self::service()->unlabel( self::label_input( $request ) ) );
	}

	/**
	 * Objects carrying this collection label. folder_id stays the exclusive media folder.
	 *
	 * @param object $request REST request.
	 * @return array|\WP_REST_Response|\WP_Error
	 */
	public static function list_objects( $request ) {
		$id = (int) $request['id'];
		if ( null === self::service()->find( $id ) ) {
			return self::respond(
				new \WP_Error(
					'wpchill_folders_not_found',
					'Collection not found.',
					array( 'status' => 404 )
				)
			);
		}

		$object_type = $request->get_param( 'object_type' );
		$object_type = is_string( $object_type ) && '' !== $object_type ? $object_type : 'attachment';
		$page        = (int) $request->get_param( 'page' );
		$per_page    = (int) $request->get_param( 'per_page' );
		if ( $per_page < 1 ) {
			$per_page = 40;
		}

		$memberships = new Wpdb_Membership_Repository();
		$objects     = array();
		foreach ( self::service()->object_ids( $id, $object_type ) as $object_id ) {
			$objects[] = array(
				'object_id'   => (int) $object_id,
				'object_type' => $object_type,
				'folder_id'   => $memberships->folder_for_object( (int) $object_id, $object_type ),
			);
		}

		$total = count( $objects );
		if ( $page >= 1 ) {
			$objects = array_slice( $objects, ( $page - 1 ) * $per_page, $per_page );
		}

		if ( $request->get_param( 'enrich' ) ) {
			$objects = Objects_Controller::with_display_fields( $objects );
		}

		$payload = array(
			'collection_id' => $id,
			'object_type'   => $object_type,
			'objects'       => $objects,
			'total'         => $total,
		);
		if ( $page >= 1 ) {
			$payload['page']     = $page;
			$payload['per_page'] = $per_page;
		}

		return self::respond( $payload );
	}

	/**
	 * @param object $request REST request.
	 * @return array
	 */
	private static function label_input( $request ) {
		$object_type = $request->get_param( 'object_type' );
		return array(
			'collection_id' => (int) $request['id'],
			'object_id'     => (int) $request->get_param( 'object_id' ),
			'object_type'   => is_string( $object_type ) && '' !== $object_type ? $object_type : 'attachment',
		);
	}

	/**
	 * @param mixed $payload Payload or error.
	 * @return bool
	 */
	private static function is_error( $payload ) {
		if ( function_exists( 'is_wp_error' ) && is_wp_error( $payload ) ) {
			return true;
		}
		return is_array( $payload ) && isset( $payload['code'], $payload['message'] );
	}

	/**
	 * @param mixed $payload Payload or error.
	 * @return mixed
	 */
	private static function respond( $payload ) {
		if ( self::is_error( $payload ) && $payload instanceof \WP_Error ) {
			return $payload;
		}
		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $payload );
		}
		return $payload;
	}
}
