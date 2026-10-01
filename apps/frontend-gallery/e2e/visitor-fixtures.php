<?php
/** Temporary MU fixture: keep generated pages out of navigation on owned pages. */
// The locked runner installs this file and verifies/removes it during cleanup.
add_filter( 'get_pages', static function ( $pages ) {
	$lock = get_option( 'modula_wordpress_e2e_lock' );
	$marker = '_modula_wordpress_e2e_run';
	if ( is_admin() || ! is_array( $lock ) || empty( $lock['run'] ) || get_post_meta( get_queried_object_id(), $marker, true ) !== $lock['run'] ) {
		return $pages;
	}
	return array_values( array_filter( $pages, static function ( $page ) use ( $marker, $lock ) {
		return get_post_meta( $page->ID, $marker, true ) !== $lock['run'];
	} ) );
} );
