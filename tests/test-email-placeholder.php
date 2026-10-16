<?php
/**
 * CLI tests: Lite's locked Image Proofing (Email) placeholder.
 *
 * Seam: Modula_Settings' callback on `modula_admin_page_main_tabs`, as
 * get_tabs() runs it, and the save route's sanitization schema.
 *
 * php tests/test-email-placeholder.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_email_placeholder_test_assert( $ok, $msg ) {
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

$GLOBALS['modula_email_placeholder_test_hooks'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * Records a hook callback.
	 *
	 * @param string   $hook     Hook name.
	 * @param callable $callback Callback.
	 * @return true
	 */
	function add_action( $hook, $callback ) {
		$GLOBALS['modula_email_placeholder_test_hooks'][ $hook ][] = $callback;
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

foreach ( array( '__', 'esc_html__' ) as $modula_email_placeholder_test_fn ) {
	if ( ! function_exists( $modula_email_placeholder_test_fn ) ) {
		eval( "function {$modula_email_placeholder_test_fn}( \$text ) { return \$text; }" );
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $option  Option name.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $option, $default = false ) {
		return 'admin_email' === $option ? 'owner@site.example' : $default;
	}
}

if ( ! function_exists( 'get_bloginfo' ) ) {
	/**
	 * @param string $show Site info key.
	 * @return string
	 */
	function get_bloginfo( $show ) {
		return 'name' === $show ? 'Studio Site' : '';
	}
}

if ( ! class_exists( 'Modula_Debug_Log' ) ) {
	/**
	 * Stub so Modula_Settings can construct without the debug log service.
	 */
	class Modula_Debug_Log {
		const OPTION_KEY = 'modula_debug_log';
	}
}

require dirname( __DIR__ ) . '/includes/admin/settings/class-modula-settings.php';

$settings  = new Modula_Settings();
$callbacks = array_values(
	array_filter(
		$GLOBALS['modula_email_placeholder_test_hooks']['modula_admin_page_main_tabs'] ?? array(),
		function ( $callback ) {
			return is_array( $callback ) && 'add_image_proofing_placeholder' === $callback[1];
		}
	)
);
modula_email_placeholder_test_assert( 1 === count( $callbacks ), 'the placeholder hooks into the main tabs filter' );

$lite_tabs = array(
	array(
		'slug'    => 'display',
		'subtabs' => array(),
	),
);
$tabs      = call_user_func( $callbacks[0], $lite_tabs );
$email     = end( $tabs );
$subtab    = $email['subtabs']['image_proofing'] ?? array();
$config    = $subtab['config'] ?? array();
$by_name   = array();
foreach ( $config['fields'] ?? array() as $field ) {
	$by_name[ $field['name'] ?? $field['type'] ] = $field;
}

modula_email_placeholder_test_assert( 2 === count( $tabs ) && 'image_proofing' === $email['slug'], 'without Pro, an Image Proofing main tab is added' );
modula_email_placeholder_test_assert( true === $subtab['locked'] && 'business' === $subtab['badge'], 'its subtab is locked with the Business plan' );
modula_email_placeholder_test_assert( 'modula_image_proofing_emails' === $config['option'], 'it shows the proofing email option' );
modula_email_placeholder_test_assert(
	array( 'sender', 'invitation', 'selection' ) === array_column( $config['submenu']['options'], 'value' ),
	'it lists the Sender, Invitation and Photographer notification tabs'
);
modula_email_placeholder_test_assert(
	'Studio Site' === $by_name['from_name']['default'] && 'owner@site.example' === $by_name['from_email']['default'],
	'the sender defaults are the site name and admin email, as Pro uses'
);
modula_email_placeholder_test_assert(
	'image_select' === $by_name['logo_id']['type'] && isset( $by_name['button'] ) && ! isset( $by_name['button']['api'] ),
	'it has the logo and a test email button without a route (Lite has none)'
);
modula_email_placeholder_test_assert(
	array() === array_filter( array_column( $config['fields'], 'sanitization' ) ),
	'no placeholder field has a sanitization schema'
);

$collect = new ReflectionMethod( 'Modula_Settings', 'collect_sanitization_from_fields' );
$collect->setAccessible( true );
$schema = array();
$collect->invokeArgs( $settings, array( $config['fields'], &$schema, $config['option'] ) );
modula_email_placeholder_test_assert( array() === $schema, 'so the save route never stores the proofing option in Lite' );

$pro_tabs = array(
	array(
		'slug'    => 'image_proofing',
		'subtabs' => array( 'image_proofing' => array( 'locked' => false ) ),
	),
);
modula_email_placeholder_test_assert( $pro_tabs === call_user_func( $callbacks[0], $pro_tabs ), 'with Pro’s Image Proofing tab, nothing is added' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll passed\n";
