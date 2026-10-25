<?php
/**
 * CLI tests: the filter names the server-side catalog matches an image by
 * (gallery ticket 84).
 *
 * Seams: Catalog_Service::row_filter_tokens() and apply_filters_to_rows(),
 * the PHP side of gallery-shared's itemFilterTokens(). A comma inside a name
 * is stored as `&#44;`, as modula_gallery_filter_list_encode_tag() writes it.
 *
 * php tests/test-catalog-filter-tokens.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

use Modula\V2\Images\Catalog_Service;

$modula_catalog_tokens_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_catalog_tokens_assert_same( $expected, $actual, $msg ) {
	global $modula_catalog_tokens_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_catalog_tokens_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

require dirname( __DIR__ ) . '/includes/core/helpers/modula-gallery-filter-list.php';
require dirname( __DIR__ ) . '/includes/v2/images/class-catalog-service.php';

modula_catalog_tokens_assert_same(
	array( 'Kids', 'Pets' ),
	Catalog_Service::row_filter_tokens( array( 'filters' => ' Kids, Pets ,,' ) ),
	'comma-separated filters read trimmed, without blanks'
);

modula_catalog_tokens_assert_same(
	array( 'Rock, pop', 'Kids' ),
	Catalog_Service::row_filter_tokens( array( 'filters' => 'Rock&#44; pop,Kids' ) ),
	'a comma inside a name written as &#44; stays in the name'
);

modula_catalog_tokens_assert_same(
	array( 1 ),
	array_column(
		Catalog_Service::apply_filters_to_rows(
			array(
				array(
					'id'      => 1,
					'filters' => 'Rock&#44; pop',
				),
				array(
					'id'      => 2,
					'filters' => 'Rock',
				),
			),
			array(
				array(
					'key'   => 'category',
					'value' => 'Rock, pop',
				),
			)
		),
		'id'
	),
	'the catalog matches a filter name with a comma'
);

if ( $modula_catalog_tokens_failures > 0 ) {
	echo "\n{$modula_catalog_tokens_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll catalog filter token checks passed.\n";
