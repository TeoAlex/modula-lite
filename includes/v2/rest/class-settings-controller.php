<?php
/**
 * Modula v2 REST: gallery settings and images (v2 format).
 * GET gallery settings v2 / images v2 with optional filter by group(s) or single key.
 * PUT/PATCH settings v2 (grouped body); sanitizes, saves modula_settings_v2, syncs flat modula-settings.
 *
 * @package Modula
 */

namespace Modula\V2\Rest;

defined( 'ABSPATH' ) || exit;

/**
 * Class Settings_Controller
 */
class Settings_Controller {

	const NAMESPACE = 'modula/v2';

	/**
	 * Register REST routes.
	 */
	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
	}

	/**
	 * Register routes for gallery settings v2 and images v2.
	 */
	public static function register_routes() {
		$gallery_id_args = array(
			'id' => array(
				'required'          => true,
				'type'              => 'integer',
				'sanitize_callback' => 'absint',
				'validate_callback' => function ( $param ) {
					return $param > 0;
				},
			),
		);

		$read_args = array_merge(
			$gallery_id_args,
			array(
				'group'  => array(
					'required'          => false,
					'type'              => 'string',
					'sanitize_callback' => 'sanitize_key',
					'description'       => __( 'Return only this group (e.g. lightbox, general).', 'modula-best-grid-gallery' ),
				),
				'groups' => array(
					'required'          => false,
					'type'              => 'string',
					'sanitize_callback' => 'sanitize_text_field',
					'description'       => __( 'Comma-separated group names. Return only these groups.', 'modula-best-grid-gallery' ),
				),
				'key'    => array(
					'required'          => false,
					'type'              => 'string',
					'sanitize_callback' => 'sanitize_text_field',
					'description'       => __( 'Return only this key: group.key (e.g. lightbox.keyboard).', 'modula-best-grid-gallery' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/gallery/(?P<id>\d+)/settings',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'get_settings' ),
					'permission_callback' => array( __CLASS__, 'check_gallery_access' ),
					'args'                => $read_args,
				),
				array(
					'methods'             => array( 'PUT', 'PATCH' ),
					'callback'            => array( __CLASS__, 'update_settings' ),
					'permission_callback' => array( __CLASS__, 'check_gallery_edit' ),
					'args'                => $gallery_id_args,
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/gallery/(?P<id>\d+)/images',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'get_images' ),
				'permission_callback' => array( __CLASS__, 'check_gallery_access' ),
				'args'                => array(
					'id' => array(
						'required'          => true,
						'type'              => 'integer',
						'sanitize_callback' => 'absint',
						'validate_callback' => function ( $param ) {
							return $param > 0;
						},
					),
				),
			)
		);
	}

	/**
	 * Permission: allow read for published galleries or if user can edit.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return bool|\WP_Error
	 */
	public static function check_gallery_access( $request ) {
		$id   = (int) $request['id'];
		$post = get_post( $id );
		if ( ! $post || 'modula-gallery' !== $post->post_type ) {
			return new \WP_Error( 'rest_not_found', __( 'Gallery not found.', 'modula-best-grid-gallery' ), array( 'status' => 404 ) );
		}
		if ( 'publish' === $post->post_status ) {
			return true;
		}
		return current_user_can( 'edit_post', $id );
	}

	/**
	 * Permission: only users who can edit the gallery (PUT/PATCH settings).
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return bool|\WP_Error
	 */
	public static function check_gallery_edit( $request ) {
		$id   = (int) $request['id'];
		$post = get_post( $id );
		if ( ! $post || 'modula-gallery' !== $post->post_type ) {
			return new \WP_Error( 'rest_not_found', __( 'Gallery not found.', 'modula-best-grid-gallery' ), array( 'status' => 404 ) );
		}
		if ( ! current_user_can( 'edit_post', $id ) ) {
			return new \WP_Error(
				'rest_cannot_edit',
				__( 'Sorry, you are not allowed to edit this gallery.', 'modula-best-grid-gallery' ),
				array( 'status' => 403 )
			);
		}
		return true;
	}

	/**
	 * GET gallery settings v2. Optional: group, groups, or key to filter.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function get_settings( $request ) {
		$id = (int) $request['id'];
		if ( current_user_can( 'edit_post', $id ) ) {
			\Modula\V2\Meta_Sync::ensure_settings_v2_from_flat( $id );
		}
		$data = \Modula\V2\Meta_Sync::get_settings_v2( $id );

		$key = $request->get_param( 'key' );
		if ( '' !== $key && is_string( $key ) ) {
			$parts = explode( '.', $key, 2 );
			if ( 2 === count( $parts ) ) {
				$group = $parts[0];
				$k     = $parts[1];
				if ( isset( $data[ $group ][ $k ] ) ) {
					return new \WP_REST_Response( array( 'value' => $data[ $group ][ $k ] ), 200 );
				}
				return new \WP_REST_Response( array( 'value' => null ), 200 );
			}
		}

		$group  = $request->get_param( 'group' );
		$groups = $request->get_param( 'groups' );
		$group_str  = is_string( $group ) ? $group : '';
		$groups_str = is_string( $groups ) ? $groups : '';
		if ( '' !== $groups_str ) {
			$want = array_map( 'trim', array_filter( explode( ',', $groups_str ) ) );
		} elseif ( '' !== $group_str ) {
			$want = array( $group_str );
		} else {
			$want = null;
		}

		if ( null !== $want ) {
			$data = array_intersect_key( $data, array_flip( $want ) );
		}

		return new \WP_REST_Response( $data, 200 );
	}

	/**
	 * PUT/PATCH: save grouped settings v2. Body: JSON object { "groupName": { "camelKey": value, ... }, ... }.
	 * Merged onto existing v2 settings, then sanitized. Writes modula_settings_v2 and syncs flat modula-settings.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function update_settings( $request ) {
		$id = (int) $request['id'];

		\Modula\V2\Meta_Sync::ensure_settings_v2_from_flat( $id );

		$raw = $request->get_body();
		if ( '' === trim( (string) $raw ) ) {
			return new \WP_Error(
				'rest_empty_request',
				__( 'Request body must contain a JSON object of grouped settings.', 'modula-best-grid-gallery' ),
				array( 'status' => 400 )
			);
		}

		$incoming = $request->get_json_params();
		if ( ! is_array( $incoming ) ) {
			$decoded = json_decode( $raw, true );
			if ( JSON_ERROR_NONE !== json_last_error() || ! is_array( $decoded ) ) {
				return new \WP_Error(
					'rest_invalid_json',
					__( 'Invalid JSON body. Send a JSON object of settings groups.', 'modula-best-grid-gallery' ),
					array( 'status' => 400 )
				);
			}
			$incoming = $decoded;
		}

		foreach ( $incoming as $group => $keys ) {
			if ( ! is_string( $group ) || '' === $group ) {
				return new \WP_Error(
					'rest_invalid_param',
					__( 'Each top-level key must be a non-empty settings group name (string).', 'modula-best-grid-gallery' ),
					array( 'status' => 400 )
				);
			}
			if ( null !== $keys && ! is_array( $keys ) ) {
				return new \WP_Error(
					'rest_invalid_param',
					sprintf(
						/* translators: %s: settings group name */
						__( 'Group "%s" must be a JSON object of settings.', 'modula-best-grid-gallery' ),
						$group
					),
					array( 'status' => 400 )
				);
			}
		}

		$existing  = \Modula\V2\Meta_Sync::get_settings_v2( $id );
		$merged    = self::merge_grouped_settings( $existing, $incoming );
		$sanitized = \Modula\V2\Settings\Sanitizer::sanitize_grouped( $merged );

		$json = wp_json_encode( $sanitized, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		update_post_meta( $id, \Modula\V2\Meta_Sync::SETTINGS_V2_META_KEY, false !== $json ? $json : '{}' );

		$flat = \Modula\V2\Settings\Adapter::to_flat( $sanitized );
		update_post_meta( $id, 'modula-settings', $flat );

		return new \WP_REST_Response( $sanitized, 200 );
	}

	/**
	 * Merge incoming grouped PATCH into existing grouped settings (per-group shallow key merge).
	 *
	 * @param array<string, array<string, mixed>> $base     Existing grouped settings.
	 * @param array<string, array<string, mixed>> $incoming Incoming grouped overrides.
	 * @return array<string, array<string, mixed>>
	 */
	private static function merge_grouped_settings( array $base, array $incoming ) {
		foreach ( $incoming as $group => $keys ) {
			if ( ! is_string( $group ) || ! is_array( $keys ) ) {
				continue;
			}
			if ( ! isset( $base[ $group ] ) || ! is_array( $base[ $group ] ) ) {
				$base[ $group ] = array();
			}
			$base[ $group ] = array_merge( $base[ $group ], $keys );
		}
		return $base;
	}

	/**
	 * GET gallery images v2.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response
	 */
	public static function get_images( $request ) {
		$id   = (int) $request['id'];
		$data = \Modula\V2\Meta_Sync::get_images_v2( $id );
		return new \WP_REST_Response( $data, 200 );
	}
}
