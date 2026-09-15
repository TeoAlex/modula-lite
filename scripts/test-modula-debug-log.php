<?php
/**
 * CLI seam tests: Modula Debug Log service (ticket 01).
 *
 * php scripts/test-modula-debug-log.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_debug_log_assert( $ok, $msg ) {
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

if ( ! defined( 'MODULA_PATH' ) ) {
	define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );
}

if ( ! defined( 'DAY_IN_SECONDS' ) ) {
	define( 'DAY_IN_SECONDS', 86400 );
}

$GLOBALS['modula_test_options']        = array();
$GLOBALS['modula_debug_log_now']       = 1_700_000_000;
$GLOBALS['modula_test_upload_basedir'] = MODULA_PATH . 'scripts/.tmp-modula-debug-log-' . getmypid();
$GLOBALS['modula_test_upload_error']   = false;

/**
 * Reset harness state between cases.
 *
 * @return void
 */
function modula_debug_log_reset_harness() {
	$GLOBALS['modula_test_options']      = array();
	$GLOBALS['modula_debug_log_now']     = 1_700_000_000;
	$GLOBALS['modula_test_upload_error'] = false;

	$basedir = $GLOBALS['modula_test_upload_basedir'];
	if ( is_dir( $basedir ) ) {
		modula_debug_log_rrmdir( $basedir );
	}
	mkdir( $basedir, 0777, true );

	if ( class_exists( 'Modula_Debug_Log', false ) ) {
		Modula_Debug_Log::reset_instance_for_tests();
	}
}

/**
 * @param string $dir Directory.
 * @return void
 */
function modula_debug_log_rrmdir( $dir ) {
	if ( ! is_dir( $dir ) ) {
		return;
	}
	$items = scandir( $dir );
	if ( false === $items ) {
		return;
	}
	foreach ( $items as $item ) {
		if ( '.' === $item || '..' === $item ) {
			continue;
		}
		$path = $dir . '/' . $item;
		if ( is_dir( $path ) ) {
			modula_debug_log_rrmdir( $path );
		} else {
			unlink( $path );
		}
	}
	rmdir( $dir );
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $key     Key.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $key, $default = false ) {
		return array_key_exists( $key, $GLOBALS['modula_test_options'] )
			? $GLOBALS['modula_test_options'][ $key ]
			: $default;
	}
}

if ( ! function_exists( 'update_option' ) ) {
	/**
	 * @param string $key    Key.
	 * @param mixed  $value  Value.
	 * @param mixed  $autoload Optional autoload (ignored in harness).
	 * @return bool
	 */
	function update_option( $key, $value, $autoload = null ) {
		unset( $autoload );
		$GLOBALS['modula_test_options'][ $key ] = $value;
		return true;
	}
}

if ( ! function_exists( 'delete_option' ) ) {
	/**
	 * @param string $key Key.
	 * @return bool
	 */
	function delete_option( $key ) {
		unset( $GLOBALS['modula_test_options'][ $key ] );
		return true;
	}
}

if ( ! function_exists( 'wp_upload_dir' ) ) {
	/**
	 * @return array
	 */
	function wp_upload_dir() {
		return array(
			'basedir' => $GLOBALS['modula_test_upload_basedir'],
			'baseurl' => 'https://example.test/wp-content/uploads',
			'error'   => $GLOBALS['modula_test_upload_error'],
		);
	}
}

if ( ! function_exists( 'wp_mkdir_p' ) ) {
	/**
	 * @param string $target Target.
	 * @return bool
	 */
	function wp_mkdir_p( $target ) {
		if ( is_dir( $target ) ) {
			return true;
		}
		return mkdir( $target, 0777, true );
	}
}

if ( ! function_exists( 'trailingslashit' ) ) {
	/**
	 * @param string $value Path.
	 * @return string
	 */
	function trailingslashit( $value ) {
		return rtrim( $value, '/\\' ) . '/';
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		if ( 'modula_debug_log_now' === $hook && isset( $GLOBALS['modula_debug_log_now'] ) ) {
			return (int) $GLOBALS['modula_debug_log_now'];
		}
		return $value;
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_key( $value ) {
		return strtolower( preg_replace( '/[^a-z0-9_\-]/', '', (string) $value ) );
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_text_field( $value ) {
		$value = (string) $value;
		$value = strip_tags( $value );
		$value = preg_replace( '/[\r\n\t]+/', ' ', $value );
		return trim( $value );
	}
}

if ( ! function_exists( 'wp_json_encode' ) ) {
	/**
	 * @param mixed $data Data.
	 * @return string|false
	 */
	function wp_json_encode( $data ) {
		return json_encode( $data );
	}
}

require_once MODULA_PATH . 'includes/features/debug-log/class-modula-debug-log.php';

// --- Default inactive: writes are no-ops ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
modula_debug_log_assert( ! $log->is_active(), 'default inactive' );
$log->write( 'error', 'settings.rest', 'boom', array( 'route' => '/general-settings' ) );
$status = $log->get_status();
modula_debug_log_assert( empty( $status['has_file'] ), 'inactive write creates no file' );
modula_debug_log_assert( 0 === (int) $status['size'], 'inactive write size is 0' );

// --- Enable: expiry window + JSONL write ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
modula_debug_log_assert( $log->is_active(), 'active after enable' );
$status = $log->get_status();
modula_debug_log_assert( ( 1_700_000_000 + ( 7 * DAY_IN_SECONDS ) ) === (int) $status['expires_at'], 'enable sets ~7 day expiry' );
$log->write(
	'error',
	'settings.rest',
	'save failed',
	array(
		'route'      => '/general-settings',
		'gallery_id' => 12,
	)
);
$status = $log->get_status();
modula_debug_log_assert( ! empty( $status['has_file'] ), 'active write creates file' );
$payload = $log->get_download_payload();
modula_debug_log_assert( is_array( $payload ) && isset( $payload['body'] ), 'download payload available' );
$lines = array_values( array_filter( explode( "\n", trim( $payload['body'] ) ) ) );
modula_debug_log_assert( 1 === count( $lines ), 'one JSONL line after one write' );
$entry = json_decode( $lines[0], true );
modula_debug_log_assert( is_array( $entry ), 'line is JSON object' );
modula_debug_log_assert( isset( $entry['ts'], $entry['level'], $entry['channel'], $entry['message'] ), 'entry has required keys' );
modula_debug_log_assert( 'error' === $entry['level'], 'level is error' );
modula_debug_log_assert( 'settings.rest' === $entry['channel'], 'channel preserved' );
modula_debug_log_assert( 'save failed' === $entry['message'], 'message preserved' );
modula_debug_log_assert( isset( $entry['context']['route'], $entry['context']['gallery_id'] ), 'allowed context kept' );

// --- Forbidden context stripped ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$log->write(
	'error',
	'gallery.persist',
	'persist failed',
	array(
		'gallery_id'   => 5,
		'body'         => '{"secret":true}',
		'token'        => 'abc',
		'password'     => 'x',
		'access_token' => 'y',
		'route'        => '/modula/v1/settings',
	)
);
$payload = $log->get_download_payload();
$entry   = json_decode( trim( $payload['body'] ), true );
modula_debug_log_assert( isset( $entry['context']['gallery_id'], $entry['context']['route'] ), 'safe context kept' );
modula_debug_log_assert( ! isset( $entry['context']['body'], $entry['context']['token'], $entry['context']['password'], $entry['context']['access_token'] ), 'forbidden context stripped' );

// --- Expiry: writes stop, file kept ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$log->write( 'error', 'settings.rest', 'before expiry', array() );
$GLOBALS['modula_debug_log_now'] = 1_700_000_000 + ( 7 * DAY_IN_SECONDS ) + 1;
Modula_Debug_Log::reset_instance_for_tests();
$log = Modula_Debug_Log::get_instance();
modula_debug_log_assert( ! $log->is_active(), 'inactive after expiry' );
$log->write( 'error', 'settings.rest', 'after expiry', array() );
$payload = $log->get_download_payload();
modula_debug_log_assert( is_array( $payload ) && false !== strpos( $payload['body'], 'before expiry' ), 'file kept after expiry' );
modula_debug_log_assert( false === strpos( $payload['body'], 'after expiry' ), 'no write after expiry' );

// --- Disable: stops writes, keeps file ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$log->write( 'error', 'shortcode.bootstrap', 'boot fail', array() );
$log->disable();
modula_debug_log_assert( ! $log->is_active(), 'inactive after disable' );
$log->write( 'error', 'shortcode.bootstrap', 'should not appear', array() );
$payload = $log->get_download_payload();
modula_debug_log_assert( false !== strpos( $payload['body'], 'boot fail' ), 'file kept after disable' );
modula_debug_log_assert( false === strpos( $payload['body'], 'should not appear' ), 'no write after disable' );

// --- Clear empties file without re-enabling ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$log->write( 'error', 'settings.rest', 'to clear', array() );
$log->clear();
$status = $log->get_status();
modula_debug_log_assert( empty( $status['has_file'] ) || 0 === (int) $status['size'], 'clear removes file content' );
modula_debug_log_assert( $log->is_active(), 'clear does not disable' );
modula_debug_log_assert( null === $log->get_download_payload() || '' === trim( (string) ( $log->get_download_payload()['body'] ?? '' ) ), 'download empty after clear' );

// --- Protection files ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$dir = trailingslashit( $GLOBALS['modula_test_upload_basedir'] ) . Modula_Debug_Log::DIR_NAME;
modula_debug_log_assert( is_file( $dir . '/index.php' ), 'index.php protection present' );
modula_debug_log_assert( is_file( $dir . '/.htaccess' ), '.htaccess deny present' );

// --- Size cap keeps newest under ~2 MB ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$chunk = str_repeat( 'x', 400 );
for ( $i = 0; $i < 6000; $i++ ) {
	$log->write( 'error', 'settings.rest', 'bulk-' . $i . '-' . $chunk, array( 'n' => $i ) );
}
$status = $log->get_status();
modula_debug_log_assert( (int) $status['size'] <= Modula_Debug_Log::MAX_BYTES, 'size under cap' );
$payload = $log->get_download_payload();
modula_debug_log_assert( false !== strpos( $payload['body'], 'bulk-5999-' ), 'newest entries retained' );

// --- Unwritable uploads: write does not throw ---
modula_debug_log_reset_harness();
$log = Modula_Debug_Log::get_instance();
$log->enable();
$GLOBALS['modula_test_upload_error'] = 'fail';
$threw                               = false;
try {
	$log->write( 'error', 'settings.rest', 'should swallow', array() );
} catch ( Throwable $e ) {
	$threw = true;
	unset( $e );
}
modula_debug_log_assert( ! $threw, 'unwritable write does not throw' );

// --- Option key constant for uninstall ---
modula_debug_log_assert( 'modula_debug_log' === Modula_Debug_Log::OPTION_KEY, 'option key is modula_debug_log' );

// --- Channel constants + log_failure helper ---
modula_debug_log_assert( 'settings.rest' === Modula_Debug_Log::CHANNEL_SETTINGS_REST, 'settings.rest channel' );
modula_debug_log_assert( 'gallery.persist' === Modula_Debug_Log::CHANNEL_GALLERY_PERSIST, 'gallery.persist channel' );
modula_debug_log_assert( 'shortcode.bootstrap' === Modula_Debug_Log::CHANNEL_SHORTCODE_BOOTSTRAP, 'shortcode.bootstrap channel' );
modula_debug_log_assert( 'album.persist' === Modula_Debug_Log::CHANNEL_ALBUM_PERSIST, 'album.persist channel' );
modula_debug_log_reset_harness();
Modula_Debug_Log::log_failure( Modula_Debug_Log::CHANNEL_SETTINGS_REST, 'should not write when inactive', array() );
modula_debug_log_assert( empty( Modula_Debug_Log::get_instance()->get_status()['has_file'] ), 'log_failure no-op when inactive' );
Modula_Debug_Log::get_instance()->enable();
Modula_Debug_Log::log_failure(
	Modula_Debug_Log::CHANNEL_GALLERY_PERSIST,
	'instrumented failure',
	array(
		'gallery_id' => 9,
		'error_code' => 'rest_empty_request',
	)
);
$payload = Modula_Debug_Log::get_instance()->get_download_payload();
$entry   = json_decode( trim( $payload['body'] ), true );
modula_debug_log_assert( 'gallery.persist' === ( $entry['channel'] ?? '' ), 'log_failure writes channel' );
modula_debug_log_assert( 'instrumented failure' === ( $entry['message'] ?? '' ), 'log_failure writes message' );

// Cleanup temp dir.
if ( is_dir( $GLOBALS['modula_test_upload_basedir'] ) ) {
	modula_debug_log_rrmdir( $GLOBALS['modula_test_upload_basedir'] );
}

if ( $failures > 0 ) {
	echo "\n{$failures} assertion(s) failed\n";
	exit( 1 );
}

echo "\nAll assertions passed\n";
exit( 0 );
