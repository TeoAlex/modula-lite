<?php
/**
 * REST: registered source groups (storage entitlement required).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Plugin;
use WPChill\Folders\Storage\S3_Compatible_Source_Group_List_Adapter;
use WPChill\Folders\Storage\Source_Group_List_Adapter;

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
				$id    = isset( $row['id'] ) ? (string) $row['id'] : '';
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

		return array(
			'children' => array_values( $children ),
		);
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
