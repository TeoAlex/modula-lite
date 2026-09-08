<?php
/**
 * CLI tests: storage entitlement, source-group registry, host row actions.
 *
 * php wpchill-folders/tests/test-source-group-registry.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_registry_assert( $ok, $msg ) {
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

use WPChill\Folders\Config;

$default = Config::from_array( array() );
wpchill_folders_registry_assert(
	false === $default->storage(),
	'storage entitlement defaults to false'
);

$entitled = Config::from_array( array( 'storage' => true ) );
wpchill_folders_registry_assert(
	true === $entitled->storage(),
	'storage entitlement is true when init config sets it'
);

$off_registry = new \WPChill\Folders\Storage\Source_Group_Registry( false );
wpchill_folders_registry_assert(
	array() === $off_registry->all(),
	'source-group registry is empty when entitlement is false'
);

$dummy_off = new \WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter( array( 'ignored' ) );
$registered_off = $off_registry->register( 'dummy', 'Dummy Drive', $dummy_off );
wpchill_folders_registry_assert( false === $registered_off, 'registering a source group is refused when entitlement is false' );
wpchill_folders_registry_assert(
	array() === $off_registry->all(),
	'refused source group is not listed'
);

$on_registry = new \WPChill\Folders\Storage\Source_Group_Registry( true );
$dummy_on    = new \WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter(
	array(
		array(
			'key'  => 'photos/',
			'name' => 'photos',
		),
	)
);
$registered_on = $on_registry->register( 'dummy', 'Dummy Drive', $dummy_on );
wpchill_folders_registry_assert( true === $registered_on, 'test host can register a dummy source group when entitled' );

$listed = $on_registry->all();
wpchill_folders_registry_assert( 1 === count( $listed ), 'entitled registry lists one source group' );
wpchill_folders_registry_assert(
	isset( $listed[0]['id'], $listed[0]['label'] ) && 'dummy' === $listed[0]['id'] && 'Dummy Drive' === $listed[0]['label'],
	'listed source group keeps id and label'
);
wpchill_folders_registry_assert(
	$listed[0]['adapter'] instanceof \WPChill\Folders\Storage\Source_Group_List_Adapter
		&& array(
			array(
				'key'  => 'photos/',
				'name' => 'photos',
			),
		) === $listed[0]['adapter']->list_children(),
	'listed source group keeps the list adapter'
);

$row_actions = new \WPChill\Folders\Storage\Row_Action_Registry();
wpchill_folders_registry_assert(
	array() === $row_actions->for_slot( 'media_folder' ),
	'media folder row actions start empty'
);
wpchill_folders_registry_assert(
	array() === $row_actions->for_slot( 'remote_prefix' ),
	'remote prefix row actions start empty'
);

$registered_action = $row_actions->register(
	'media_folder',
	array(
		'id'    => 'dummy-bind',
		'label' => 'Dummy bind',
	)
);
wpchill_folders_registry_assert( true === $registered_action, 'test host can register a dummy media folder row action' );
wpchill_folders_registry_assert(
	array(
		array(
			'id'    => 'dummy-bind',
			'label' => 'Dummy bind',
		),
	) === $row_actions->for_slot( 'media_folder' ),
	'dummy row action appears on the media folder slot'
);
wpchill_folders_registry_assert(
	array() === $row_actions->for_slot( 'remote_prefix' ),
	'media folder action does not leak onto remote prefix slot'
);

$prefix_action = $row_actions->register(
	'remote_prefix',
	array(
		'id'    => 'dummy-prefix-bind',
		'label' => 'Dummy prefix bind',
	)
);
wpchill_folders_registry_assert( true === $prefix_action, 'test host can register a dummy remote prefix row action' );
wpchill_folders_registry_assert(
	array(
		array(
			'id'    => 'dummy-prefix-bind',
			'label' => 'Dummy prefix bind',
		),
	) === $row_actions->for_slot( 'remote_prefix' ),
	'dummy row action appears on the remote prefix slot'
);

$booted = wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => true,
	)
);
wpchill_folders_registry_assert( true === $booted, 'init with storage entitlement succeeds' );
wpchill_folders_registry_assert(
	true === \WPChill\Folders\Plugin::instance()->config()->storage(),
	'plugin config storage is true'
);

$status_on = \WPChill\Folders\Rest\Status_Controller::get_status_payload();
wpchill_folders_registry_assert(
	isset( $status_on['storage'] ) && true === $status_on['storage'],
	'status payload storage is true when entitlement is on'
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
wpchill_folders_registry_assert( true === $storage_rest_hooked, 'storage source-groups REST is registered when entitlement is true' );

$plugin_dummy = new \WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter(
	array(
		array(
			'key' => 'root-a',
		),
	)
);
wpchill_folders_registry_assert(
	true === wpchill_folders_register_source_group( 'dummy', 'Dummy Drive', $plugin_dummy ),
	'test host can register a dummy source group on the booted plugin'
);

$rest_groups = \WPChill\Folders\Rest\Source_Groups_Controller::get_source_groups_payload();
wpchill_folders_registry_assert( is_array( $rest_groups ), 'source-groups payload is an array' );
wpchill_folders_registry_assert(
	isset( $rest_groups['groups'] ) && is_array( $rest_groups['groups'] ),
	'source-groups payload wraps groups'
);
wpchill_folders_registry_assert(
	array(
		array(
			'id'    => 'dummy',
			'label' => 'Dummy Drive',
		),
	) === $rest_groups['groups'],
	'source-groups REST lists registered groups without adapters'
);

wpchill_folders_registry_assert(
	true === wpchill_folders_register_row_action(
		'media_folder',
		array(
			'id'    => 'dummy-bind',
			'label' => 'Dummy bind',
		)
	),
	'test host can register a dummy row action on the booted plugin'
);

$boot_on = \WPChill\Folders\Admin\Media_Library::boot_data();
wpchill_folders_registry_assert(
	isset( $boot_on['storage'] ) && true === $boot_on['storage'],
	'boot data storage is true when entitlement is on'
);
wpchill_folders_registry_assert(
	isset( $boot_on['sourceGroups'] ) && array(
		array(
			'id'    => 'dummy',
			'label' => 'Dummy Drive',
		),
	) === $boot_on['sourceGroups'],
	'boot data lists entitled source groups'
);
wpchill_folders_registry_assert(
	isset( $boot_on['rowActions']['media_folder'][0]['id'] ) && 'dummy-bind' === $boot_on['rowActions']['media_folder'][0]['id'],
	'boot data lists dummy media folder row action'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
