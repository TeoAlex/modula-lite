<?php
/**
 * REST: list foldable objects by folder filter.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Favorites\Wpdb_Favorite_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Memberships\Wpdb_Membership_Repository;
use WPChill\Folders\Objects\Wp_Attachment_Object_Provider;
use WPChill\Folders\Usage\Usage_Service;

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
					'page'        => array(
						'required'          => false,
						'type'              => 'integer',
						'default'           => 0,
						'sanitize_callback' => 'absint',
					),
					'per_page'    => array(
						'required'          => false,
						'type'              => 'integer',
						'default'           => 40,
						'sanitize_callback' => 'absint',
					),
					'enrich'      => array(
						'required'          => false,
						'type'              => 'boolean',
						'default'           => false,
						'sanitize_callback' => 'rest_sanitize_boolean',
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
			$service = new Membership_Service(
				new Wpdb_Membership_Repository(),
				Folders_Controller::folder_repository(),
				new Wp_Attachment_Object_Provider()
			);
			$service->set_favorites( Favorites_Controller::service()->repository() );
			self::$service = $service;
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
		$page     = (int) $request->get_param( 'page' );
		$per_page = (int) $request->get_param( 'per_page' );
		$enrich   = (bool) $request->get_param( 'enrich' );

		$payload = self::service()->list_payload(
			$request->get_param( 'folder' ),
			$request->get_param( 'object_type' ),
			$page,
			$per_page
		);

		if ( $enrich && isset( $payload['objects'] ) && is_array( $payload['objects'] ) ) {
			$payload['objects'] = self::enrich_objects( $payload['objects'] );
		}

		if ( function_exists( 'rest_ensure_response' ) ) {
			return rest_ensure_response( $payload );
		}

		return $payload;
	}

	/**
	 * Display fields for workspace cards (title, thumb, mime).
	 *
	 * @param array[] $objects Object rows.
	 * @return array[]
	 */
	public static function with_display_fields( array $objects ) {
		return self::enrich_objects( $objects );
	}

	/**
	 * Add display fields for Folders workspace cards (title, thumb, mime).
	 *
	 * @param array[] $objects Object rows.
	 * @return array[]
	 */
	private static function enrich_objects( array $objects ) {
		$out = array();
		foreach ( $objects as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$object_id   = isset( $row['object_id'] ) ? (int) $row['object_id'] : 0;
			$object_type = isset( $row['object_type'] ) ? (string) $row['object_type'] : 'attachment';
			if ( 'attachment' !== $object_type || $object_id <= 0 ) {
				$out[] = $row;
				continue;
			}

			$title = '';
			$mime  = '';
			$thumb = '';
			$url   = '';

			if ( function_exists( 'get_the_title' ) ) {
				$title = (string) get_the_title( $object_id );
			}
			if ( function_exists( 'get_post_mime_type' ) ) {
				$mime = (string) get_post_mime_type( $object_id );
			}
			if ( function_exists( 'wp_get_attachment_image_url' ) ) {
				$thumb = (string) wp_get_attachment_image_url( $object_id, 'medium' );
				if ( '' === $thumb ) {
					$thumb = (string) wp_get_attachment_image_url( $object_id, 'thumbnail' );
				}
			}
			if ( function_exists( 'wp_get_attachment_url' ) ) {
				$url = (string) wp_get_attachment_url( $object_id );
			}

			$row['title']         = $title;
			$row['mime_type']     = $mime;
			$row['thumbnail_url'] = $thumb ? $thumb : $url;
			$row['url']           = $url;
			$row['usage_count']   = Usage_Service::service()->count( $object_id );
			$out[]                = $row;
		}
		return $out;
	}
}
