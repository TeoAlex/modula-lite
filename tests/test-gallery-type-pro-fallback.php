<?php
/**
 * CLI tests: the Bento gallery type and the Pro gallery types that render as Masonry
 * without Compatible Pro (Bento spec, ticket 02).
 *
 * Seams: the settings document's `general.type` row (enum, label, option group, Pro
 * gate), Field_Requirements' value requirements derived from it, and
 * Modern_Gallery::fallback_to_default_types(), which the visitor bootstrap sends as
 * `fallbackToDefaultTypes`.
 *
 * php tests/test-gallery-type-pro-fallback.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_fallback_failures = 0;
$modula_fallback_pro      = false;

/**
 * Strict equality assertion that prints both values on failure.
 *
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_fallback_assert_same( $expected, $actual, $msg ) {
	global $modula_fallback_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_fallback_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// Minimal WordPress stubs.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
/**
 * Filter stub: returns the value unchanged.
 *
 * @param string $hook  Hook name.
 * @param mixed  $value Filtered value.
 * @return mixed
 */
function apply_filters( $hook, $value ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundBeforeLastUsed -- Matches the core signature.
	return $value;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

/**
 * Stub of the Compatible Pro check, switched by the test.
 *
 * @return bool
 */
function modula_is_compatible_pro() {
	global $modula_fallback_pro;
	return $modula_fallback_pro;
}

// The settings document reads the motion catalog and the hover policy.
require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-motion-settings.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-hover-builder-policy.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-settings-schema-document.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-field-requirements.php';
require dirname( __DIR__ ) . '/includes/v2/class-modern-gallery.php';

use Modula\V2\Abilities\Field_Requirements;
use Modula\V2\Modern_Gallery;
use Modula\V2\Settings\Settings_Schema_Document;

// --- The settings document lists Bento as a Pro gallery type. ---

$modula_type = Settings_Schema_Document::get_settings_tree_raw()['general']['type'];

modula_fallback_assert_same( true, in_array( 'bento', $modula_type['enum'], true ), 'bento is a general.type enum value' );
modula_fallback_assert_same( 'Bento', $modula_type['enumOptionLabels']['bento'] ?? null, 'bento is labelled "Bento"' );

$modula_automatic = array();
foreach ( $modula_type['editorOptionGroups'] as $modula_group ) {
	if ( 'automatic' === $modula_group['id'] ) {
		$modula_automatic = $modula_group['values'];
	}
}
modula_fallback_assert_same( true, in_array( 'bento', $modula_automatic, true ), 'bento sits in the Automatic layouts group' );
modula_fallback_assert_same( true, in_array( 'bento', $modula_type['proEnhancements']['base'], true ), 'bento is a base Pro enhancement' );
modula_fallback_assert_same(
	true,
	false !== strpos( $modula_type['editorGalleryTypeUpsell']['needsProMessage'], 'Bento' ),
	'the gallery type upsell names Bento'
);

// --- A write of general.type = bento needs Compatible Pro. ---

modula_fallback_assert_same(
	array(
		array(
			'feature' => 'modula-pro',
			'scope'   => 'base',
		),
	),
	Field_Requirements::for_values( $modula_type )['bento'] ?? null,
	'Field_Requirements requires modula-pro (base) for bento'
);

// --- Without Compatible Pro, Freeform and Bento render as the default type. ---

$modula_fallback_pro = false;
modula_fallback_assert_same(
	array( 'freeform', 'bento' ),
	Modern_Gallery::fallback_to_default_types(),
	'without Compatible Pro, Freeform and Bento fall back to the default type'
);

$modula_fallback_pro = true;
modula_fallback_assert_same(
	array(),
	Modern_Gallery::fallback_to_default_types(),
	'with Compatible Pro, no type falls back'
);

// --- The visitor bootstrap sends that list, not a type-specific flag. ---

$modula_shortcode_source = file_get_contents( dirname( __DIR__ ) . '/includes/v2/shortcode/class-shortcode.php' );
modula_fallback_assert_same(
	1,
	preg_match( "/'fallbackToDefaultTypes'\s*=>\s*\\\\Modula\\\\V2\\\\Modern_Gallery::fallback_to_default_types\(\),/", $modula_shortcode_source ),
	'the visitor bootstrap sends fallbackToDefaultTypes from Modern_Gallery::fallback_to_default_types()'
);
modula_fallback_assert_same( false, strpos( $modula_shortcode_source, 'freeformAvailable' ), 'the visitor bootstrap no longer sends freeformAvailable' );

echo 0 === $modula_fallback_failures ? "\nAll gallery type Pro fallback tests passed.\n" : "\n{$modula_fallback_failures} failure(s).\n";
exit( 0 === $modula_fallback_failures ? 0 : 1 );
