<?php
/**
 * REST: the Builder preview of a gallery, for page builders that render it in their own canvas.
 *
 * @package Modula
 */

namespace Modula\V2\Rest;

defined( 'ABSPATH' ) || exit;

/**
 * Class Builder_Preview_Controller
 */
class Builder_Preview_Controller {

	const NAMESPACE = Settings_Controller::NAMESPACE;

	/**
	 * Register REST routes.
	 */
	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
	}

	/**
	 * Register routes.
	 */
	public static function register_routes() {
		register_rest_route(
			self::NAMESPACE,
			'/builder-preview',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'render_preview' ),
				'permission_callback' => array( __CLASS__, 'check_permission' ),
				'args'                => array(
					'gallery' => array(
						'type'    => 'integer',
						'minimum' => 0,
						'default' => 0,
					),
					'post'    => array(
						'required' => true,
						'type'     => 'integer',
						'minimum'  => 1,
					),
				),
			)
		);
	}

	/**
	 * Permission: the user can edit the page being edited, and the chosen gallery is visitor-readable
	 * for them (ADR 0028).
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return true|\WP_Error
	 */
	public static function check_permission( $request ) {
		if ( ! current_user_can( 'edit_post', (int) $request['post'] ) ) {
			return new \WP_Error(
				'rest_forbidden',
				__( 'Sorry, you are not allowed to edit this page.', 'modula-best-grid-gallery' ),
				array( 'status' => rest_authorization_required_code() )
			);
		}

		// A gallery that cannot be resolved is the callback's answer, not a permission decision.
		$gallery = self::chosen_gallery( (int) $request['gallery'] );
		if ( $gallery instanceof \WP_Post && ! \Modula_Helper::is_visitor_readable_gallery( $gallery ) ) {
			return new \WP_Error(
				'modula_gallery_unreadable',
				__( 'This gallery is not published.', 'modula-best-grid-gallery' ),
				array( 'status' => 403 )
			);
		}
		return true;
	}

	/**
	 * The chosen gallery, or the message the builder shows instead of it. The messages are the
	 * Divi module's front-end ones, plus "Gallery not found." for an ID that names no post.
	 *
	 * @param int $gallery_id Gallery ID; 0 when none is chosen.
	 * @return \WP_Post|\WP_Error
	 */
	private static function chosen_gallery( $gallery_id ) {
		if ( 0 === $gallery_id ) {
			return new \WP_Error(
				'modula_gallery_not_selected',
				__( 'Please select a Modula gallery.', 'modula-best-grid-gallery' ),
				array( 'status' => 400 )
			);
		}

		$gallery = get_post( $gallery_id );
		if ( ! $gallery ) {
			return new \WP_Error(
				'modula_gallery_not_found',
				__( 'Gallery not found.', 'modula-best-grid-gallery' ),
				array( 'status' => 404 )
			);
		}
		if ( 'modula-gallery' !== $gallery->post_type ) {
			return new \WP_Error(
				'modula_not_a_gallery',
				__( 'Selected ID is not a Modula gallery', 'modula-best-grid-gallery' ),
				array( 'status' => 400 )
			);
		}
		return $gallery;
	}

	/**
	 * The gallery as the visitor gallery renders it, without the visitor edit gallery link, and the
	 * per-gallery CSS a classic gallery otherwise prints only in the footer (empty for Beta).
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error Body: `html` and `css`, both strings; or why no gallery renders.
	 */
	public static function render_preview( $request ) {
		$gallery = self::chosen_gallery( (int) $request['gallery'] );
		if ( is_wp_error( $gallery ) ) {
			return $gallery;
		}

		add_filter( 'modula_troubleshooting_disable_edit', '__return_true', PHP_INT_MAX );
		try {
			$html = do_shortcode( '[modula id="' . $gallery->ID . '"]' );
		} finally {
			remove_filter( 'modula_troubleshooting_disable_edit', '__return_true', PHP_INT_MAX );
		}

		return new \WP_REST_Response(
			array(
				'html' => $html,
				'css'  => \Modula_Shortcode::queued_gallery_css( $gallery->ID ),
			),
			200
		);
	}
}
