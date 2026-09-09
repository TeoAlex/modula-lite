<?php
/**
 * REST: folder transfer enqueue / status / cancel.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Plugin;
use WPChill\Folders\Storage\Folder_Transfer_Service;
use WPChill\Folders\Storage\Folder_Transfer_State;
use WPChill\Folders\Storage\Offload_Folder_Transfer_Copier;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folder_Transfers_Controller
 */
final class Folder_Transfers_Controller {

	/**
	 * @var Folder_Transfer_Service|null
	 */
	private static $service = null;

	/**
	 * @return void
	 */
	public static function register_routes() {
		if ( ! function_exists( 'register_rest_route' ) || ! self::storage_enabled() ) {
			return;
		}

		$namespace = WPCHILL_FOLDERS_REST_NAMESPACE;

		register_rest_route(
			$namespace,
			'/folder-transfers',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'get_status' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'enqueue' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'type'          => array(
							'required'          => true,
							'type'              => 'string',
							'sanitize_callback' => 'sanitize_key',
						),
						'folder_id'     => array(
							'required' => false,
							'type'     => 'integer',
						),
						'connection_id' => array(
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
			'/folder-transfers/cancel',
			array(
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'cancel' ),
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
	 * @param Folder_Transfer_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_service( Folder_Transfer_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @return Folder_Transfer_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			self::$service = new Folder_Transfer_Service(
				Folders_Controller::service(),
				Folders_Controller::membership_service(),
				Connections_Controller::service(),
				Source_Groups_Controller::provider_maps(),
				new Offload_Folder_Transfer_Copier( Source_Groups_Controller::transfer_service() ),
				new Folder_Transfer_State()
			);
		}
		return self::$service;
	}

	/**
	 * Action Scheduler / cron hook: process one batch.
	 *
	 * @return void
	 */
	public static function process_hook() {
		self::service()->process_next_batch();
	}

	/**
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error|array
	 */
	public static function enqueue( $request ) {
		$type = (string) $request->get_param( 'type' );
		if ( Folder_Transfer_Service::TYPE_FOLDER_OFFLOAD === $type ) {
			$result = self::service()->enqueue_folder_offload(
				(int) $request->get_param( 'folder_id' ),
				(string) $request->get_param( 'connection_id' )
			);
			return self::respond( $result );
		}
		if ( Folder_Transfer_Service::TYPE_FOLDER_ONLOAD === $type ) {
			$result = self::service()->enqueue_folder_onload(
				(int) $request->get_param( 'folder_id' )
			);
			return self::respond( $result );
		}
		if ( Folder_Transfer_Service::TYPE_LIBRARY === $type ) {
			$result = self::service()->enqueue_library(
				(string) $request->get_param( 'connection_id' )
			);
			return self::respond( $result );
		}

		$message = function_exists( '__' )
			? __( 'Unknown folder transfer type.', 'wpchill-folders' )
			: 'Unknown folder transfer type.';
		$error   = self::error( 'wpchill_folders_transfer_invalid', $message );
		return self::respond( $error );
	}

	/**
	 * @return \WP_REST_Response|array|null
	 */
	public static function get_status() {
		$status = self::service()->status();
		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( null === $status ? (object) array() : $status );
		}
		return null === $status ? array() : $status;
	}

	/**
	 * @return \WP_REST_Response|\WP_Error|array
	 */
	public static function cancel() {
		return self::respond( self::service()->cancel() );
	}

	/**
	 * @param mixed $result Service result.
	 * @return \WP_REST_Response|\WP_Error|array
	 */
	private static function respond( $result ) {
		if ( is_object( $result ) && is_a( $result, 'WP_Error' ) ) {
			return $result;
		}
		if ( is_array( $result ) && isset( $result['code'], $result['message'] ) ) {
			return $result;
		}
		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $result );
		}
		return $result;
	}

	/**
	 * @param string $code    Code.
	 * @param string $message Message.
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private static function error( $code, $message ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message, array( 'status' => 400 ) );
		}
		return array(
			'code'    => $code,
			'message' => $message,
		);
	}

	/**
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}
}
