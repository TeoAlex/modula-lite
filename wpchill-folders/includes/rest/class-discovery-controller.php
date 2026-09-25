<?php
/**
 * REST: unused and duplicate discovery. Registered only when Folders entitlement is on.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Discovery\Discovery_Service;
use WPChill\Folders\Discovery\Wp_Attachment_Content_Hasher;
use WPChill\Folders\Objects\Wp_Attachment_Object_Provider;
use WPChill\Folders\Usage\Usage_Service;

defined( 'ABSPATH' ) || exit;

/**
 * Class Discovery_Controller
 */
final class Discovery_Controller {

	/**
	 * @var Discovery_Service|null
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
			'/discovery/unused',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_unused' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'page'     => array(
							'required'          => false,
							'type'              => 'integer',
							'default'           => 1,
							'sanitize_callback' => 'absint',
						),
						'per_page' => array(
							'required'          => false,
							'type'              => 'integer',
							'default'           => 40,
							'sanitize_callback' => 'absint',
						),
						'enrich'   => array(
							'required'          => false,
							'type'              => 'boolean',
							'default'           => false,
							'sanitize_callback' => 'rest_sanitize_boolean',
						),
					),
				),
			)
		);

		register_rest_route(
			$namespace,
			'/discovery/duplicates',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_duplicates' ),
					'permission_callback' => array( __CLASS__, 'can_manage' ),
					'args'                => array(
						'enrich' => array(
							'required'          => false,
							'type'              => 'boolean',
							'default'           => false,
							'sanitize_callback' => 'rest_sanitize_boolean',
						),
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
	 * @return Discovery_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			self::$service = new Discovery_Service( Usage_Service::service() );
		}
		return self::$service;
	}

	/**
	 * @param Discovery_Service $service Override (tests).
	 * @return void
	 */
	public static function set_service( Discovery_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @param object $request REST request.
	 * @return mixed
	 */
	public static function list_unused( $request ) {
		$objects = self::service()->list_unused( new Wp_Attachment_Object_Provider() );
		$total   = count( $objects );
		$page    = (int) $request->get_param( 'page' );
		$per     = (int) $request->get_param( 'per_page' );
		if ( $per < 1 ) {
			$per = 40;
		}
		if ( $page >= 1 ) {
			$objects = array_slice( $objects, ( $page - 1 ) * $per, $per );
		}

		if ( (bool) $request->get_param( 'enrich' ) ) {
			$objects = Objects_Controller::with_display_fields( $objects );
		}

		$payload = array(
			'objects' => $objects,
			'total'   => $total,
		);
		if ( $page >= 1 ) {
			$payload['page']     = $page;
			$payload['per_page'] = $per;
		}

		return self::respond( $payload );
	}

	/**
	 * @param object $request REST request.
	 * @return mixed
	 */
	public static function list_duplicates( $request ) {
		$provider = new Wp_Attachment_Object_Provider();
		$ids      = array();
		foreach ( $provider->list_objects( 'attachment' ) as $row ) {
			$ids[] = (int) $row['object_id'];
		}

		$groups = self::service()->list_duplicate_groups( new Wp_Attachment_Content_Hasher(), $ids );

		if ( (bool) $request->get_param( 'enrich' ) ) {
			$enriched = array();
			foreach ( $groups as $group ) {
				$rows = array();
				foreach ( $group['object_ids'] as $object_id ) {
					$rows[] = array(
						'object_id'   => (int) $object_id,
						'object_type' => 'attachment',
					);
				}
				$group['objects'] = Objects_Controller::with_display_fields( $rows );
				$enriched[]       = $group;
			}
			$groups = $enriched;
		}

		return self::respond(
			array(
				'groups' => $groups,
				'total'  => count( $groups ),
			)
		);
	}

	/**
	 * @param mixed $payload Payload.
	 * @return mixed
	 */
	private static function respond( $payload ) {
		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $payload );
		}
		return $payload;
	}
}
