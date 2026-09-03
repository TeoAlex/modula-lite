<?php
/**
 * REST: assign/move/unassign object membership.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Memberships\Wpdb_Membership_Repository;
use WPChill\Folders\Objects\Wp_Attachment_Object_Provider;

defined( 'ABSPATH' ) || exit;

/**
 * Class Memberships_Controller
 */
final class Memberships_Controller {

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
		$args      = array(
			'folder_id'   => array(
				'required'          => true,
				'type'              => 'integer',
				'sanitize_callback' => 'absint',
			),
			'object_id'   => array(
				'required'          => true,
				'type'              => 'integer',
				'sanitize_callback' => 'absint',
			),
			'object_type' => array(
				'required'          => false,
				'type'              => 'string',
				'default'           => 'attachment',
				'sanitize_callback' => 'sanitize_key',
			),
		);

		$unassign_args = array(
			'object_id'   => array(
				'required'          => true,
				'type'              => 'integer',
				'sanitize_callback' => 'absint',
			),
			'object_type' => array(
				'required'          => false,
				'type'              => 'string',
				'default'           => 'attachment',
				'sanitize_callback' => 'sanitize_key',
			),
		);

		register_rest_route(
			$namespace,
			'/memberships',
			array(
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'assign_membership' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => $args,
				),
				array(
					'methods'             => 'PUT',
					'callback'            => array( __CLASS__, 'assign_membership' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => $args,
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'unassign_membership' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => $unassign_args,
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
	 * @return array|\WP_Error|\WP_REST_Response
	 */
	public static function assign_membership( $request ) {
		$result = self::service()->assign(
			array(
				'folder_id'   => $request->get_param( 'folder_id' ),
				'object_id'   => $request->get_param( 'object_id' ),
				'object_type' => $request->get_param( 'object_type' ),
			)
		);

		if ( self::is_service_error( $result ) ) {
			return $result;
		}

		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $result );
		}

		return $result;
	}

	/**
	 * Clear membership (Uncategorized).
	 *
	 * @param object $request REST request or test stub with get_param().
	 * @return array|\WP_Error|\WP_REST_Response
	 */
	public static function unassign_membership( $request ) {
		$result = self::service()->unassign(
			array(
				'object_id'   => $request->get_param( 'object_id' ),
				'object_type' => $request->get_param( 'object_type' ),
			)
		);

		if ( self::is_service_error( $result ) ) {
			return $result;
		}

		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $result );
		}

		return $result;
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
