<?php
/**
 * CLI tests: storage connection CRUD + settings entitlement gate.
 *
 * php wpchill-folders/tests/test-storage-connections.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_connections_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

/**
 * @param mixed $value Value.
 * @return bool
 */
function wpchill_folders_connections_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_actions'] = array();
$GLOBALS['wpchill_folders_test_options'] = array();
$GLOBALS['wpchill_folders_test_menus']   = array();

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

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $key     Option key.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $key, $default = false ) {
		if ( array_key_exists( $key, $GLOBALS['wpchill_folders_test_options'] ) ) {
			return $GLOBALS['wpchill_folders_test_options'][ $key ];
		}
		return $default;
	}
}

if ( ! function_exists( 'update_option' ) ) {
	/**
	 * @param string $key   Option key.
	 * @param mixed  $value Value.
	 * @param bool   $autoload Autoload.
	 * @return bool
	 */
	function update_option( $key, $value, $autoload = null ) {
		$GLOBALS['wpchill_folders_test_options'][ $key ] = $value;
		unset( $autoload );
		return true;
	}
}

if ( ! function_exists( 'delete_option' ) ) {
	/**
	 * @param string $key Option key.
	 * @return bool
	 */
	function delete_option( $key ) {
		unset( $GLOBALS['wpchill_folders_test_options'][ $key ] );
		return true;
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param string $str String.
	 * @return string
	 */
	function sanitize_text_field( $str ) {
		return trim( strip_tags( (string) $str ) );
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

if ( ! function_exists( 'wp_generate_uuid4' ) ) {
	/**
	 * @return string
	 */
	function wp_generate_uuid4() {
		return sprintf(
			'%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
			mt_rand( 0, 0xffff ),
			mt_rand( 0, 0xffff ),
			mt_rand( 0, 0xffff ),
			mt_rand( 0, 0x0fff ) | 0x4000,
			mt_rand( 0, 0x3fff ) | 0x8000,
			mt_rand( 0, 0xffff ),
			mt_rand( 0, 0xffff ),
			mt_rand( 0, 0xffff )
		);
	}
}

if ( ! function_exists( 'add_submenu_page' ) ) {
	/**
	 * @param string   $parent Parent slug.
	 * @param string   $page_title Page title.
	 * @param string   $menu_title Menu title.
	 * @param string   $capability Capability.
	 * @param string   $menu_slug Menu slug.
	 * @param callable $callback Callback.
	 * @return string
	 */
	function add_submenu_page( $parent, $page_title, $menu_title, $capability, $menu_slug, $callback = '' ) {
		$GLOBALS['wpchill_folders_test_menus'][] = array(
			'parent'     => $parent,
			'page_title' => $page_title,
			'menu_title' => $menu_title,
			'capability' => $capability,
			'menu_slug'  => $menu_slug,
			'callback'   => $callback,
		);
		return $menu_slug;
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function __( $text, $domain = 'default' ) {
		unset( $domain );
		return $text;
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\Option_Connection_Repository;

// --- Seam: connection repository / service (persist + round-trip) ---

$repo    = new In_Memory_Connection_Repository();
$service = new Connection_Service( $repo );

$created = $service->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIAEXAMPLE',
		'secret_key' => 'secret-value',
		'bucket'     => 'photos',
	)
);
wpchill_folders_connections_assert( is_array( $created ), 'create returns array' );
wpchill_folders_connections_assert( ! empty( $created['id'] ), 'create returns id' );
wpchill_folders_connections_assert( 'https://s3.example.com' === $created['endpoint'], 'create keeps endpoint' );
wpchill_folders_connections_assert( 'auto' === $created['region'], 'create keeps region' );
wpchill_folders_connections_assert( 'AKIAEXAMPLE' === $created['access_key'], 'create keeps access_key' );
wpchill_folders_connections_assert( 'secret-value' === $created['secret_key'], 'create keeps secret_key' );
wpchill_folders_connections_assert( 'photos' === $created['bucket'], 'create keeps bucket' );

$list = $service->list_all();
wpchill_folders_connections_assert( 1 === count( $list ), 'list_all has one connection' );
wpchill_folders_connections_assert( $created['id'] === $list[0]['id'], 'list_all returns created id' );

$found = $service->find( $created['id'] );
wpchill_folders_connections_assert(
	is_array( $found )
		&& 'photos' === $found['bucket']
		&& 'secret-value' === $found['secret_key'],
	'saved connection round-trips on find'
);

$updated = $service->update(
	$created['id'],
	array(
		'bucket' => 'archives',
		'region' => 'eu-west-1',
	)
);
wpchill_folders_connections_assert(
	is_array( $updated ) && 'archives' === $updated['bucket'] && 'eu-west-1' === $updated['region'],
	'update changes bucket and region'
);
wpchill_folders_connections_assert(
	'secret-value' === $updated['secret_key'],
	'update without secret_key keeps existing secret'
);

$deleted = $service->delete( $created['id'] );
wpchill_folders_connections_assert( true === $deleted, 'delete returns true' );
wpchill_folders_connections_assert( 0 === count( $service->list_all() ), 'list_all empty after delete' );

$missing = $service->find( 'missing-id' );
wpchill_folders_connections_assert( null === $missing, 'find missing id returns null' );

$empty_bucket = $service->create(
	array(
		'region'     => 'us-east-1',
		'access_key' => 'AKIA',
		'secret_key' => 'sec',
		'bucket'     => '  ',
	)
);
wpchill_folders_connections_assert( wpchill_folders_connections_is_error( $empty_bucket ), 'empty bucket rejected' );

$aws_default = $service->create(
	array(
		'region'     => 'us-east-1',
		'access_key' => 'AKIA',
		'secret_key' => 'sec',
		'bucket'     => 'my-bucket',
	)
);
wpchill_folders_connections_assert(
	is_array( $aws_default ) && '' === $aws_default['endpoint'],
	'endpoint is optional for AWS-compatible defaults'
);

// Option-backed repository uses wpchill_* identity.
$option_repo = new Option_Connection_Repository();
$option_svc  = new Connection_Service( $option_repo );
$persisted   = $option_svc->create(
	array(
		'endpoint'   => '',
		'region'     => 'us-west-2',
		'access_key' => 'KEY',
		'secret_key' => 'SECRET',
		'bucket'     => 'opt-bucket',
	)
);
wpchill_folders_connections_assert( is_array( $persisted ), 'option repository create succeeds' );
wpchill_folders_connections_assert(
	isset( $GLOBALS['wpchill_folders_test_options']['wpchill_folders_storage_connections'] ),
	'connections persist under wpchill_folders_storage_connections'
);
$reloaded = new Connection_Service( new Option_Connection_Repository() );
$round    = $reloaded->find( $persisted['id'] );
wpchill_folders_connections_assert(
	is_array( $round ) && 'opt-bucket' === $round['bucket'] && 'SECRET' === $round['secret_key'],
	'option repository round-trips on reload'
);

class WPChill_Folders_Test_Request {
	/**
	 * @var array
	 */
	private $params;

	/**
	 * @param array $params Params.
	 */
	public function __construct( array $params = array() ) {
		$this->params = $params;
	}

	/**
	 * @param string $key Key.
	 * @return mixed
	 */
	public function get_param( $key ) {
		return array_key_exists( $key, $this->params ) ? $this->params[ $key ] : null;
	}

	/**
	 * @return array
	 */
	public function get_json_params() {
		return $this->params;
	}
}

// --- Seam: settings screen registration gated by storage entitlement ---

$GLOBALS['wpchill_folders_test_actions'] = array();
$GLOBALS['wpchill_folders_test_menus']   = array();

$ref  = new ReflectionClass( \WPChill\Folders\Plugin::class );
$prop = $ref->getProperty( 'instance' );
$prop->setAccessible( true );
$prop->setValue( null, null );

$booted_off = wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => false,
	)
);
wpchill_folders_connections_assert( true === $booted_off, 'init without storage succeeds' );

$settings_hooked_off  = false;
$connections_rest_off = false;
foreach ( $GLOBALS['wpchill_folders_test_actions'] as $action ) {
	if ( ! is_array( $action['callback'] ) ) {
		continue;
	}
	$callback_class = $action['callback'][0];
	if ( 'admin_menu' === $action['hook']
		&& ( false !== strpos( $callback_class, 'Folders_Settings' ) ) ) {
		$settings_hooked_off = true;
	}
	if ( 'rest_api_init' === $action['hook']
		&& ( false !== strpos( $callback_class, 'Connections_Controller' ) ) ) {
		$connections_rest_off = true;
	}
}
wpchill_folders_connections_assert( false === $settings_hooked_off, 'settings screen not registered when storage entitlement is false' );
wpchill_folders_connections_assert( false === $connections_rest_off, 'connections REST not registered when storage entitlement is false' );

$prop->setValue( null, null );
$GLOBALS['wpchill_folders_test_actions'] = array();
$GLOBALS['wpchill_folders_test_menus']   = array();

$booted_on = wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => true,
	)
);
wpchill_folders_connections_assert( true === $booted_on, 'init with storage succeeds' );

$settings_hooked_on  = false;
$connections_rest_on = false;
foreach ( $GLOBALS['wpchill_folders_test_actions'] as $action ) {
	if ( ! is_array( $action['callback'] ) ) {
		continue;
	}
	$callback_class = $action['callback'][0];
	if ( 'admin_menu' === $action['hook']
		&& ( false !== strpos( $callback_class, 'Folders_Settings' ) ) ) {
		$settings_hooked_on = true;
	}
	if ( 'rest_api_init' === $action['hook']
		&& ( false !== strpos( $callback_class, 'Connections_Controller' ) ) ) {
		$connections_rest_on = true;
	}
}
wpchill_folders_connections_assert( true === $settings_hooked_on, 'settings screen registered when storage entitlement is true' );
wpchill_folders_connections_assert( true === $connections_rest_on, 'connections REST registered when storage entitlement is true' );

\WPChill\Folders\Admin\Folders_Settings::register_menu();
wpchill_folders_connections_assert( 1 === count( $GLOBALS['wpchill_folders_test_menus'] ), 'Folders settings adds one submenu' );
$menu = $GLOBALS['wpchill_folders_test_menus'][0];
wpchill_folders_connections_assert( 'upload.php' === $menu['parent'], 'Folders settings lives under Media' );
wpchill_folders_connections_assert( 'wpchill-folders-storage' === $menu['menu_slug'], 'Folders storage slug is wpchill-folders-storage (workspace owns Folders)' );
wpchill_folders_connections_assert( 'upload_files' === $menu['capability'], 'Folders settings uses folders manage capability' );

// --- Seam: REST connections controller (wpchill-folders/v1) ---

$rest_repo = new In_Memory_Connection_Repository();
$rest_svc  = new Connection_Service( $rest_repo );
\WPChill\Folders\Rest\Connections_Controller::set_service( $rest_svc );
\WPChill\Folders\Rest\Connections_Controller::set_tester(
	new \WPChill\Folders\Storage\Always_Ok_Connection_Tester()
);

$list_payload = \WPChill\Folders\Rest\Connections_Controller::list_connections_payload();
wpchill_folders_connections_assert(
	isset( $list_payload['connections'] ) && array() === $list_payload['connections'],
	'connections REST list starts empty'
);

$create_req   = new WPChill_Folders_Test_Request(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIAREST',
		'secret_key' => 'rest-secret',
		'bucket'     => 'rest-bucket',
	)
);
$created_rest = \WPChill\Folders\Rest\Connections_Controller::create_connection( $create_req );
wpchill_folders_connections_assert( is_array( $created_rest ) && ! empty( $created_rest['id'] ), 'connections REST create returns connection' );
wpchill_folders_connections_assert( 'rest-bucket' === $created_rest['bucket'], 'connections REST create keeps bucket' );
wpchill_folders_connections_assert( ! isset( $created_rest['secret_key'] ), 'connections REST create does not return secret_key' );
wpchill_folders_connections_assert( ! empty( $created_rest['has_secret'] ), 'connections REST create reports has_secret' );

$list_payload = \WPChill\Folders\Rest\Connections_Controller::list_connections_payload();
wpchill_folders_connections_assert( 1 === count( $list_payload['connections'] ), 'connections REST list has one after create' );
wpchill_folders_connections_assert(
	! isset( $list_payload['connections'][0]['secret_key'] ),
	'connections REST list does not expose secret_key'
);

$patch_req = new WPChill_Folders_Test_Request(
	array(
		'id'     => $created_rest['id'],
		'bucket' => 'rest-bucket-2',
	)
);
$patched   = \WPChill\Folders\Rest\Connections_Controller::update_connection( $patch_req );
wpchill_folders_connections_assert(
	is_array( $patched ) && 'rest-bucket-2' === $patched['bucket'],
	'connections REST update changes bucket'
);

$test_req = new WPChill_Folders_Test_Request(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIAREST',
		'secret_key' => 'rest-secret',
		'bucket'     => 'rest-bucket-2',
	)
);
$tested   = \WPChill\Folders\Rest\Connections_Controller::test_connection( $test_req );
wpchill_folders_connections_assert(
	is_array( $tested ) && ! empty( $tested['ok'] ),
	'connections REST test-connection reports ok via injectable tester'
);

$delete_req   = new WPChill_Folders_Test_Request( array( 'id' => $created_rest['id'] ) );
$deleted_rest = \WPChill\Folders\Rest\Connections_Controller::delete_connection( $delete_req );
wpchill_folders_connections_assert(
	is_array( $deleted_rest ) && ! empty( $deleted_rest['deleted'] ),
	'connections REST delete reports deleted'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
