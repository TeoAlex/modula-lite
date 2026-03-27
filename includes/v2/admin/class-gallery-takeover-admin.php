<?php
/**
 * Full-screen takeover for the Modula gallery CPT when the modern settings editor is enabled.
 *
 * Hides default WP admin chrome and renders the React app in a fixed root (see admin_footer).
 *
 * Disable via: `add_filter( 'modula_gallery_takeover_ui', '__return_false' );`
 *
 * @package Modula
 */

namespace Modula\V2\Admin;

defined( 'ABSPATH' ) || exit;

/**
 * Class Gallery_Takeover_Admin
 */
class Gallery_Takeover_Admin {

	/**
	 * Register hooks (body class + mount node).
	 *
	 * @return void
	 */
	public static function init() {
		add_filter( 'admin_body_class', array( __CLASS__, 'filter_body_class' ) );
		add_action( 'admin_footer', array( __CLASS__, 'render_root' ), 5 );
	}

	/**
	 * Whether the full-screen takeover UI should load on this request.
	 *
	 * @return bool
	 */
	public static function should_use_takeover() {
		if ( ! apply_filters( 'modula_enable_modern_settings_editor', false ) ) {
			return false;
		}

		if ( ! apply_filters( 'modula_gallery_takeover_ui', true ) ) {
			return false;
		}

		return self::is_modula_gallery_edit_screen();
	}

	/**
	 * Gallery edit / add screen (post type modula-gallery).
	 *
	 * @return bool
	 */
	private static function is_modula_gallery_edit_screen() {
		if ( ! is_admin() ) {
			return false;
		}

		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		return $screen
			&& 'post' === $screen->base
			&& 'modula-gallery' === $screen->post_type;
	}

	/**
	 * @param string $classes Space-separated body classes.
	 * @return string
	 */
	public static function filter_body_class( $classes ) {
		if ( self::should_use_takeover() ) {
			$classes .= ' modula-gallery-takeover';
		}

		return $classes;
	}

	/**
	 * Fixed root for the React settings app (avoids nesting inside metabox markup).
	 *
	 * @return void
	 */
	public static function render_root() {
		if ( ! self::should_use_takeover() ) {
			return;
		}

		echo '<div id="modula-gallery-takeover-root" class="modula-gallery-takeover__mount modula-settings-editor-mount"></div>';
	}

	/**
	 * Enqueue CSS that hides WP admin chrome while takeover is active.
	 *
	 * @param object $scripts \Modula_Scripts instance.
	 * @return void
	 */
	public static function enqueue_takeover_styles( $scripts ) {
		$scripts->load_css_asset(
			'modula-gallery-takeover-admin',
			'assets/css/admin',
			array(),
			'gallery-takeover-admin'
		);
	}
}
