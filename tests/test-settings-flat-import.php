<?php
/**
 * CLI tests: list settings imported from the flat `modula-settings` copy
 * (gallery ticket 82).
 *
 * Seams: Adapter::to_grouped() (the import a classic save or a legacy import
 * runs through Meta_Sync) and Sanitizer::sanitize_grouped() (the save that
 * follows it), with the real v2 schema. A list of text keeps its entries as
 * stored, so filter names such as `007`, `0` or `1` are not renamed; the other
 * lists and the scalar settings keep the types they import as today, since
 * the visitor shortcode reads the import unsanitized.
 *
 * php tests/test-settings-flat-import.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_flat_import_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_flat_import_assert_same( $expected, $actual, $msg ) {
	global $modula_flat_import_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_flat_import_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

// Minimal WordPress stubs: no filters registered, so the stock schema applies.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
function apply_filters( $hook, $value ) {
	return $value;
}

function sanitize_key( $key ) {
	return preg_replace( '/[^a-z0-9_\-]/', '', strtolower( (string) $key ) );
}

function sanitize_text_field( $value ) {
	return trim( preg_replace( '/\s+/', ' ', strip_tags( (string) $value ) ) );
}

function rest_sanitize_boolean( $value ) {
	return (bool) $value;
}

function absint( $value ) {
	return abs( (int) $value );
}

function wp_unslash( $value ) {
	return $value;
}

function __( $text ) {
	return $text;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

function modula_is_compatible_pro() {
	return false;
}

require dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-motion-settings.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-hover-builder-policy.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-settings-schema-document.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-registry.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-field-registry.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-watermark-scale.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-adapter.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-sanitizer.php';

use Modula\V2\Settings\Adapter;
use Modula\V2\Settings\Sanitizer;

// --- A filter list keeps its names: the import and the save that follows it. ---

$modula_flat_import_names    = array( '007', '0', '1', 'Wedding' );
$modula_flat_import_imported = Adapter::to_grouped( array( 'filters' => $modula_flat_import_names ) );

modula_flat_import_assert_same( $modula_flat_import_names, $modula_flat_import_imported['filters']['filters'], 'a flat import keeps filter names such as 007, 0 and 1 as stored' );
modula_flat_import_assert_same( $modula_flat_import_names, Sanitizer::sanitize_grouped( $modula_flat_import_imported )['filters']['filters'], 'the save after the import stores the names unchanged, so the images\' tags still match' );
modula_flat_import_assert_same( array(), Adapter::to_grouped( array( 'filters' => array() ) )['filters']['filters'], 'an emptied filter list imports empty' );

// --- The other lists and the scalar settings import with today's types. ---

$modula_flat_import_placement = array(
	'id' => '12',
	'x'  => '5',
	'y'  => '10',
	'w'  => '6',
	'h'  => '300',
	'z'  => '2',
);
$modula_flat_import_others    = Adapter::to_grouped(
	array(
		'type'                => 'grid',
		'height'              => array( '800', '600', '400' ),
		'play-icon-size'      => array( '48', '40', '32' ),
		'freeform_placements' => array( $modula_flat_import_placement ),
		'gutter'              => '0',
		'lazy_load'           => '1',
		'filterClick'         => '0',
	)
);

modula_flat_import_assert_same( array( 800, 600, 400 ), $modula_flat_import_others['general']['height'], 'the responsive heights import as numbers' );
modula_flat_import_assert_same( array( 48, 40, 32 ), $modula_flat_import_others['video']['playIconSize'], 'the play icon sizes import as numbers' );
modula_flat_import_assert_same(
	array(
		array(
			'id' => 12,
			'x'  => 5,
			'y'  => 10,
			'w'  => 6,
			'h'  => 300,
			'z'  => 2,
		),
	),
	$modula_flat_import_others['freeform']['placements'],
	'the freeform placements import with numeric fields'
);
modula_flat_import_assert_same( 'grid', $modula_flat_import_others['general']['type'], 'a text setting imports as text' );
modula_flat_import_assert_same( 0, $modula_flat_import_others['layout']['gutter'], 'a numeric setting keeps 0' );
modula_flat_import_assert_same( true, $modula_flat_import_others['performance']['lazyLoad'], 'a classic "1" imports as true' );
modula_flat_import_assert_same( false, $modula_flat_import_others['filters']['filterClick'], 'a classic "0" imports as false' );

$modula_flat_import_saved = Sanitizer::sanitize_grouped( $modula_flat_import_others );
modula_flat_import_assert_same( array( 800, 600, 400 ), $modula_flat_import_saved['general']['height'], 'the saved heights stay numbers' );
modula_flat_import_assert_same( array( 48, 40, 32 ), $modula_flat_import_saved['video']['playIconSize'], 'the saved play icon sizes stay numbers' );
modula_flat_import_assert_same(
	array_merge( $modula_flat_import_others['freeform']['placements'][0], array( 'id' => '12' ) ),
	$modula_flat_import_saved['freeform']['placements'][0],
	'the saved placement keeps its text id and numeric fields'
);

if ( $modula_flat_import_failures > 0 ) {
	echo "\n{$modula_flat_import_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll flat import checks passed.\n";
