<?php
/**
 * CLI tests: Lite host config does not set storage entitlement.
 *
 * php scripts/test-wpchill-folders-bootstrap.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_folders_bootstrap_assert( $ok, $msg ) {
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

if ( ! defined( 'MODULA_URL' ) ) {
	define( 'MODULA_URL', 'https://example.test/wp-content/plugins/modula/' );
}

$GLOBALS['modula_test_actions'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10 ) {
		$GLOBALS['modula_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		return true;
	}
}

if ( ! function_exists( 'did_action' ) ) {
	/**
	 * @return int
	 */
	function did_action() {
		return 0;
	}
}

require dirname( __DIR__ ) . '/includes/wpchill-folders-bootstrap.php';

modula_folders_bootstrap_assert(
	function_exists( 'modula_wpchill_folders_host_config' ),
	'modula_wpchill_folders_host_config is defined'
);

$config = modula_wpchill_folders_host_config();
modula_folders_bootstrap_assert( is_array( $config ), 'Lite host config is an array' );
modula_folders_bootstrap_assert(
	! array_key_exists( 'storage', $config ) || false === $config['storage'],
	'Lite host config does not set storage entitlement'
);

$scheduled = false;
foreach ( $GLOBALS['modula_test_actions'] as $action ) {
	if ( 'plugins_loaded' === $action['hook'] && 'modula_init_wpchill_folders' === $action['callback'] ) {
		$scheduled = true;
		modula_folders_bootstrap_assert(
			10 === (int) $action['priority'],
			'Lite folders init runs on plugins_loaded priority 10'
		);
	}
}
modula_folders_bootstrap_assert( $scheduled, 'Lite folders init is deferred to plugins_loaded' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
