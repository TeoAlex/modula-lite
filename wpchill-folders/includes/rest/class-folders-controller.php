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
use WPChill\Folders\Memberships\Wpdb_Membership_Repository;
use WPChill\Folders\Plugin;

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
						'name' => array(
							'required'          => true,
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
						'name' => array(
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
			self::$service = new Folder_Service(
				self::folder_repository(),
				new Wpdb_Membership_Repository()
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
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function list_folders() {
		return rest_ensure_response( self::service()->list_flat() );
	}

	/**
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function list_folder_tree() {
		return rest_ensure_response( self::service()->list_tree() );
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
}
