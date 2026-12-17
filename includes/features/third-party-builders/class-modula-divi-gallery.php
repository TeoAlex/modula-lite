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
