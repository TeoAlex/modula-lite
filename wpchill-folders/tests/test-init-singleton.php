<?php
/**
 * CLI tests: wpchill-folders init singleton + status payload (REST seam data).
 *
 * php wpchill-folders/tests/test-init-singleton.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_test_assert( $ok, $msg ) {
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

// Minimal WP stubs for boot without full WordPress.
if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @param int      $accepted Accepted args.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10, $accepted = 1 ) {
		unset( $hook, $callback, $priority, $accepted );
		return true;
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

wpchill_folders_test_assert(
	function_exists( 'wpchill_folders_init' ),
	'wpchill_folders_init is defined'
);

$first = wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'asset_url'   => 'https://example.test/wpchill-folders/',
	)
);

wpchill_folders_test_assert( true === $first, 'first init returns true' );

$second = wpchill_folders_init(
	array(
		'text_domain' => 'other-host',
		'capability'  => 'manage_options',
	)
);

wpchill_folders_test_assert( false === $second, 'second init returns false (singleton)' );

wpchill_folders_test_assert(
	class_exists( '\WPChill\Folders\Plugin', false ),
	'Plugin class is loaded'
);

$status = \WPChill\Folders\Rest\Status_Controller::get_status_payload();

wpchill_folders_test_assert( is_array( $status ), 'status payload is an array' );
wpchill_folders_test_assert( ! empty( $status['ok'] ), 'status payload ok is truthy' );
wpchill_folders_test_assert(
	isset( $status['namespace'] ) && 'wpchill-folders/v1' === $status['namespace'],
	'status payload namespace is wpchill-folders/v1'
);
wpchill_folders_test_assert(
	isset( $status['version'] ) && is_string( $status['version'] ) && '' !== $status['version'],
	'status payload includes a non-empty version string'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
