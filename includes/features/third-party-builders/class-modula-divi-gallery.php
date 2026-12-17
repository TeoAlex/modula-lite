<?php
/**
 * Front-end output of the Divi module, shared by its Divi 4 and Divi 5 registrations (ADR 0060).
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
}
