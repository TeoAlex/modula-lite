<?php
/**
 * CLI seam test: Gutenberg gallery picker search query (title + id).
 *
 * php scripts/test-gutenberg-gallery-picker-search.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_gutenberg_picker_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

require_once dirname( __DIR__ ) . '/includes/features/gutenberg/class-modula-gutenberg.php';

$title_args = Modula_Gutenberg::get_gallery_search_query_args( 'Summer' );

modula_gutenberg_picker_assert(
	isset( $title_args['post_type'] ) && 'modula-gallery' === $title_args['post_type'],
	'title search queries modula-gallery posts'
);
modula_gutenberg_picker_assert(
	isset( $title_args['s'] ) && 'Summer' === $title_args['s'],
	'title fragment searches with s, not only post id'
);
modula_gutenberg_picker_assert(
	! isset( $title_args['p'] ),
	'title fragment does not constrain WP_Query p'
);
modula_gutenberg_picker_assert(
	is_null( Modula_Gutenberg::get_gallery_id_search_query_args( 'Summer' ) ),
	'non-numeric term does not add an id query'
);

$digit_title_args = Modula_Gutenberg::get_gallery_search_query_args( '42' );

modula_gutenberg_picker_assert(
	isset( $digit_title_args['s'] ) && '42' === $digit_title_args['s'],
	'numeric term still searches gallery titles'
);
modula_gutenberg_picker_assert(
	! isset( $digit_title_args['p'] ),
	'numeric title search does not AND with WP_Query p'
);

$id_args = Modula_Gutenberg::get_gallery_id_search_query_args( '42' );

modula_gutenberg_picker_assert(
	is_array( $id_args ) && isset( $id_args['p'] ) && 42 === (int) $id_args['p'],
	'numeric term searches by gallery post id'
);
modula_gutenberg_picker_assert(
	isset( $id_args['post_type'] ) && 'modula-gallery' === $id_args['post_type'],
	'id search queries modula-gallery posts'
);

if ( $failed > 0 ) {
	echo "\n{$failed} failed\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
