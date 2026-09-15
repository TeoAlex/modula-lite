<?php
/**
 * CLI seam tests: admin listing gallery item counts (classic vs v2 catalog).
 *
 * php scripts/test-listing-gallery-item-counts.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_listing_counts_assert( $ok, $msg ) {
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

require_once dirname( __DIR__ ) . '/includes/v2/rest/class-listing-gallery-item-counts.php';

use Modula\V2\Rest\Listing_Gallery_Item_Counts;

modula_listing_counts_assert(
	class_exists( Listing_Gallery_Item_Counts::class, false ),
	'Listing_Gallery_Item_Counts is loadable'
);

$selected_classic = Listing_Gallery_Item_Counts::select_catalog(
	array(
		array( 'id' => 11 ),
		array( 'id' => 12 ),
	),
	array(
		array( 'id' => 99 ),
	)
);
modula_listing_counts_assert(
	array( array( 'id' => 11 ), array( 'id' => 12 ) ) === $selected_classic,
	'non-empty classic catalog wins over v2'
);

$selected_v2 = Listing_Gallery_Item_Counts::select_catalog(
	array(),
	array(
		array( 'id' => 21 ),
		array( 'id' => 22 ),
		array( 'id' => 23 ),
		array( 'id' => 24 ),
	)
);
modula_listing_counts_assert(
	4 === count( $selected_v2 ),
	'empty classic falls back to non-empty v2 catalog'
);

$selected_v2_missing_classic = Listing_Gallery_Item_Counts::select_catalog(
	'',
	array(
		array( 'id' => 31 ),
	)
);
modula_listing_counts_assert(
	array( array( 'id' => 31 ) ) === $selected_v2_missing_classic,
	'non-array classic falls back to v2 catalog'
);

$selected_empty = Listing_Gallery_Item_Counts::select_catalog( array(), array() );
modula_listing_counts_assert(
	array() === $selected_empty,
	'truly empty catalogs stay empty (no invented rows)'
);

$counts_mixed = Listing_Gallery_Item_Counts::count_rows(
	array(
		array( 'id' => 1 ),
		array( 'id' => 'video_1' ),
		array( 'title' => 'skip-me' ),
		array( 'id' => 2 ),
	)
);
modula_listing_counts_assert(
	array(
		'images'    => 2,
		'videos'    => 1,
		'galleries' => 0,
		'total'     => 3,
	) === $counts_mixed,
	'count rows by id; skip rows without id; classify video_ prefix'
);

$counts_empty = Listing_Gallery_Item_Counts::count_rows( array() );
modula_listing_counts_assert(
	0 === $counts_empty['total'],
	'empty catalog counts as zero'
);

$v2_only_total = Listing_Gallery_Item_Counts::count_rows(
	Listing_Gallery_Item_Counts::select_catalog(
		array(),
		array(
			array( 'id' => 41 ),
			array( 'id' => 42 ),
			array( 'id' => 43 ),
			array( 'id' => 44 ),
		)
	)
);
modula_listing_counts_assert(
	4 === $v2_only_total['total'],
	'v2-only gallery (Beta catalog) reports non-zero total matching visible items'
);

if ( $failures > 0 ) {
	fwrite( STDERR, "{$failures} failure(s)\n" );
	exit( 1 );
}

echo "All listing gallery item count seam tests passed.\n";
exit( 0 );
