<?php
/**
 * CLI tests: the gallery editor's Speed Up fields follow the Settings page's
 * compression gate (editor QA 2026-10-29, ticket 06).
 *
 * Seams: Modula_Settings::compression_available() (production only, unless
 * `modula_speedup_run_local_compression` says otherwise), the editor bootstrap
 * localizing it as `compressionAvailable`, and the settings document marking
 * the compression fields `editorRequiresCompression` (editor-only: stripped
 * from the runtime schema).
 *
 * php tests/test-speedup-compression-gate.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_gate_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_gate_assert_same( $expected, $actual, $msg ) {
	global $modula_gate_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_gate_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

$modula_gate_environment = 'production';
$modula_gate_filters     = array();

// Minimal WordPress stubs: one callback per hook is enough here.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
function apply_filters( $hook, $value ) {
	global $modula_gate_filters;
	return isset( $modula_gate_filters[ $hook ] ) ? call_user_func( $modula_gate_filters[ $hook ], $value ) : $value;
}

function wp_get_environment_type() {
	global $modula_gate_environment;
	return $modula_gate_environment;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

require dirname( __DIR__ ) . '/includes/admin/settings/class-modula-settings.php';
// The settings document reads the motion catalog and the hover policy.
require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-motion-settings.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-hover-builder-policy.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-settings-schema-document.php';

use Modula\V2\Settings\Settings_Schema_Document;

/**
 * @param string        $environment wp_get_environment_type().
 * @param callable|null $filter      `modula_speedup_run_local_compression` callback.
 * @return bool
 */
function modula_gate_available( $environment, $filter = null ) {
	global $modula_gate_environment, $modula_gate_filters;
	$modula_gate_environment = $environment;
	$modula_gate_filters     = $filter ? array( 'modula_speedup_run_local_compression' => $filter ) : array();
	return Modula_Settings::compression_available();
}

// --- The gate: environment type, then the filter. ---

modula_gate_assert_same( true, modula_gate_available( 'production' ), 'production runs compression' );
foreach ( array( 'local', 'development', 'staging' ) as $modula_environment ) {
	modula_gate_assert_same( false, modula_gate_available( $modula_environment ), "{$modula_environment} does not run compression" );
}
modula_gate_assert_same(
	true,
	modula_gate_available(
		'local',
		function () {
			return true;
		}
	),
	'the filter turns compression on for a local site'
);
modula_gate_assert_same(
	false,
	modula_gate_available(
		'production',
		function () {
			return false;
		}
	),
	'the filter turns compression off in production'
);
modula_gate_assert_same(
	true,
	modula_gate_available(
		'local',
		function () {
			return '1';
		}
	),
	'a truthy filter result reads as true'
);

// --- The editor bootstrap localizes the same gate (no second check). ---

$modula_metabox_source = file_get_contents( dirname( __DIR__ ) . '/includes/v2/admin/class-settings-editor-metabox.php' );
modula_gate_assert_same(
	1,
	preg_match( "/'compressionAvailable'\s*=>\s*\\\\Modula_Settings::compression_available\(\),/", $modula_metabox_source ),
	'the editor bootstrap sends compressionAvailable from Modula_Settings::compression_available()'
);
modula_gate_assert_same(
	false,
	strpos( $modula_metabox_source, 'modula_speedup_run_local_compression' ),
	'the editor bootstrap does not evaluate the filter itself'
);

$modula_settings_source = file_get_contents( dirname( __DIR__ ) . '/includes/admin/settings/class-modula-settings.php' );
modula_gate_assert_same(
	1,
	substr_count( $modula_settings_source, "apply_filters( 'modula_speedup_run_local_compression'" ),
	'the Settings page evaluates the filter in one place'
);

// --- The compression fields carry the editor flag; the runtime schema does not. ---

$modula_performance = Settings_Schema_Document::get_settings_tree_raw()['performance'];
$modula_flagged     = array();
foreach ( $modula_performance as $modula_key => $modula_def ) {
	if ( is_array( $modula_def ) && ! empty( $modula_def['editorRequiresCompression'] ) ) {
		$modula_flagged[] = $modula_key;
	}
}
modula_gate_assert_same(
	array( 'enableOptimization', 'thumbnailOptimization', 'lightboxOptimization' ),
	$modula_flagged,
	'the three Speed Up compression controls are flagged editorRequiresCompression'
);

$modula_stripped = Settings_Schema_Document::strip_editor_presentation_keys_from_settings( array( 'performance' => $modula_performance ) );
modula_gate_assert_same(
	false,
	array_key_exists( 'editorRequiresCompression', $modula_stripped['performance']['thumbnailOptimization'] ),
	'the runtime schema drops editorRequiresCompression'
);
modula_gate_assert_same(
	'default',
	$modula_stripped['performance']['thumbnailOptimization']['default'],
	'stored-value contract unchanged: thumbnailOptimization still defaults to "default"'
);

echo 0 === $modula_gate_failures ? "\nAll speedup compression gate tests passed.\n" : "\n{$modula_gate_failures} failure(s).\n";
exit( 0 === $modula_gate_failures ? 0 : 1 );
