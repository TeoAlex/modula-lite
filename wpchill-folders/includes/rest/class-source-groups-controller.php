<?php
/**
 * REST: registered source groups (storage entitlement required).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Plugin;

defined( 'ABSPATH' ) || exit;

/**
 * Class Source_Groups_Controller
 */
final class Source_Groups_Controller {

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
	 * @return array
	 */
	public static function get_source_groups_payload() {
		$groups = array();
		if ( Plugin::is_loaded() ) {
			$groups = Plugin::instance()->source_groups()->summaries();
		}

		return array(
			'groups' => $groups,
		);
	}

	/**
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}
}
