<?php
/**
 * CLI tests: text watermark size and margin are shares of the image width
 * (editor-qa 2026-10-29 ticket 18).
 *
 * Seams: Watermark_Scale (the rule Pro burns with and the canvas preview of
 * ticket 19 reproduces), Adapter::to_grouped() (a classic flat import) and
 * Sanitizer::sanitize_grouped() (a stored v2 blob saved before the change),
 * with the real v2 schema. Saved px values convert once at the reference
 * width; afterwards the stored share wins.
 *
 * php tests/test-watermark-scale.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_wm_scale_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_wm_scale_assert_same( $expected, $actual, $msg ) {
	global $modula_wm_scale_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_wm_scale_failures;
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

/**
 * The stored v2 blob Meta_Sync reads (a gallery saved before the change).
 *
 * @return string
 */
function get_post_meta() {
	return '{"watermark":{"watermarkTextSize":80,"watermarkMargin":25,"watermarkType":"text"}}';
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
require dirname( __DIR__ ) . '/includes/v2/class-meta-sync.php';

use Modula\V2\Meta_Sync;
use Modula\V2\Settings\Adapter;
use Modula\V2\Settings\Sanitizer;
use Modula\V2\Settings\Watermark_Scale;

// --- The rule: a share of the image width, so the mark keeps its proportion. ---

modula_wm_scale_assert_same( 108, Watermark_Scale::px_for_width( 1.8, 6000 ), '1.8% of a 6000px original is 108px' );
modula_wm_scale_assert_same( 7, Watermark_Scale::px_for_width( 1.8, 400 ), '1.8% of a 400px image is 7px' );
modula_wm_scale_assert_same( 1, Watermark_Scale::px_for_width( 0.5, 40 ), 'a tiny image still gets a 1px mark' );
modula_wm_scale_assert_same( 0, Watermark_Scale::px_for_width( 0.0, 6000 ), 'a 0% margin stays 0' );
modula_wm_scale_assert_same( 60, Watermark_Scale::px_for_width( 1.0, 6000 ), '1% margin of 6000px is 60px' );

// --- Saved px convert once at the reference width. ---

modula_wm_scale_assert_same( 1000, Watermark_Scale::REFERENCE_WIDTH, 'the reference width is 1000px' );
modula_wm_scale_assert_same( 1.8, Watermark_Scale::share_from_px( 'watermarkTextSizeShare', 18 ), 'the old 18px default becomes 1.8%' );
modula_wm_scale_assert_same( 8.0, Watermark_Scale::share_from_px( 'watermarkTextSizeShare', 80 ), '80px becomes 8%' );
modula_wm_scale_assert_same( 12.0, Watermark_Scale::share_from_px( 'watermarkTextSizeShare', 500 ), 'a px size above the range clamps to 12%' );
modula_wm_scale_assert_same( 0.8, Watermark_Scale::share_from_px( 'watermarkTextSizeShare', '8' ), 'a stored string px converts too' );
modula_wm_scale_assert_same( 1.0, Watermark_Scale::share_from_px( 'watermarkMarginShare', 10 ), 'the old 10px margin becomes 1%' );
modula_wm_scale_assert_same( 0.0, Watermark_Scale::share_from_px( 'watermarkMarginShare', 0 ), 'a 0px margin stays 0%' );
modula_wm_scale_assert_same( 10.0, Watermark_Scale::share_from_px( 'watermark_margin_share', 250 ), 'a flat share key uses the same range (clamps to 10%)' );

// --- A classic flat gallery imports its px as shares. ---

$modula_wm_scale_imported = Adapter::to_grouped(
	array(
		'watermark_text_size' => '80',
		'watermark_margin'    => '25',
	)
);
// The import keeps today's numeric coercion (a whole 8.0 reads as 8); the save stores a float.
modula_wm_scale_assert_same( 8.0, (float) $modula_wm_scale_imported['watermark']['watermarkTextSizeShare'], 'flat 80px text imports as 8%' );
modula_wm_scale_assert_same( 2.5, $modula_wm_scale_imported['watermark']['watermarkMarginShare'], 'flat 25px margin imports as 2.5%' );

$modula_wm_scale_saved = Sanitizer::sanitize_grouped( $modula_wm_scale_imported );
modula_wm_scale_assert_same( 8.0, $modula_wm_scale_saved['watermark']['watermarkTextSizeShare'], 'the save after the import keeps 8%' );
modula_wm_scale_assert_same( false, array_key_exists( 'watermarkTextSize', $modula_wm_scale_saved['watermark'] ), 'the px key is not stored again' );

$modula_wm_scale_flat = Adapter::to_flat( $modula_wm_scale_saved );
modula_wm_scale_assert_same( 8.0, $modula_wm_scale_flat['watermark_text_size_share'], 'the flat copy Pro reads carries the share' );
modula_wm_scale_assert_same( false, array_key_exists( 'watermark_text_size', $modula_wm_scale_flat ), 'the flat copy drops the px key' );

// --- A stored v2 blob from before the change converts on its next read. ---

$modula_wm_scale_blob = Sanitizer::sanitize_grouped(
	array(
		'watermark' => array(
			'watermarkTextSize' => 40,
			'watermarkMargin'   => 0,
		),
	)
);
modula_wm_scale_assert_same( 4.0, $modula_wm_scale_blob['watermark']['watermarkTextSizeShare'], 'a v2 blob with 40px reads as 4%' );
modula_wm_scale_assert_same( 0.0, $modula_wm_scale_blob['watermark']['watermarkMarginShare'], 'a v2 blob with a 0px margin reads as 0%' );

// --- The editor's read of that blob (Meta_Sync) shows the converted shares, not the defaults. ---

$modula_wm_scale_read = Meta_Sync::get_settings_v2( 1, false );
modula_wm_scale_assert_same( 8.0, $modula_wm_scale_read['watermark']['watermarkTextSizeShare'], 'reading a pre-change v2 blob gives 8%, not the 1.8% default' );
modula_wm_scale_assert_same( 2.5, $modula_wm_scale_read['watermark']['watermarkMarginShare'], 'reading it gives a 2.5% margin' );
modula_wm_scale_assert_same( false, array_key_exists( 'watermarkTextSize', $modula_wm_scale_read['watermark'] ), 'the read drops the px key' );

// --- Once a share is stored it wins; the conversion never runs twice. ---

$modula_wm_scale_both = Sanitizer::sanitize_grouped(
	array(
		'watermark' => array(
			'watermarkTextSize'      => 40,
			'watermarkTextSizeShare' => 2.5,
		),
	)
);
modula_wm_scale_assert_same( 2.5, $modula_wm_scale_both['watermark']['watermarkTextSizeShare'], 'a stored share is kept over a leftover px value' );

$modula_wm_scale_new = Sanitizer::sanitize_grouped( array() );
modula_wm_scale_assert_same( 1.8, $modula_wm_scale_new['watermark']['watermarkTextSizeShare'], 'a new gallery defaults to 1.8%' );
modula_wm_scale_assert_same( 1.0, $modula_wm_scale_new['watermark']['watermarkMarginShare'], 'a new gallery margin defaults to 1%' );
modula_wm_scale_assert_same( 1.8, Watermark_Scale::default_share( 'watermarkTextSizeShare' ), 'the rule reads the document\'s text size default' );
modula_wm_scale_assert_same( 1.0, Watermark_Scale::default_share( 'watermark_margin_share' ), 'the rule reads the document\'s margin default through a flat key' );

// --- The shares Pro burns a gallery with. ---

modula_wm_scale_assert_same(
	array(
		'watermark_text_size_share' => 4.0,
		'watermark_margin_share'    => 1.5,
	),
	Watermark_Scale::gallery_flat_shares(
		array(
			'watermark_text_size' => '40',
			'watermark_margin'    => '15',
		)
	),
	'a gallery last saved in px burns with the converted shares'
);
modula_wm_scale_assert_same(
	array(
		'watermark_text_size_share' => 2.5,
		'watermark_margin_share'    => 0.0,
	),
	Watermark_Scale::gallery_flat_shares(
		array(
			'watermark_text_size'       => 40,
			'watermark_text_size_share' => '2.5',
			'watermark_margin_share'    => 0,
		)
	),
	'stored shares win over px a classic save left behind, and 0% stays 0'
);
modula_wm_scale_assert_same(
	array(
		'watermark_text_size_share' => 1.8,
		'watermark_margin_share'    => 1.0,
	),
	Watermark_Scale::gallery_flat_shares( array() ),
	'a gallery with neither key burns with the defaults'
);

if ( $modula_wm_scale_failures > 0 ) {
	echo "\n{$modula_wm_scale_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll watermark scale checks passed.\n";
