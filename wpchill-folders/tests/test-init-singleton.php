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
$GLOBALS['wpchill_folders_test_actions'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @param int      $accepted Accepted args.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10, $accepted = 1 ) {
		$GLOBALS['wpchill_folders_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		unset( $accepted );
		return true;
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param string $key Key.
	 * @return string
	 */
	function sanitize_key( $key ) {
		$key = strtolower( (string) $key );
		return (string) preg_replace( '/[^a-z0-9_\-]/', '', $key );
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

$config = \WPChill\Folders\Plugin::instance()->config();
wpchill_folders_test_assert( false === $config->storage(), 'omitted storage entitlement is false' );
wpchill_folders_test_assert( false === $config->folders(), 'omitted Folders entitlement is false' );
wpchill_folders_test_assert(
	isset( $status['storage'] ) && false === $status['storage'],
	'status payload storage is false when entitlement is off'
);
wpchill_folders_test_assert(
	isset( $status['folders'] ) && false === $status['folders'],
	'status payload folders is false when entitlement is off'
);

$storage_rest_hooked = false;
foreach ( $GLOBALS['wpchill_folders_test_actions'] as $action ) {
	if ( 'rest_api_init' !== $action['hook'] || ! is_array( $action['callback'] ) ) {
		continue;
	}
	$callback_class = $action['callback'][0];
	if ( '\WPChill\Folders\Rest\Source_Groups_Controller' === $callback_class
		|| 'WPChill\Folders\Rest\Source_Groups_Controller' === $callback_class ) {
		$storage_rest_hooked = true;
		break;
	}
}
wpchill_folders_test_assert( false === $storage_rest_hooked, 'storage REST routes are not registered when entitlement is false' );

$folders_rest_hooked = false;
foreach ( $GLOBALS['wpchill_folders_test_actions'] as $action ) {
	if ( 'rest_api_init' !== $action['hook'] || ! is_array( $action['callback'] ) ) {
		continue;
	}
	$callback_class = $action['callback'][0];
	if ( 'WPChill\Folders\Rest\Collections_Controller' === $callback_class
		|| '\WPChill\Folders\Rest\Collections_Controller' === $callback_class
		|| 'WPChill\Folders\Rest\Folder_Parity_Controller' === $callback_class
		|| '\WPChill\Folders\Rest\Folder_Parity_Controller' === $callback_class
		|| 'WPChill\Folders\Rest\Discovery_Controller' === $callback_class
		|| '\WPChill\Folders\Rest\Discovery_Controller' === $callback_class ) {
		$folders_rest_hooked = true;
		break;
	}
}
wpchill_folders_test_assert( false === $folders_rest_hooked, 'Folders entitlement REST (collections, parity, discovery) is not registered when off' );

$dummy_adapter = new \WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter( array() );
wpchill_folders_test_assert(
	false === wpchill_folders_register_source_group( 'dummy', 'Dummy Drive', $dummy_adapter ),
	'public source-group register is refused when entitlement is false'
);
wpchill_folders_test_assert(
	array() === \WPChill\Folders\Plugin::instance()->source_groups()->all(),
	'plugin source groups stay empty when entitlement is false'
);

wpchill_folders_test_assert(
	function_exists( 'wpchill_folders_register_row_action' ),
	'wpchill_folders_register_row_action is defined'
);
wpchill_folders_test_assert(
	true === wpchill_folders_register_row_action(
		'media_folder',
		array(
			'id'    => 'dummy-bind',
			'label' => 'Dummy bind',
		)
	),
	'row action can be registered when storage entitlement is false'
);

$boot = \WPChill\Folders\Admin\Media_Library::boot_data();
wpchill_folders_test_assert( is_array( $boot ), 'media library boot data is an array' );
wpchill_folders_test_assert( isset( $boot['storage'] ) && false === $boot['storage'], 'boot data storage is false when entitlement is off' );
wpchill_folders_test_assert( isset( $boot['folders'] ) && false === $boot['folders'], 'boot data folders is false when entitlement is off' );
wpchill_folders_test_assert(
	isset( $boot['sourceGroups'] ) && array() === $boot['sourceGroups'],
	'boot data source groups are empty when entitlement is off'
);
wpchill_folders_test_assert(
	isset( $boot['rowActions']['media_folder'][0]['id'] ) && 'dummy-bind' === $boot['rowActions']['media_folder'][0]['id'],
	'boot data exposes host media folder row actions'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
