<?php
/**
 * REST: list foldable objects by folder filter.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Memberships\Wpdb_Membership_Repository;
use WPChill\Folders\Objects\Wp_Attachment_Object_Provider;

defined( 'ABSPATH' ) || exit;

/**
 * Class Objects_Controller
 */
final class Objects_Controller {

	/**
	 * @var Membership_Service|null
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
			'/objects',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'list_objects' ),
				'permission_callback' => array( __CLASS__, 'can_manage' ),
				'args'                => array(
					'folder'      => array(
						'required'          => true,
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
					'object_type' => array(
						'required'          => false,
						'type'              => 'string',
						'default'           => 'attachment',
						'sanitize_callback' => 'sanitize_key',
					),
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
	 * @return Membership_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			self::$service = new Membership_Service(
				new Wpdb_Membership_Repository(),
				Folders_Controller::folder_repository(),
				new Wp_Attachment_Object_Provider()
			);
		}
		return self::$service;
	}

	/**
	 * @param Membership_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_service( Membership_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @param object $request REST request or test stub with get_param().
	 * @return array|\WP_REST_Response
	 */
	public static function list_objects( $request ) {
		$payload = self::service()->list_payload(
			$request->get_param( 'folder' ),
			$request->get_param( 'object_type' )
		);

		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $payload );
		}

		return $payload;
	}
}
