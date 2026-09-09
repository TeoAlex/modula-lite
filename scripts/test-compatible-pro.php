<?php
/**
 * CLI seam tests: Compatible Pro (Lite treats Pro as Pro only at >= 3.0.0).
 *
 * php scripts/test-compatible-pro.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_compatible_pro_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function __( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'esc_url' ) ) {
	/**
	 * @param string $url URL.
	 * @return string
	 */
	function esc_url( $url ) {
		return $url;
	}
}

if ( ! function_exists( 'esc_html' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html( $text ) {
		return $text;
	}
}

require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-compatible-pro.php';

modula_compatible_pro_assert( function_exists( 'modula_is_compatible_pro_version' ), 'modula_is_compatible_pro_version is loadable' );

modula_compatible_pro_assert( ! modula_is_compatible_pro_version( '' ), 'empty version is not Compatible Pro' );
modula_compatible_pro_assert( ! modula_is_compatible_pro_version( '2.12.0' ), 'Pro 2.12.0 is not Compatible Pro' );
modula_compatible_pro_assert( ! modula_is_compatible_pro_version( '2.14.0' ), 'Pro 2.14.0 is not Compatible Pro' );
modula_compatible_pro_assert( ! modula_is_compatible_pro_version( '3.0.0-beta' ), 'Pro 3.0.0-beta is not Compatible Pro' );
modula_compatible_pro_assert( ! modula_is_compatible_pro_version( '3.0.0-rc.1' ), 'Pro 3.0.0-rc.1 is not Compatible Pro' );
modula_compatible_pro_assert( modula_is_compatible_pro_version( '3.0.0' ), 'Pro 3.0.0 is Compatible Pro' );
modula_compatible_pro_assert( modula_is_compatible_pro_version( '3.0.1' ), 'Pro 3.0.1 is Compatible Pro' );
modula_compatible_pro_assert( modula_is_compatible_pro_version( '3.1.0' ), 'Pro 3.1.0 is Compatible Pro' );

modula_compatible_pro_assert( ! defined( 'MODULA_PRO_VERSION' ), 'harness does not define MODULA_PRO_VERSION' );
modula_compatible_pro_assert( ! modula_is_compatible_pro(), 'missing Pro is not Compatible Pro' );
modula_compatible_pro_assert( ! modula_has_incompatible_pro(), 'missing Pro is not incompatible Pro' );

$message = modula_incompatible_pro_notice_message( '3.0.0', '2.12.3', 'https://example.test/wp-admin/plugins.php' );
modula_compatible_pro_assert( is_string( $message ) && '' !== $message, 'notice message is a non-empty string' );
modula_compatible_pro_assert( false !== strpos( $message, '3.0.0' ), 'notice message includes Lite version' );
modula_compatible_pro_assert( false !== strpos( $message, '2.12.3' ), 'notice message includes installed Pro version' );
modula_compatible_pro_assert( false !== strpos( $message, 'plugins.php' ), 'notice message links to plugins.php' );

if ( $failures > 0 ) {
	echo "\n{$failures} assertion(s) failed\n";
	exit( 1 );
}

echo "\nAll assertions passed\n";
exit( 0 );
