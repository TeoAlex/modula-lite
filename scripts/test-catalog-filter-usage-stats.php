<?php
/**
 * CLI seam tests: Catalog_Service filter usage stats (full catalog, not page slice).
 *
 * php scripts/test-catalog-filter-usage-stats.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_filter_usage_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$root = dirname( __DIR__ );
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', $root . '/' );
}
require_once $root . '/includes/v2/images/class-adapter.php';
require_once $root . '/includes/v2/images/class-catalog-service.php';

use Modula\V2\Images\Catalog_Service;

$rows = array(
	array(
		'id'      => 1,
		'filters' => 'hello world',
	),
	array(
		'id'      => 2,
		'filters' => 'hello world',
	),
	array(
		'id'      => 3,
		'filters' => 'landscape',
	),
	array(
		'id'      => 4,
		'filters' => '',
	),
	array(
		'id'      => 5,
		'filters' => 'hello world,landscape',
	),
	array(
		'id'         => 'cb-1',
		'itemKind'   => 'content-block',
		'filters'    => 'hello world',
		'embeddedId' => 'cb-1',
	),
);

$stats = Catalog_Service::build_filter_usage_stats( $rows );

modula_filter_usage_assert( 5 === $stats['filterableImageCount'], 'filterable count skips embedded rows' );
modula_filter_usage_assert( 3 === $stats['usageCounts']['hello world'], 'hello world usage across full catalog' );
modula_filter_usage_assert( 2 === $stats['usageCounts']['landscape'], 'landscape usage across full catalog' );

$page_slice  = array_slice( $rows, 0, 2 );
$slice_stats = Catalog_Service::build_filter_usage_stats( $page_slice );
modula_filter_usage_assert( 2 === $slice_stats['usageCounts']['hello world'], 'page slice alone undercounts (control)' );
modula_filter_usage_assert(
	$stats['usageCounts']['hello world'] > $slice_stats['usageCounts']['hello world'],
	'full catalog counts exceed first-page slice'
);

if ( $failures > 0 ) {
	fwrite( STDERR, "{$failures} failure(s)\n" );
	exit( 1 );
}

echo "All catalog filter usage tests passed.\n";
exit( 0 );
