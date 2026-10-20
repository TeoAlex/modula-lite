<?php
/**
 * CLI tests: saving the roles option does not depend on the Pro Roles class.
 *
 * Seam: Modula_Settings' roles pre-update filter and update action, as the
 * settings save route runs them.
 *
 * php tests/test-roles-save-without-pro.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_roles_test_assert( $ok, $msg ) {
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

$GLOBALS['modula_roles_test_hooks'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * Records a hook callback.
	 *
	 * @param string   $hook     Hook name.
	 * @param callable $callback Callback.
	 * @return true
	 */
	function add_action( $hook, $callback ) {
		$GLOBALS['modula_roles_test_hooks'][ $hook ][] = $callback;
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

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html__( $text ) {
		return $text;
	}
}

if ( ! class_exists( 'WP_Error' ) ) {
	/**
	 * Minimal WP_Error for the CLI.
	 */
	class WP_Error {
		/** @var string */
		public $code;
		/** @var string */
		public $message;
		/** @var array */
		public $data;

		/**
		 * @param string $code    Code.
		 * @param string $message Message.
		 * @param array  $data    Data.
		 */
		public function __construct( $code, $message, $data = array() ) {
			$this->code    = $code;
			$this->message = $message;
			$this->data    = $data;
		}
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

/**
 * Runs the callbacks recorded for a hook, as apply_filters would.
 *
 * @param string $hook  Hook name.
 * @param mixed  $value Value.
 * @return mixed
 */
function modula_roles_test_run( $hook, $value ) {
	foreach ( $GLOBALS['modula_roles_test_hooks'][ $hook ] ?? array() as $callback ) {
		$result = call_user_func( $callback, $value );
		$value  = null === $result ? $value : $result;
	}
	return $value;
}

new Modula_Settings();

$roles = array(
	'editor' => array(
		'enabled'        => true,
		'edit_galleries' => true,
	),
);

// Without Pro.
$refused = modula_roles_test_run( 'modula_settings_api_pre_update_modula_roles', $roles );
modula_roles_test_assert(
	$refused instanceof WP_Error && 'modula_roles_requires_pro' === $refused->code,
	'without Pro the roles save is refused before anything is written'
);

$fatal = null;
try {
	modula_roles_test_run( 'modula_settings_api_update_modula_roles', $roles );
} catch ( \Throwable $error ) {
	$fatal = $error;
}
modula_roles_test_assert( null === $fatal, 'without Pro applying capabilities does not fatal' );

// With Pro: a stand-in for the Pro Roles class records what it is given.
eval(
	'namespace Modula_Pro\Extensions\Roles;
	class Roles {
		public static $sanitized = array();
		public function sanitize_option( $current = false ) {
			self::$sanitized[] = $current;
		}
	}'
);

modula_roles_test_assert(
	$roles === modula_roles_test_run( 'modula_settings_api_pre_update_modula_roles', $roles ),
	'with Pro the roles value passes through unchanged'
);
modula_roles_test_run( 'modula_settings_api_update_modula_roles', $roles );
modula_roles_test_assert(
	array( $roles ) === \Modula_Pro\Extensions\Roles\Roles::$sanitized,
	'with Pro capabilities are applied from the saved value, as before'
);

if ( $failures > 0 ) {
	echo "{$failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
