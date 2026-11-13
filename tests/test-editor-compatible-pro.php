<?php
/**
 * CLI tests: the new editors' Pro floor (spec decision 29). The new gallery
 * editor needs Pro 3.0.24; an older Pro stays Compatible Pro everywhere else
 * (paid gallery types, the visitor frontend) but its gallery-editor
 * extensions do not load, and the editor shows the update prompt instead.
 *
 * Seam: the Compatible Pro module (`modula-compatible-pro.php`). This process
 * runs with Pro 3.0.23 active, as on the release/3.0.24 branch before its
 * version bump.
 *
 * php tests/test-editor-compatible-pro.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals -- WordPress constants and functions the module reads.

define( 'ABSPATH', true );
define( 'MODULA_PRO_VERSION', '3.0.23' );

$modula_ecp_failures = 0;

/**
 * @param mixed  $expected Expected.
 * @param mixed  $actual   Actual.
 * @param string $msg      Label.
 * @return void
 */
function modula_ecp_assert_same( $expected, $actual, $msg ) {
	global $modula_ecp_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_ecp_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

function __( $text, $domain = 'default' ) {
	return $text;
}

function esc_html( $text ) {
	return (string) $text;
}

function esc_url( $url ) {
	return (string) $url;
}

require dirname( __DIR__ ) . '/includes/core/helpers/modula-compatible-pro.php';

// The editor floor is its own, higher version; the Compatible Pro floor is unchanged.
modula_ecp_assert_same( '3.0.24', MODULA_EDITOR_PRO_MIN_VERSION, 'the new editors need Pro 3.0.24' );
modula_ecp_assert_same( '3.0.0', MODULA_COMPATIBLE_PRO_MIN_VERSION, 'Compatible Pro stays at 3.0.0' );

// Pro 3.0.23: Compatible Pro (paid types, frontend), not for the new editor.
modula_ecp_assert_same( true, modula_is_compatible_pro(), 'Pro 3.0.23 is Compatible Pro: paid gallery types and the frontend keep working' );
modula_ecp_assert_same( false, modula_has_incompatible_pro(), 'no site-wide incompatible-Pro notice for Pro 3.0.23' );
modula_ecp_assert_same( true, modula_has_editor_incompatible_pro(), 'Pro 3.0.23 cannot extend the new gallery editor' );

$modula_ecp_notice = modula_editor_pro_update_notice( '3.0.21', 'https://example.test/wp-admin/plugins.php' );
modula_ecp_assert_same( true, false !== strpos( $modula_ecp_notice, 'Modula Pro 3.0.24 or newer' ), 'the editor shows the update prompt naming 3.0.24' );
modula_ecp_assert_same( true, false !== strpos( $modula_ecp_notice, 'You have Modula Pro 3.0.23' ), 'the prompt names the installed Pro' );

// The site-wide prompt still names the Compatible Pro floor.
modula_ecp_assert_same(
	true,
	false !== strpos( modula_incompatible_pro_notice_message( '3.0.21', '2.9.0', 'u' ), 'Modula Pro 3.0.0 or newer' ),
	'the site-wide prompt still asks for the Compatible Pro floor'
);

if ( $modula_ecp_failures > 0 ) {
	echo "\n{$modula_ecp_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll editor Pro floor tests passed.\n";
