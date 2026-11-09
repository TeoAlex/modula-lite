<?php
/**
 * CLI tests: `number` settings keep decimals (editor QA 2026-10-29, ticket 02).
 *
 * Seams: Sanitizer::sanitize_grouped() with the real v2 schema (every `number`
 * field round-trips a decimal, float bounds, `integer` still truncates) and
 * Sanitizer::without_legacy_showcase_center_scale() (galleries that stored the
 * truncated center scale `1` read as the schema default, on save and through
 * Meta_Sync's read normalization).
 *
 * php tests/test-number-settings.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_number_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_number_assert_same( $expected, $actual, $msg ) {
	global $modula_number_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_number_failures;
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

// No stored settings: the strict patch check below validates against an empty document.
function get_post_meta( $post_id, $key = '', $single = false ) {
	return $single ? '' : array();
}

function wp_json_encode( $data, $flags = 0 ) {
	return json_encode( $data, $flags );
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

if ( ! class_exists( 'WP_Error', false ) ) {
	// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals, Generic.Files.OneObjectStructurePerFile, Generic.Classes.OpeningBraceSameLine, Squiz.Commenting.ClassComment.Missing -- WordPress core class stub.
	class WP_Error {
		/** @var string */
		public $code;

		/**
		 * @param string $code Error code.
		 */
		public function __construct( $code = '' ) {
			$this->code = (string) $code;
		}
	}
}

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
// Writer::validate_strict_patch() reaches Meta_Sync for the stored settings key.
require dirname( __DIR__ ) . '/includes/v2/autoload.php';

use Modula\V2\Settings\Registry;
use Modula\V2\Settings\Sanitizer;
use Modula\V2\Settings\Writer;

/**
 * Saves one value and returns what the sanitizer stores for it.
 *
 * @param string $group Group name.
 * @param string $key   Key name.
 * @param mixed  $value Raw value.
 * @return mixed
 */
function modula_number_saved( $group, $key, $value ) {
	$saved = Sanitizer::sanitize_grouped( array( $group => array( $key => $value ) ) );
	return $saved[ $group ][ $key ];
}

// --- Every `number` field in the settings document round-trips a decimal. ---

$modula_number_fields = array();
foreach ( Registry::get_schema() as $modula_group => $modula_group_def ) {
	if ( ! is_array( $modula_group_def ) ) {
		continue;
	}
	foreach ( $modula_group_def as $modula_key => $modula_def ) {
		if ( is_array( $modula_def ) && isset( $modula_def['type'] ) && 'number' === $modula_def['type'] ) {
			$modula_number_fields[] = $modula_group . '.' . $modula_key;
		}
	}
}

modula_number_assert_same(
	array( 'showcase.centerScale', 'watermark.watermarkTextSizeShare', 'watermark.watermarkMarginShare' ),
	$modula_number_fields,
	'the settings document\'s `number` fields are showcase.centerScale and the watermark shares (update this list when one is added)'
);

foreach ( $modula_number_fields as $modula_path ) {
	list( $modula_group, $modula_key ) = explode( '.', $modula_path );
	$modula_def                        = Registry::get_key_definition( $modula_group, $modula_key );
	$modula_full_def                   = Registry::get_schema()[ $modula_group ][ $modula_key ];
	$modula_min                        = isset( $modula_full_def['minimum'] ) ? (float) $modula_full_def['minimum'] : 0.0;
	$modula_max                        = isset( $modula_full_def['maximum'] ) ? (float) $modula_full_def['maximum'] : $modula_min + 1.0;
	$modula_decimal                    = round( $modula_min + ( $modula_max - $modula_min ) * 0.37, 2 );
	modula_number_assert_same(
		$modula_decimal,
		modula_number_saved( $modula_group, $modula_key, $modula_decimal ),
		"{$modula_path} keeps the decimal {$modula_decimal}"
	);
	modula_number_assert_same( 'number', $modula_def['type'], "{$modula_path} is a number" );
}

// --- Showcase center scale: decimals, strings, float bounds, defaults. ---

modula_number_assert_same( 1.25, modula_number_saved( 'showcase', 'centerScale', 1.25 ), 'center scale 1.25 saves as 1.25' );
modula_number_assert_same( 1.55, modula_number_saved( 'showcase', 'centerScale', '1.55' ), 'center scale "1.55" (form string) saves as 1.55' );
modula_number_assert_same( 1.1, modula_number_saved( 'showcase', 'centerScale', 1.1 ), 'center scale at the 1.1 minimum stays 1.1' );
modula_number_assert_same( 1.75, modula_number_saved( 'showcase', 'centerScale', 1.75 ), 'center scale at the 1.75 maximum stays 1.75' );
modula_number_assert_same( 1.1, modula_number_saved( 'showcase', 'centerScale', 1.05 ), 'center scale 1.05 clamps up to the float minimum 1.1, not to 1' );
modula_number_assert_same( 1.75, modula_number_saved( 'showcase', 'centerScale', 1.8 ), 'center scale 1.8 clamps down to the float maximum 1.75' );
modula_number_assert_same( 1.4, modula_number_saved( 'showcase', 'centerScale', 'big' ), 'a non-numeric center scale saves the 1.4 default' );

$modula_saved = Sanitizer::sanitize_grouped( array() );
modula_number_assert_same( 1.4, $modula_saved['showcase']['centerScale'], 'a save without a center scale stores the 1.4 default' );

// --- Legacy: galleries that stored the truncated `1` read and save as the default. ---

modula_number_assert_same( 1.4, modula_number_saved( 'showcase', 'centerScale', 1 ), 'a stored legacy center scale 1 saves as the 1.4 default, not the 1.1 minimum' );
modula_number_assert_same( 1.4, modula_number_saved( 'showcase', 'centerScale', '1' ), 'a stored legacy center scale "1" saves as the 1.4 default' );

modula_number_assert_same(
	array(
		'centerScale' => 1.4,
		'gap'         => 32,
	),
	Sanitizer::without_legacy_showcase_center_scale(
		array(
			'centerScale' => 1,
			'gap'         => 32,
		)
	),
	'read normalization replaces a legacy center scale 1 with the default and keeps the other keys'
);
modula_number_assert_same(
	array( 'centerScale' => 1.3 ),
	Sanitizer::without_legacy_showcase_center_scale( array( 'centerScale' => 1.3 ) ),
	'read normalization keeps an authored center scale'
);
modula_number_assert_same(
	array(),
	Sanitizer::without_legacy_showcase_center_scale( array() ),
	'read normalization leaves a showcase group without a center scale alone'
);

// --- `integer` is unchanged: it still truncates and clamps to integers. ---

modula_number_assert_same( 'integer', Registry::get_key_definition( 'showcase', 'gap' )['type'], 'showcase.gap is an integer' );
modula_number_assert_same( 36, modula_number_saved( 'showcase', 'gap', '36.7' ), 'an integer setting still truncates 36.7 to 36' );
modula_number_assert_same( 160, modula_number_saved( 'showcase', 'gap', 500 ), 'an integer setting still clamps to its maximum' );

// --- A strict (abilities) patch accepts a `number` as JSON delivers it. ---
// JSON has one number kind: a client's 2 arrives as an integer and a stored 1.0
// reads back as 1, while the sanitizer returns the float.

$modula_strict_cases = array(
	'a whole number' => array( 2, true ),
	'a whole float'  => array( 2.0, true ),
	'a decimal'      => array( 2.5, true ),
	'a string'       => array( '2', false ),
	'a clamped value' => array( 99, false ),
);
foreach ( $modula_strict_cases as $modula_label => $modula_case ) {
	modula_number_assert_same(
		$modula_case[1],
		true === Writer::validate_strict_patch( 0, array( 'watermark' => array( 'watermarkMarginShare' => $modula_case[0] ) ) ),
		"a strict patch of watermark.watermarkMarginShare with {$modula_label} is " . ( $modula_case[1] ? 'canonical' : 'refused' )
	);
}
modula_number_assert_same(
	false,
	true === Writer::validate_strict_patch( 0, array( 'showcase' => array( 'gap' => 36.0 ) ) ),
	'a strict patch still refuses a float for an integer setting'
);

if ( $modula_number_failures > 0 ) {
	echo "\n{$modula_number_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll number settings checks passed.\n";
