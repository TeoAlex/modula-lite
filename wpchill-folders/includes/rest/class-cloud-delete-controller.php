<?php
/**
 * REST: un-ingest and delete ingested attachments from the bucket.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Plugin;
use WPChill\Folders\Storage\Cloud_Delete_Service;
use WPChill\Folders\Storage\S3_Compatible_Object_Store;

defined( 'ABSPATH' ) || exit;

/**
 * Class Cloud_Delete_Controller
 */
final class Cloud_Delete_Controller {

	/**
	 * @var Cloud_Delete_Service|null
	 */
	private static $service = null;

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
			'/attachments/(?P<id>\d+)/uningest',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'uningest' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => array(
					'id' => array(
						'required'          => true,
						'type'              => 'integer',
						'sanitize_callback' => 'absint',
					),
				),
			)
		);

		register_rest_route(
			WPCHILL_FOLDERS_REST_NAMESPACE,
			'/attachments/(?P<id>\d+)/delete-from-bucket',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'delete_from_bucket' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => array(
					'id' => array(
						'required'          => true,
						'type'              => 'integer',
						'sanitize_callback' => 'absint',
					),
				),
			)
		);
	}

	/**
	 * @param Cloud_Delete_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_service( Cloud_Delete_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @return Cloud_Delete_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			self::$service = new Cloud_Delete_Service(
				Source_Groups_Controller::provider_maps(),
				Folders_Controller::membership_service(),
				new S3_Compatible_Object_Store(),
				Connections_Controller::service()
			);
		}
		return self::$service;
	}

	/**
	 * @param object $request Request with id.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function uningest( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::error(
				'wpchill_folders_storage_disabled',
				__( 'Storage is not enabled.', 'wpchill-folders' ),
				404
			);
		}

		$payload = self::uningest_payload( $request );
		if ( self::is_error( $payload ) ) {
			return $payload;
		}

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, 200 );
		}

		return $payload;
	}

	/**
	 * Un-ingest seam (CLI tests and REST). Removes the attachment; the bucket object stays.
	 *
	 * @param object $request Request with id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public static function uningest_payload( $request ) {
		$id = 0;
		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$id = (int) $request->get_param( 'id' );
		}

		return self::service()->uningest( $id );
	}

	/**
	 * @param object $request Request with id.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function delete_from_bucket( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::error(
				'wpchill_folders_storage_disabled',
				__( 'Storage is not enabled.', 'wpchill-folders' ),
				404
			);
		}

		$payload = self::delete_from_bucket_payload( $request );
		if ( self::is_error( $payload ) ) {
			return $payload;
		}

		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, 200 );
		}

		return $payload;
	}

	/**
	 * Delete-from-bucket seam (CLI tests and REST). Attachment plus remote object.
	 *
	 * @param object $request Request with id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public static function delete_from_bucket_payload( $request ) {
		$id = 0;
		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$id = (int) $request->get_param( 'id' );
		}

		return self::service()->delete_from_bucket( $id );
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
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}
}
