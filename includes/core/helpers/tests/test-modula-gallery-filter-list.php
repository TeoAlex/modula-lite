<?php
/**
 * CLI tests: gallery filter list remove/strip helpers.
 *
 * php includes/core/helpers/tests/test-modula-gallery-filter-list.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_filter_list_test_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require dirname( __DIR__ ) . '/modula-gallery-filter-list.php';

modula_filter_list_test_assert(
	function_exists( 'modula_gallery_filter_list_removed_names' ),
	'removed_names helper exists'
);
modula_filter_list_test_assert(
	function_exists( 'modula_gallery_filter_list_strip_names_from_images' ),
	'strip_names_from_images helper exists'
);

$removed = modula_gallery_filter_list_removed_names( array( 'alpha', 'beta' ), array( 'alpha' ) );
modula_filter_list_test_assert( array( 'beta' ) === $removed, 'partial remove reports dismissed names' );

$removed_all = modula_gallery_filter_list_removed_names( array( 'alpha', 'beta' ), array() );
modula_filter_list_test_assert( array( 'alpha', 'beta' ) === $removed_all, 'full clear reports all prior names' );

$removed_none = modula_gallery_filter_list_removed_names( array( 'alpha' ), array( 'alpha', 'beta' ) );
modula_filter_list_test_assert( array() === $removed_none, 'adds do not report removals' );

$images = array(
	array( 'id' => 1, 'filters' => 'alpha,beta' ),
	array( 'id' => 2, 'filters' => 'beta' ),
	array( 'id' => 3, 'filters' => 'gamma' ),
);
$stripped = modula_gallery_filter_list_strip_names_from_images( $images, array( 'beta' ) );
modula_filter_list_test_assert( true === $stripped['changed'], 'strip marks changed when tags removed' );
modula_filter_list_test_assert( 'alpha' === $stripped['images'][0]['filters'], 'strip keeps sibling tags' );
modula_filter_list_test_assert( '' === $stripped['images'][1]['filters'], 'strip clears sole dismissed tag' );
modula_filter_list_test_assert( 'gamma' === $stripped['images'][2]['filters'], 'strip leaves unrelated tags' );

$comma_images = array(
	array( 'id' => 4, 'filters' => 'hello&#44;world,keep' ),
);
$comma_stripped = modula_gallery_filter_list_strip_names_from_images( $comma_images, array( 'hello,world' ) );
modula_filter_list_test_assert( true === $comma_stripped['changed'], 'strip matches decoded Pro commas' );
modula_filter_list_test_assert( 'keep' === $comma_stripped['images'][0]['filters'], 'strip preserves remaining tag after Pro comma decode' );

$noop = modula_gallery_filter_list_strip_names_from_images( $images, array() );
modula_filter_list_test_assert( false === $noop['changed'] && $images === $noop['images'], 'empty removed list is a no-op' );

$clear_then_repair = modula_maybe_repair_gallery_filter_list(
	array(),
	$stripped['images']
);
modula_filter_list_test_assert(
	false === $clear_then_repair['repaired'] || ! in_array( 'beta', $clear_then_repair['list'], true ),
	'after strip, repair must not revive dismissed beta'
);

exit( $failures > 0 ? 1 : 0 );
