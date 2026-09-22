<?php
/**
 * CLI seam test: Modula AI local hostname + locale mapping (mirrors JS helpers).
 *
 * php scripts/test-modula-ai-availability.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_ai_avail_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! defined( 'MODULA_AI_ENDPOINT' ) ) {
	define( 'MODULA_AI_ENDPOINT', 'https://example.test' );
}

if ( ! function_exists( 'site_url' ) ) {
	/**
	 * @return string
	 */
	function site_url() {
		return 'https://example.com';
	}
}

if ( ! function_exists( 'get_locale' ) ) {
	/**
	 * @return string
	 */
	function get_locale() {
		return 'en_US';
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $key     Option.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $key, $default = false ) {
		unset( $key );
		return $default;
	}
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

require_once dirname( __DIR__ ) . '/includes/features/ai/class-ai-helper.php';

use Modula\Ai\Ai_Helper;

modula_ai_avail_assert( Ai_Helper::is_local_hostname( 'localhost' ), 'localhost is local' );
modula_ai_avail_assert( Ai_Helper::is_local_hostname( '127.0.0.1' ), '127.0.0.1 is local' );
modula_ai_avail_assert( Ai_Helper::is_local_hostname( '::1' ), '::1 is local' );
modula_ai_avail_assert( Ai_Helper::is_local_hostname( 'modula.local' ), '*.local is local' );
modula_ai_avail_assert( ! Ai_Helper::is_local_hostname( 'example.com' ), 'example.com is not local' );
modula_ai_avail_assert( ! Ai_Helper::is_local_hostname( '192.168.1.10' ), 'LAN IP is not local by host rule' );

modula_ai_avail_assert( 'en' === Ai_Helper::map_wp_locale_to_ai_language( 'en_US' ), 'en_US → en' );
modula_ai_avail_assert( 'ro' === Ai_Helper::map_wp_locale_to_ai_language( 'ro_RO' ), 'ro_RO → ro' );
modula_ai_avail_assert( 'zh-TW' === Ai_Helper::map_wp_locale_to_ai_language( 'zh_TW' ), 'zh_TW → zh-TW' );
modula_ai_avail_assert(
	'en' === Ai_Helper::map_wp_locale_to_ai_language( 'xx_YY', array( 'en', 'ro', 'de' ) ),
	'unknown with allow-list → en'
);

if ( $failed > 0 ) {
	fwrite( STDERR, "{$failed} assertion(s) failed\n" );
	exit( 1 );
}

echo "All assertions passed.\n";
exit( 0 );
