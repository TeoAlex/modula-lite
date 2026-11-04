<?php
/**
 * CLI tests: the Creative gallery tile engine setting `general.creativeEngine`
 * (creative-grid-jetpack ticket 03).
 *
 * Seams: the v2 schema (default `packery`, enum), Sanitizer::sanitize_grouped()
 * (an unknown value falls back to the default, so hydrate never flips an
 * existing gallery to Mosaic), Adapter::to_grouped() and the field registry
 * (the flat `creative_engine` copy round-trips).
 *
 * php tests/test-creative-engine-setting.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_creative_engine_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_creative_engine_assert_same( $expected, $actual, $msg ) {
	global $modula_creative_engine_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_creative_engine_failures;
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
use Modula\V2\Settings\Field_Registry;
use Modula\V2\Settings\Sanitizer;
use Modula\V2\Settings\Settings_Schema_Document;

// --- The schema: a string enum defaulting to packery. ---

$modula_creative_engine_schema = Settings_Schema_Document::get_document();
$modula_creative_engine_field  = $modula_creative_engine_schema['settings']['general']['creativeEngine'] ?? null;

modula_creative_engine_assert_same( 'string', $modula_creative_engine_field['type'] ?? null, 'general.creativeEngine is a string setting' );
modula_creative_engine_assert_same( array( 'packery', 'mosaic' ), $modula_creative_engine_field['enum'] ?? null, 'its values are packery and mosaic' );
modula_creative_engine_assert_same( 'packery', $modula_creative_engine_field['default'] ?? null, 'the schema default is packery, so an existing gallery keeps its fixed-height tiles' );

// --- Sanitize: a missing or unknown value becomes packery; mosaic is kept. ---

$modula_creative_engine_missing = Sanitizer::sanitize_grouped( array( 'general' => array( 'type' => 'creative-gallery' ) ) );
modula_creative_engine_assert_same( 'packery', $modula_creative_engine_missing['general']['creativeEngine'] ?? null, 'a gallery saved before the key reads as packery' );

$modula_creative_engine_unknown = Sanitizer::sanitize_grouped( array( 'general' => array( 'creativeEngine' => 'tiled' ) ) );
modula_creative_engine_assert_same( 'packery', $modula_creative_engine_unknown['general']['creativeEngine'] ?? null, 'an unknown engine falls back to packery' );

$modula_creative_engine_mosaic = Sanitizer::sanitize_grouped( array( 'general' => array( 'creativeEngine' => 'mosaic' ) ) );
modula_creative_engine_assert_same( 'mosaic', $modula_creative_engine_mosaic['general']['creativeEngine'] ?? null, 'mosaic is stored as given' );

// --- Flat copy: creative_engine maps to general.creativeEngine both ways. ---

$modula_creative_engine_registry = Field_Registry::get_flat_to_grouped_mapping();
modula_creative_engine_assert_same(
	array(
		'group' => 'general',
		'key'   => 'creativeEngine',
	),
	$modula_creative_engine_registry['creative_engine'] ?? null,
	'the flat key creative_engine belongs to general.creativeEngine'
);

$modula_creative_engine_imported = Adapter::to_grouped( array( 'creative_engine' => 'mosaic' ) );
modula_creative_engine_assert_same( 'mosaic', $modula_creative_engine_imported['general']['creativeEngine'] ?? null, 'a flat import carries the engine into the grouped settings' );

$modula_creative_engine_flat = Adapter::to_flat( array( 'general' => array( 'creativeEngine' => 'mosaic' ) ) );
modula_creative_engine_assert_same( 'mosaic', $modula_creative_engine_flat['creative_engine'] ?? null, 'the flat copy of a mosaic gallery carries creative_engine' );

if ( $modula_creative_engine_failures > 0 ) {
	echo "\n{$modula_creative_engine_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll creative engine setting checks passed\n";
