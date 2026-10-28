<?php
/**
 * CLI tests: album role permissions have their own field keys, and saving
 * maps them back to the stored shape Pro applies capabilities from.
 *
 * Seams: Modula_Settings' roles config (field names and defaults) and its
 * roles pre-update filter.
 *
 * php tests/test-album-role-fields.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_album_roles_test_assert( $ok, $msg ) {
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

$GLOBALS['modula_album_roles_test_hooks'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * Records a hook callback.
	 *
	 * @param string   $hook     Hook name.
	 * @param callable $callback Callback.
	 * @return true
	 */
	function add_action( $hook, $callback ) {
		$GLOBALS['modula_album_roles_test_hooks'][ $hook ][] = $callback;
		return true;
	}
}

if ( ! function_exists( 'add_filter' ) ) {
	/**
	 * Records a hook callback.
	 *
	 * @param string   $hook     Hook name.
	 * @param callable $callback Callback.
	 * @return true
	 */
	function add_filter( $hook, $callback ) {
		return add_action( $hook, $callback );
	}
}

foreach ( array( '__', 'esc_html__', 'translate_user_role' ) as $modula_album_roles_test_fn ) {
	if ( ! function_exists( $modula_album_roles_test_fn ) ) {
		eval( "function {$modula_album_roles_test_fn}( \$text ) { return \$text; }" );
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $option  Option name.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $option, $default = false ) {
		return $GLOBALS['modula_album_roles_test_options'][ $option ] ?? $default;
	}
}

/**
 * A role whose capabilities the test sets.
 */
class Modula_Album_Roles_Test_Role {
	/** @var string[] */
	private $caps;

	/**
	 * @param string[] $caps Granted capabilities.
	 */
	public function __construct( $caps ) {
		$this->caps = $caps;
	}

	/**
	 * @param string $cap Capability.
	 * @return bool
	 */
	public function has_cap( $cap ) {
		return in_array( $cap, $this->caps, true );
	}
}

$GLOBALS['modula_album_roles_test_caps'] = array(
	'editor'      => array( 'edit_galleries', 'edit_albums', 'publish_albums' ),
	'contributor' => array( 'upload_files' ),
);

if ( ! function_exists( 'get_role' ) ) {
	/**
	 * @param string $key Role key.
	 * @return Modula_Album_Roles_Test_Role
	 */
	function get_role( $key ) {
		return new Modula_Album_Roles_Test_Role( $GLOBALS['modula_album_roles_test_caps'][ $key ] ?? array() );
	}
}

$GLOBALS['wp_roles'] = (object) array(
	'roles' => array(
		'administrator' => array( 'name' => 'Administrator' ),
		'editor'        => array( 'name' => 'Editor' ),
		'contributor'   => array( 'name' => 'Contributor' ),
		'shop_manager'  => array( 'name' => 'Shop manager' ),
	),
);

// Stored before this fix: album permissions under the gallery role key.
$GLOBALS['modula_album_roles_test_options'] = array(
	'modula_roles' => array(
		'editor'       => array(
			'enabled'        => true,
			'edit_galleries' => true,
			'edit_albums'    => true,
			'publish_albums' => true,
		),
		'editor_album' => array( 'enabled' => true ),
	),
);

if ( ! class_exists( 'Modula_Debug_Log' ) ) {
	/**
	 * Stub so Modula_Settings can construct without the debug log service.
	 */
	class Modula_Debug_Log {
		const OPTION_KEY = 'modula_debug_log';
	}
}

// Albums present, as with Pro Albums active.
eval( 'namespace Modula_Pro\Extensions\Albums; class Albums {}' );

require dirname( __DIR__ ) . '/includes/admin/settings/class-modula-settings.php';

$settings = new Modula_Settings();
$config   = ( new ReflectionMethod( 'Modula_Settings', 'get_roles' ) );
$config->setAccessible( true );
$fields = $config->invoke( $settings )['fields'];

/**
 * @param array  $fields Role fields.
 * @param string $group  `gallery` or `album`.
 * @param string $role   Role key.
 * @return array|null
 */
function modula_album_roles_test_role_field( $fields, $group, $role ) {
	foreach ( $fields as $field ) {
		$prefix = 'album' === $group ? $role . '_album.' : $role . '.';
		if ( $group === $field['group'] && $prefix . 'enabled' === $field['name'] ) {
			return $field;
		}
	}
	return null;
}

$gallery_editor     = modula_album_roles_test_role_field( $fields, 'gallery', 'editor' );
$album_editor       = modula_album_roles_test_role_field( $fields, 'album', 'editor' );
$album_contributor  = modula_album_roles_test_role_field( $fields, 'album', 'contributor' );
$gallery_names      = array_column( $gallery_editor['fields'], 'name' );
$album_names        = array_column( $album_editor['fields'], 'name' );
$album_contrib_names = array_column( $album_contributor['fields'], 'name' );

// Field names.
modula_album_roles_test_assert(
	array( 'editor_album.edit_albums', 'editor_album.edit_others_albums', 'editor_album.publish_albums', 'editor_album.delete_albums', 'editor_album.delete_others_albums', 'editor_album.read_private_albums' ) === $album_names,
	'album permissions are named under the album role key'
);
modula_album_roles_test_assert(
	array() === array_intersect( $gallery_names, $album_names ),
	'no album permission shares a field name with a gallery permission'
);
modula_album_roles_test_assert(
	! in_array( 'contributor.upload_files', $album_contrib_names, true )
		&& in_array( 'contributor.upload_files', array_column( modula_album_roles_test_role_field( $fields, 'gallery', 'contributor' )['fields'], 'name' ), true ),
	'Upload Files (one WordPress capability) is offered once, on the gallery card'
);
modula_album_roles_test_assert(
	! in_array( 'shop_manager.upload_files', array_column( modula_album_roles_test_role_field( $fields, 'gallery', 'shop_manager' )['fields'], 'name' ), true ),
	'Upload Files is not offered to roles Pro does not apply it to'
);

// Stored values still load: album defaults come from the role's capabilities.
$album_defaults = array_column( $album_editor['fields'], 'default', 'name' );
modula_album_roles_test_assert(
	true === $album_defaults['editor_album.edit_albums']
		&& true === $album_defaults['editor_album.publish_albums']
		&& false === $album_defaults['editor_album.delete_albums'],
	'album permissions show the capabilities the role already has'
);

// The save route keeps only keys in the schema built from these fields, so
// the schema is where each choice is stored.
$schema  = array();
$collect = new ReflectionMethod( 'Modula_Settings', 'collect_sanitization_from_fields' );
$collect->setAccessible( true );
$collect->invokeArgs( $settings, array( $fields, &$schema, 'modula_roles' ) );
$stored_shape = $schema['modula_roles'];
$album_caps   = array( 'edit_albums', 'edit_others_albums', 'publish_albums', 'delete_albums', 'delete_others_albums', 'read_private_albums' );
$album_keys   = array_keys( $stored_shape['editor_album'] );
sort( $album_keys );
$expected = array_merge( array( 'enabled' ), $album_caps );
sort( $expected );
modula_album_roles_test_assert( $expected === $album_keys, 'album choices are stored under the album role key' );
modula_album_roles_test_assert(
	array() === array_intersect( array_keys( $stored_shape['editor'] ), $album_caps ),
	'the gallery role stores no album permission'
);

if ( $failures > 0 ) {
	echo "{$failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
