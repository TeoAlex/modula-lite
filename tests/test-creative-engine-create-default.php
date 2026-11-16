<?php
/**
 * CLI tests: new Beta galleries start on the Mosaic tile engine; everything
 * that already exists, or is converted, stays on Classic tiles
 * (creative-grid-jetpack ticket 04).
 *
 * Seams: Meta_Sync::creative_engine_create_defaults() (the patch the create
 * paths write through Writer::patch()), Sanitizer::sanitize_grouped() (the
 * save of that patch, and the hydrate of a gallery without the key) and
 * Adapter::to_grouped() / to_flat() (Convert to beta imports the classic flat
 * copy; the flat copy of a stamped gallery carries the engine).
 *
 * php tests/test-creative-engine-create-default.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_engine_create_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_engine_create_assert_same( $expected, $actual, $msg ) {
	global $modula_engine_create_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_engine_create_failures;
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

/** The stored v2 blob of a Beta gallery saved before the key existed. */
function get_post_meta() {
	return '{"general":{"type":"creative-gallery","height":[800,800,800]}}';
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
use Modula\V2\Settings\Settings_Schema_Document;

// --- The create patch: general.creativeEngine = mosaic, a value the schema allows. ---

$modula_engine_create_patch = Meta_Sync::creative_engine_create_defaults();
modula_engine_create_assert_same( array( 'general' => array( 'creativeEngine' => 'mosaic' ) ), $modula_engine_create_patch, 'a new Beta gallery is stamped general.creativeEngine = mosaic' );

$modula_engine_create_enum = Settings_Schema_Document::get_document()['settings']['general']['creativeEngine']['enum'] ?? array();
modula_engine_create_assert_same( true, in_array( Meta_Sync::CREATIVE_ENGINE_CREATE_DEFAULT, $modula_engine_create_enum, true ), 'the stamped value is one the schema allows' );
modula_engine_create_assert_same( 'packery', Settings_Schema_Document::get_document()['settings']['general']['creativeEngine']['default'] ?? null, 'the schema default stays packery, so the stamp is what makes a new gallery Mosaic' );

// --- The save of that patch keeps mosaic; its flat copy carries creative_engine. ---

$modula_engine_create_saved = Sanitizer::sanitize_grouped( $modula_engine_create_patch );
modula_engine_create_assert_same( 'mosaic', $modula_engine_create_saved['general']['creativeEngine'] ?? null, 'the save after the stamp stores mosaic' );
modula_engine_create_assert_same( 'mosaic', Adapter::to_flat( $modula_engine_create_saved )['creative_engine'] ?? null, 'the flat copy of a stamped gallery carries creative_engine = mosaic, so a flat → v2 sync keeps it' );

// --- Convert to beta: the classic flat copy has no engine, so the import reads packery. ---

$modula_engine_create_classic = Adapter::to_grouped(
	array(
		'type'   => 'creative-gallery',
		'height' => array( '800', '800', '800' ),
	)
);
modula_engine_create_assert_same( false, isset( $modula_engine_create_classic['general']['creativeEngine'] ), 'a classic Creative gallery converted in place imports no engine' );
modula_engine_create_assert_same( 'packery', Sanitizer::sanitize_grouped( $modula_engine_create_classic )['general']['creativeEngine'] ?? null, 'its hydrate reads packery: the converted gallery keeps its look' );

// --- A Beta gallery saved before the key: the read adds no engine, and its hydrate reads packery. ---

$modula_engine_create_read = Meta_Sync::get_settings_v2( 1, false );
modula_engine_create_assert_same( false, isset( $modula_engine_create_read['general']['creativeEngine'] ), 'reading a gallery stored without the key stamps nothing (only create paths do)' );
modula_engine_create_assert_same( 'packery', Sanitizer::sanitize_grouped( $modula_engine_create_read )['general']['creativeEngine'] ?? null, 'its hydrate reads packery, not the create default' );

// --- The Video playlist create patch follows the same rule: bottom for new galleries, right for the rest. ---

$modula_playlist_create_patch  = Meta_Sync::video_playlist_create_defaults();
$modula_playlist_create_schema = Settings_Schema_Document::get_document()['settings']['video']['playlistPosition'] ?? array();
modula_engine_create_assert_same( array( 'video' => array( 'playlistPosition' => 'bottom' ) ), $modula_playlist_create_patch, 'a new Beta gallery is stamped video.playlistPosition = bottom' );
modula_engine_create_assert_same( true, in_array( Meta_Sync::VIDEO_PLAYLIST_CREATE_DEFAULT, $modula_playlist_create_schema['enum'] ?? array(), true ), 'the stamped playlist position is one the schema allows' );
modula_engine_create_assert_same( 'right', $modula_playlist_create_schema['default'] ?? null, 'the schema default stays right, so existing galleries keep the playlist beside the player' );
modula_engine_create_assert_same( 'bottom', Sanitizer::sanitize_grouped( $modula_playlist_create_patch )['video']['playlistPosition'] ?? null, 'the save after the stamp stores bottom' );
modula_engine_create_assert_same( 'right', Sanitizer::sanitize_grouped( $modula_engine_create_read )['video']['playlistPosition'] ?? null, 'a gallery stored without the key still reads right' );

if ( $modula_engine_create_failures > 0 ) {
	echo "\n{$modula_engine_create_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll creative engine create-default checks passed\n";
