<?php
/**
 * REST: the Builder preview of a gallery, for page builders that render it in their own canvas, and the
 * galleries their gallery picker lists.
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
	 * Most galleries one gallery list request returns; the picker's search reaches the rest.
	 */
	const GALLERY_LIST_LIMIT = 50;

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

		register_rest_route(
			self::NAMESPACE,
			'/builder-galleries',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'list_galleries' ),
				'permission_callback' => array( __CLASS__, 'check_page_permission' ),
				'args'                => array(
					'post'    => array(
						'required' => true,
						'type'     => 'integer',
						'minimum'  => 1,
					),
					'search'  => array(
						'type'      => 'string',
						'default'   => '',
						'maxLength' => 200,
					),
					'include' => array(
						'type'    => 'integer',
						'minimum' => 0,
						'default' => 0,
					),
				),
			)
		);
	}

	/**
	 * Permission: the user can edit the page being edited.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return true|\WP_Error
	 */
	public static function check_page_permission( $request ) {
		if ( current_user_can( 'edit_post', (int) $request['post'] ) ) {
			return true;
		}
		return new \WP_Error(
			'rest_forbidden',
			__( 'Sorry, you are not allowed to edit this page.', 'modula-best-grid-gallery' ),
			array( 'status' => rest_authorization_required_code() )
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
		$can_edit_page = self::check_page_permission( $request );
		if ( true !== $can_edit_page ) {
			return $can_edit_page;
		}

		// A gallery that cannot be resolved is the callback's answer, not a permission decision.
		$gallery = self::chosen_gallery( (int) $request['gallery'] );
		if ( ! $gallery instanceof \WP_Post ) {
			return true;
		}
		return self::check_gallery_readable( $gallery );
	}

	/**
	 * Permission: the gallery is visitor-readable for the user (ADR 0028).
	 *
	 * @param \WP_Post $gallery Gallery.
	 * @return true|\WP_Error
	 */
	private static function check_gallery_readable( $gallery ) {
		if ( \Modula_Helper::is_visitor_readable_gallery( $gallery ) ) {
			return true;
		}
		return new \WP_Error(
			'modula_gallery_unreadable',
			__( 'This gallery is not published.', 'modula-best-grid-gallery' ),
			array( 'status' => 403 )
		);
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
	 * The route's body: the chosen gallery's Builder preview, or why no gallery renders.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error Body: `html` and `css`, both strings.
	 */
	public static function render_preview( $request ) {
		$preview = self::gallery_preview( (int) $request['gallery'] );
		if ( is_wp_error( $preview ) ) {
			return $preview;
		}
		return new \WP_REST_Response( $preview, 200 );
	}

	/**
	 * The gallery as the visitor gallery renders it, without the visitor edit gallery link, and the
	 * per-gallery CSS a classic gallery otherwise prints only in the footer (empty for Beta). Also
	 * the Divi 4 module's Builder preview, which Divi 4 fetches through its own request.
	 *
	 * @param int $gallery_id Gallery ID; 0 when none is chosen.
	 * @return array{html: string, css: string}|\WP_Error The preview, or why no gallery renders.
	 */
	public static function gallery_preview( $gallery_id ) {
		$gallery = self::chosen_gallery( $gallery_id );
		if ( is_wp_error( $gallery ) ) {
			return $gallery;
		}
		$readable = self::check_gallery_readable( $gallery );
		if ( true !== $readable ) {
			return $readable;
		}

		add_filter( 'modula_troubleshooting_disable_edit', '__return_true', PHP_INT_MAX );
		try {
			$html = do_shortcode( '[modula id="' . $gallery->ID . '"]' );
		} finally {
			remove_filter( 'modula_troubleshooting_disable_edit', '__return_true', PHP_INT_MAX );
		}

		return array(
			'html' => $html,
			'css'  => \Modula_Shortcode::queued_gallery_css( $gallery->ID ),
		);
	}

	/**
	 * The galleries a page builder's gallery picker lists: the newest galleries whose title matches
	 * the search, plus the chosen gallery and a gallery whose ID is searched for.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response Body: a list of `{id: int, label: string}`.
	 */
	public static function list_galleries( $request ) {
		$search     = trim( (string) $request['search'] );
		$pinned_ids = self::pinned_gallery_ids( (int) $request['include'], $search );

		$galleries = self::query_galleries( self::title_search_args( $search ) );
		if ( array() !== $pinned_ids ) {
			$pinned    = self::query_galleries(
				array(
					'post__in'       => $pinned_ids,
					'posts_per_page' => count( $pinned_ids ),
				)
			);
			$galleries = array_merge( $pinned, $galleries );
		}

		$options = array();
		foreach ( $galleries as $gallery ) {
			// The Builder preview's rule (ADR 0028), so the list never names a gallery the preview would refuse.
			if ( isset( $options[ $gallery->ID ] ) || ! \Modula_Helper::is_visitor_readable_gallery( $gallery ) ) {
				continue;
			}
			$options[ $gallery->ID ] = self::gallery_option( $gallery );
		}

		return new \WP_REST_Response( array_values( $options ), 200 );
	}

	/**
	 * IDs listed whatever the title search finds: the chosen gallery, and the ID the author typed.
	 *
	 * @param int    $chosen_id Chosen gallery ID; 0 when none.
	 * @param string $search    Trimmed search text.
	 * @return int[]
	 */
	private static function pinned_gallery_ids( $chosen_id, $search ) {
		$searched_id = 1 === preg_match( '/^\d+$/', $search ) ? (int) $search : 0;

		return array_values( array_unique( array_filter( array( $chosen_id, $searched_id ) ) ) );
	}

	/**
	 * Query arguments that match the search against gallery titles; none for no search.
	 *
	 * @param string $search Trimmed search text.
	 * @return array
	 */
	private static function title_search_args( $search ) {
		if ( '' === $search ) {
			return array();
		}
		return array(
			's'              => $search,
			// WordPress before 6.2 ignores search_columns and also searches excerpt and content.
			'search_columns' => array( 'post_title' ),
		);
	}

	/**
	 * Galleries in every status but trash and auto-draft, newest first, at most GALLERY_LIST_LIMIT.
	 *
	 * @param array $args Query arguments added to, or replacing, the defaults.
	 * @return \WP_Post[]
	 */
	private static function query_galleries( array $args ) {
		return get_posts(
			array_merge(
				array(
					'post_type'      => 'modula-gallery',
					// `any` leaves out the statuses registered with exclude_from_search: trash and auto-draft.
					'post_status'    => 'any',
					'posts_per_page' => self::GALLERY_LIST_LIMIT,
					'orderby'        => 'ID',
					'order'          => 'DESC',
					'no_found_rows'  => true,
				),
				$args
			)
		);
	}

	/**
	 * A gallery as the picker shows it: title and ID, then its status unless published.
	 *
	 * @param \WP_Post $gallery Gallery.
	 * @return array{id: int, label: string}
	 */
	private static function gallery_option( $gallery ) {
		$title = '' === $gallery->post_title ? __( '(no title)', 'modula-best-grid-gallery' ) : $gallery->post_title;
		/* translators: 1: gallery title, 2: gallery ID. */
		$label = sprintf( __( '%1$s (#%2$d)', 'modula-best-grid-gallery' ), $title, $gallery->ID );

		if ( 'publish' !== $gallery->post_status ) {
			$status = get_post_status_object( $gallery->post_status );
			/* translators: 1: gallery title and ID, 2: post status, such as Draft. */
			$label = sprintf( __( '%1$s (%2$s)', 'modula-best-grid-gallery' ), $label, $status ? $status->label : $gallery->post_status );
		}

		return array(
			'id'    => $gallery->ID,
			'label' => $label,
		);
	}
}
