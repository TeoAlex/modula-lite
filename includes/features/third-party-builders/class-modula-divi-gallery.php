<?php
/**
 * The Divi module's front-end output and its Builder preview assets, shared by its Divi 4 and
 * Divi 5 registrations (ADR 0060).
 *
 * @package Modula
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Modula_Divi_Gallery {

	/**
	 * The chosen gallery, rendered through the [modula] shortcode like the visitor gallery.
	 *
	 * @param mixed $gallery_id Stored gallery choice: an ID, '' or the Divi 4 default 'none'.
	 * @return string Gallery HTML, or a message when no Modula gallery can be shown.
	 */
	public static function render( $gallery_id ): string {
		if ( empty( $gallery_id ) || 'none' === $gallery_id ) {
			return esc_html__( 'Please select a Modula gallery.', 'modula-best-grid-gallery' );
		}

		$gallery = get_post( $gallery_id );

		if ( ! $gallery ) {
			return esc_html__( 'Please select a Modula gallery.', 'modula-best-grid-gallery' );
		}

		if ( 'modula-gallery' !== $gallery->post_type ) {
			return esc_html__( 'Selected ID is not a Modula gallery', 'modula-best-grid-gallery' );
		}

		return do_shortcode( '[modula id="' . absint( $gallery_id ) . '"]' );
	}

	/**
	 * The Divi 4 builder's Builder preview: the Builder preview route's render, with the per-gallery
	 * CSS printed before the gallery, or the route's message.
	 *
	 * @param mixed $gallery_id Stored gallery choice: an ID or the Divi 4 default 'none'.
	 * @return string
	 */
	public static function builder_preview( $gallery_id ): string {
		$is_chosen = is_scalar( $gallery_id ) && 1 === preg_match( '/^\d+$/', (string) $gallery_id );
		$preview   = \Modula\V2\Rest\Builder_Preview_Controller::gallery_preview( $is_chosen ? (int) $gallery_id : 0 );

		if ( is_wp_error( $preview ) ) {
			return esc_html( $preview->get_error_message() );
		}
		if ( '' === $preview['css'] ) {
			return $preview['html'];
		}
		// The CSS is built from sanitized settings, and custom CSS cannot contain `<` (sanitize_custom_css()).
		return '<style>' . $preview['css'] . '</style>' . $preview['html'];
	}

	/**
	 * Everything the Builder preview needs in a Divi builder window: the classic and Beta visitor
	 * assets, and the shared Builder preview script that starts them on injected gallery HTML.
	 * Compatible Pro adds its slider assets on `modula_divi_builder_sripts_after_modula`.
	 *
	 * @return void
	 */
	public static function enqueue_builder_preview_assets(): void {
		self::enqueue_classic_builder_assets();
		do_action( 'modula_divi_builder_sripts_after_modula' );
		\Modula\V2\Modern_Gallery::enqueue_visitor_renderer_assets( array(), array(), false );
		wp_enqueue_script( 'modula-builder-preview', MODULA_URL . 'assets/js/admin/modula-builder-preview.js', array( 'jquery' ), MODULA_LITE_VERSION, true );
		self::defer_beta_styles();
	}

	/**
	 * The Beta styles also style a classic gallery's filter bar, and a visitor page loads them only
	 * for a Beta gallery. So the builder window doesn't load them with the page: the Builder preview
	 * script adds them when it shows a Beta gallery.
	 *
	 * @return void
	 */
	private static function defer_beta_styles(): void {
		wp_dequeue_style( 'modula-gallery' );
		wp_dequeue_style( 'modula-gallery-bootstrap' );

		if ( ! \Modula\V2\Modern_Gallery::visitor_renderer_assets_available() ) {
			return;
		}

		$beta_styles = array(
			'href'      => add_query_arg( 'ver', \Modula\V2\Modern_Gallery::visitor_renderer_asset_version(), MODULA_URL . 'assets/css/front/modula-gallery.css' ),
			'inlineCss' => \Modula\V2\Modern_Gallery::gallery_chrome_inline_css(),
		);
		wp_add_inline_script( 'modula-builder-preview', 'window.modulaBuilderPreviewBetaStyles = ' . wp_json_encode( $beta_styles ) . ';', 'before' );
	}

	/**
	 * The classic visitor gallery's scripts and styles, in a Divi builder window.
	 *
	 * @return void
	 */
	public static function enqueue_classic_builder_assets(): void {
		$suffix = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';

		wp_register_style( 'modula-fancybox', MODULA_URL . 'assets/css/front/fancybox' . $suffix . '.css', null, MODULA_LITE_VERSION );
		wp_register_style( 'modula', MODULA_URL . 'assets/css/front' . $suffix . '.css', null, MODULA_LITE_VERSION );

		// Scripts necessary for some galleries
		wp_register_script( 'dompurify', MODULA_URL . 'assets/js/front/purify.min.js', array(), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula-isotope-packery', MODULA_URL . 'assets/js/front/isotope-packery' . $suffix . '.js', array( 'jquery' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula-isotope', MODULA_URL . 'assets/js/front/isotope' . $suffix . '.js', array( 'jquery' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula-grid-justified-gallery', MODULA_URL . 'assets/js/front/justifiedGallery' . $suffix . '.js', array( 'jquery' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula-fancybox', MODULA_URL . 'assets/js/front/fancybox' . $suffix . '.js', array( 'jquery', 'modulaFancybox' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modulaFancybox', MODULA_URL . 'assets/js/front/modula-fancybox' . $suffix . '.js', array( 'dompurify' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula-lazysizes', MODULA_URL . 'assets/js/front/lazysizes' . $suffix . '.js', array( 'jquery' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula', MODULA_URL . 'assets/js/front/jquery-modula' . $suffix . '.js', array( 'jquery' ), MODULA_LITE_VERSION, true );

		wp_enqueue_style( 'modula-fancybox' );
		wp_enqueue_style( 'modula' );

		wp_enqueue_script( 'modula-isotope' );
		wp_enqueue_script( 'modula-isotope-packery' );
		wp_enqueue_script( 'modula-grid-justified-gallery' );
		wp_enqueue_script( 'modula-lazysizes' );
		wp_enqueue_script( 'modula' );
		wp_enqueue_script( 'modulaFancybox' );
		Modula_Helper::add_lightbox_share_buttons_inline_script( 'modulaFancybox' );
	}
}
