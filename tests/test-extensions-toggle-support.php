<?php
/**
 * CLI tests: what Lite supplies for turning extensions on and off.
 *
 * Seams: Modula_Admin::register_submenus (the Extensions menu entry) and
 * Modula_Password_Protected_Posts::count() (the number Password Protect's
 * deactivation would clear).
 *
 * php tests/test-extensions-toggle-support.php
 *
 * @package Modula
 */

$modula_toggle_support_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_toggle_support_assert( $ok, $msg ) {
	global $modula_toggle_support_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_toggle_support_failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['modula_toggle_support_caps']     = array();
$GLOBALS['modula_toggle_support_submenus'] = array();

/**
 * Hook registration is not under test.
 *
 * @return void
 */
function add_action() {}

/**
 * Hook registration is not under test.
 *
 * @return void
 */
function add_filter() {}

/**
 * @param string $hook  Filter name.
 * @param mixed  $value Filtered value.
 * @return mixed
 */
function apply_filters( $hook, $value ) {
	return $value;
}

/**
 * @param string $capability Capability.
 * @return bool
 */
function current_user_can( $capability ) {
	return in_array( $capability, $GLOBALS['modula_toggle_support_caps'], true );
}

/**
 * @param string $text Text.
 * @return string
 */
function esc_html__( $text ) {
	return $text;
}

/**
 * Records the submenu entries Modula registers.
 *
 * @param string $parent_slug Parent menu.
 * @param string $page_title  Page title.
 * @param string $menu_title  Menu title.
 * @param string $capability  Capability WordPress checks before showing it.
 * @param string $menu_slug   Page slug.
 * @return void
 */
function add_submenu_page( $parent_slug, $page_title, $menu_title, $capability, $menu_slug ) {
	$GLOBALS['modula_toggle_support_submenus'][ $menu_slug ] = $capability;
}

/**
 * Only the priority sort is used.
 */
class Modula_Helper {
	/**
	 * @param array $a Link.
	 * @param array $b Link.
	 * @return int
	 */
	public static function sort_data_by_priority( $a, $b ) {
		return $a['priority'] <=> $b['priority'];
	}
}

/**
 * Failure result, as WordPress defines it.
 */
class WP_Error {
	/** @var string */
	public $code;

	/**
	 * @param string $code    Error code.
	 * @param string $message Message.
	 * @param mixed  $data    Data.
	 */
	public function __construct( $code = '', $message = '', $data = '' ) {
		$this->code = $code;
	}
}

/**
 * @param string $text Text.
 * @return string
 */
function __( $text ) {
	return $text;
}

/**
 * Records the query and answers with a preset value.
 */
class Modula_Toggle_Support_Wpdb {
	/** @var string */
	public $posts = 'wp_posts';

	/** @var string Last query run. */
	public $query = '';

	/** @var mixed What get_var() returns. */
	public $answer = null;

	/**
	 * @param string $query SQL with placeholders.
	 * @param mixed  ...$args Values.
	 * @return string
	 */
	public function prepare( $query, ...$args ) {
		// Like wpdb::prepare(), a single array holds the values.
		if ( 1 === count( $args ) && is_array( $args[0] ) ) {
			$args = $args[0];
		}
		foreach ( $args as $arg ) {
			$query = preg_replace( '/%s/', "'" . $arg . "'", $query, 1 );
		}
		return $query;
	}

	/**
	 * @param string $query SQL.
	 * @return mixed
	 */
	public function get_var( $query ) {
		$this->query = $query;
		return $this->answer;
	}
}

require dirname( __DIR__ ) . '/includes/admin/class-modula-admin.php';
require dirname( __DIR__ ) . '/includes/admin/rest-api/class-modula-password-protected-posts.php';

// The Extensions menu entry: manage_options, also without install_plugins.
$GLOBALS['modula_toggle_support_caps'] = array( 'manage_options' );
( new ReflectionClass( 'Modula_Admin' ) )->newInstanceWithoutConstructor()->register_submenus();
modula_toggle_support_assert(
	isset( $GLOBALS['modula_toggle_support_submenus']['modula-addons'] ),
	'Extensions is registered for a manage_options user without install_plugins'
);
modula_toggle_support_assert(
	'manage_options' === ( $GLOBALS['modula_toggle_support_submenus']['modula-addons'] ?? '' ),
	'Extensions requires manage_options'
);

// The password-protected count matches what Password Protect's deactivation clears.
$GLOBALS['wpdb']         = new Modula_Toggle_Support_Wpdb();
$GLOBALS['wpdb']->answer = '3';
modula_toggle_support_assert(
	3 === Modula_Password_Protected_Posts::count(),
	'count is an integer'
);
$modula_toggle_support_sql = $GLOBALS['wpdb']->query;
modula_toggle_support_assert(
	false !== strpos( $modula_toggle_support_sql, 'FROM wp_posts' )
		&& false !== strpos( $modula_toggle_support_sql, "post_password != ''" ),
	'counts posts that have a password'
);
modula_toggle_support_assert(
	false !== strpos( $modula_toggle_support_sql, "'modula-gallery'" )
		&& false !== strpos( $modula_toggle_support_sql, "'modula-album'" ),
	'counts galleries and albums'
);
modula_toggle_support_assert(
	false === strpos( $modula_toggle_support_sql, 'post_status' ),
	'counts every status, as the deactivation clears every status'
);

$GLOBALS['wpdb']->answer     = null;
$modula_toggle_support_error = Modula_Password_Protected_Posts::count();
modula_toggle_support_assert(
	$modula_toggle_support_error instanceof WP_Error,
	'a failed query is an error, not zero'
);

if ( $modula_toggle_support_failures > 0 ) {
	echo "{$modula_toggle_support_failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
