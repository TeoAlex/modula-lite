<?php
/**
 * CLI tests: the action links on the Modula (Lite) row of the Plugins screen.
 *
 * Seam: Modula_Navigation_Handler::filter_action_links, as the
 * plugin_action_links_{MODULA_FILE} filter runs it after core added Deactivate
 * and Modula_Uninstall appended Uninstall.
 *
 * php tests/test-plugins-row-action-links.php
 *
 * @package Modula
 */

$modula_row_links_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_row_links_test_assert( $ok, $msg ) {
	global $modula_row_links_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_row_links_failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['modula_row_links_test_filters'] = array();
$GLOBALS['modula_row_links_test_caps']    = array();

/**
 * Runs callbacks registered in the test filter table.
 *
 * @param string $hook  Filter name.
 * @param mixed  $value Filtered value.
 * @return mixed
 */
function apply_filters( $hook, $value ) {
	foreach ( $GLOBALS['modula_row_links_test_filters'][ $hook ] ?? array() as $callback ) {
		$value = $callback( $value );
	}
	return $value;
}

/**
 * @param string $capability Capability.
 * @return bool
 */
function current_user_can( $capability ) {
	return in_array( $capability, $GLOBALS['modula_row_links_test_caps'], true );
}

/**
 * @param string $path Admin path.
 * @return string
 */
function admin_url( $path ) {
	return 'http://example.test/wp-admin/' . $path;
}

/**
 * @param string $url URL.
 * @return string
 */
function esc_url( $url ) {
	return str_replace( '&', '&#038;', $url );
}

/**
 * @param string $text Text.
 * @return string
 */
function esc_html__( $text ) {
	return $text;
}

require dirname( __DIR__ ) . '/includes/admin/upsells/class-modula-upsell-base.php';
require dirname( __DIR__ ) . '/includes/admin/upsells/class-modula-navigation-handler.php';

// The constructor registers hooks and loads the extensions catalog; the filter callback needs neither.
$modula_row_links_handler = ( new ReflectionClass( 'Modula_Navigation_Handler' ) )->newInstanceWithoutConstructor();

/**
 * The row's links as the filter receives them: core's Deactivate, then Uninstall.
 *
 * @return array
 */
function modula_row_links_test_core_links() {
	return array(
		'deactivate' => '<a href="plugins.php?action=deactivate">Deactivate</a>',
		0            => '<a id="modula-uninstall-link" href="#">Uninstall</a>',
	);
}

/**
 * The row's links after the Modula filter ran on core's links.
 *
 * @return array
 */
function modula_row_links_test_row() {
	global $modula_row_links_handler;
	return $modula_row_links_handler->filter_action_links( modula_row_links_test_core_links() );
}

/**
 * Link texts in display order.
 *
 * @param array $links Action links.
 * @return array
 */
function modula_row_links_test_labels( $links ) {
	return array_values(
		array_map(
			function ( $link ) {
				return trim( strip_tags( $link ) );
			},
			$links
		)
	);
}

$modula_row_links_settings_href = 'href="http://example.test/wp-admin/edit.php?post_type=modula-gallery&#038;page=modula"';

// Lite alone, settings manager.
$GLOBALS['modula_row_links_test_caps'] = array( 'manage_options' );
$modula_row_links_lite                 = modula_row_links_test_row();
modula_row_links_test_assert(
	array( 'Upgrade to Premium', 'Settings', 'Deactivate', 'Uninstall' ) === modula_row_links_test_labels( $modula_row_links_lite ),
	'Lite alone: Upgrade to Premium, Settings, Deactivate, Uninstall'
);
modula_row_links_test_assert(
	isset( $modula_row_links_lite['settings'] ) && false !== strpos( $modula_row_links_lite['settings'], $modula_row_links_settings_href ),
	'Settings opens Modula Settings'
);
modula_row_links_test_assert(
	modula_row_links_test_core_links()['deactivate'] === $modula_row_links_lite['deactivate'],
	'Deactivate keeps its key and markup'
);

// Pro with a valid license hides the upgrade link; Settings stays.
$GLOBALS['modula_row_links_test_filters']['modula_upgrade_plugin_action'] = array(
	function ( $upgrade ) {
		$upgrade['upgrade_available'] = false;
		return $upgrade;
	},
);
modula_row_links_test_assert(
	array( 'Settings', 'Deactivate', 'Uninstall' ) === modula_row_links_test_labels( modula_row_links_test_row() ),
	'upgrade unavailable: Settings, Deactivate, Uninstall'
);

// A filtered upgrade link still goes first.
$GLOBALS['modula_row_links_test_filters']['modula_upgrade_plugin_action'] = array(
	function ( $upgrade ) {
		$upgrade['link'] = '<a href="#">Renew</a>';
		return $upgrade;
	},
);
modula_row_links_test_assert(
	array( 'Renew', 'Settings', 'Deactivate', 'Uninstall' ) === modula_row_links_test_labels( modula_row_links_test_row() ),
	'a filtered upgrade link goes before Settings'
);
$GLOBALS['modula_row_links_test_filters'] = array();

// Users who cannot manage Modula settings see the row as before.
$GLOBALS['modula_row_links_test_caps'] = array( 'activate_plugins' );
modula_row_links_test_assert(
	array( 'Upgrade to Premium', 'Deactivate', 'Uninstall' ) === modula_row_links_test_labels( modula_row_links_test_row() ),
	'without manage_options: no Settings link'
);

if ( $modula_row_links_failures > 0 ) {
	echo "{$modula_row_links_failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
