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
use WPChill\Folders\Plugin;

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
		$folder_id = (int) $request->get_param( 'folder_id' );
		$object_id = (int) $request->get_param( 'object_id' );

		$offloaded = self::maybe_offload_into_storage_folder( $folder_id, $object_id );
		if ( self::is_service_error( $offloaded ) ) {
			return $offloaded;
		}

		$result = self::service()->assign(
			array(
				'folder_id'   => $folder_id,
				'object_id'   => $object_id,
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
	 * Library offload a still-local attachment onto a storage-residence folder prefix.
	 *
	 * @param int $folder_id Media folder id.
	 * @param int $object_id Attachment id.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public static function maybe_offload_into_storage_folder( $folder_id, $object_id ) {
		$folder_id = (int) $folder_id;
		$object_id = (int) $object_id;
		if ( $folder_id <= 0 || $object_id <= 0 || ! self::storage_enabled() ) {
			return true;
		}

		$folder = null;
		$svc    = Folders_Controller::service();
		if ( method_exists( $svc, 'find' ) ) {
			$folder = $svc->find( $folder_id );
		}
		if ( null === $folder ) {
			return true;
		}

		$connection_id = isset( $folder['connection_id'] ) ? trim( (string) $folder['connection_id'] ) : '';
		$remote_prefix = isset( $folder['remote_prefix'] ) ? trim( (string) $folder['remote_prefix'] ) : '';
		if ( '' === $connection_id || '' === $remote_prefix ) {
			return true;
		}

		$maps = Source_Groups_Controller::provider_maps();
		if ( null !== $maps->find_by_attachment( $object_id ) ) {
			return true;
		}

		$relative = '';
		if ( function_exists( 'get_post_meta' ) ) {
			$raw      = get_post_meta( $object_id, '_wp_attached_file', true );
			$relative = ltrim( str_replace( '\\', '/', (string) $raw ), '/' );
		}
		if ( '' === $relative ) {
			return true;
		}

		$basename = basename( $relative );
		if ( function_exists( 'sanitize_file_name' ) ) {
			$basename = sanitize_file_name( $basename );
		}
		if ( '' === $basename ) {
			return true;
		}

		if ( '/' !== substr( $remote_prefix, -1 ) ) {
			$remote_prefix .= '/';
		}

		$result = Source_Groups_Controller::transfer_service()->offload_existing(
			$connection_id,
			$object_id,
			$remote_prefix . $basename
		);
		if ( self::is_service_error( $result ) ) {
			return $result;
		}

		return true;
	}

	/**
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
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
