<?php
/**
 * CLI seam tests: Modula Debug Log REST adapter (ticket 02).
 *
 * php scripts/test-modula-debug-log-rest.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_debug_log_rest_assert( $ok, $msg ) {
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

if ( ! defined( 'DAY_IN_SECONDS' ) ) {
	define( 'DAY_IN_SECONDS', 86400 );
}

$GLOBALS['modula_test_options']          = array();
$GLOBALS['modula_debug_log_now']         = 1_700_000_000;
$GLOBALS['modula_test_upload_basedir']   = MODULA_PATH . 'scripts/.tmp-modula-debug-log-rest-' . getmypid();
$GLOBALS['modula_test_upload_error']     = false;
$GLOBALS['modula_test_can_manage']       = true;

/**
 * @return void
 */
function modula_debug_log_rest_reset() {
	$GLOBALS['modula_test_options']        = array();
	$GLOBALS['modula_debug_log_now']       = 1_700_000_000;
	$GLOBALS['modula_test_upload_error']   = false;
	$GLOBALS['modula_test_can_manage']     = true;

	$basedir = $GLOBALS['modula_test_upload_basedir'];
	if ( is_dir( $basedir ) ) {
		modula_debug_log_rest_rrmdir( $basedir );
	}
	mkdir( $basedir, 0777, true );

	if ( class_exists( 'Modula_Debug_Log', false ) ) {
		Modula_Debug_Log::reset_instance_for_tests();
	}
}

/**
 * @param string $dir Directory.
 * @return void
 */
function modula_debug_log_rest_rrmdir( $dir ) {
	if ( ! is_dir( $dir ) ) {
		return;
	}
	foreach ( scandir( $dir ) as $item ) {
		if ( '.' === $item || '..' === $item ) {
			continue;
		}
		$path = $dir . '/' . $item;
		if ( is_dir( $path ) ) {
			modula_debug_log_rest_rrmdir( $path );
		} else {
			unlink( $path );
		}
	}
	rmdir( $dir );
}

if ( ! class_exists( 'WP_Error', false ) ) {
	/**
	 * Minimal WP_Error.
	 */
	class WP_Error {
		/** @var string */
		private $code;
		/** @var string */
		private $message;
		/** @var mixed */
		private $data;

		/**
		 * @param string $code    Code.
		 * @param string $message Message.
		 * @param mixed  $data    Data.
		 */
		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code    = (string) $code;
			$this->message = (string) $message;
			$this->data    = $data;
		}

		/** @return string */
		public function get_error_code() {
			return $this->code;
		}

		/** @return string */
		public function get_error_message() {
			return $this->message;
		}

		/** @return mixed */
		public function get_error_data() {
			return $this->data;
		}
	}
}

if ( ! class_exists( 'WP_REST_Response', false ) ) {
	/**
	 * Minimal REST response.
	 */
	class WP_REST_Response {
		/** @var mixed */
		public $data;
		/** @var int */
		public $status;
		/** @var array */
		public $headers = array();

		/**
		 * @param mixed $data   Data.
		 * @param int   $status Status.
		 */
		public function __construct( $data = null, $status = 200 ) {
			$this->data   = $data;
			$this->status = (int) $status;
		}

		/**
		 * @param string $key   Header.
		 * @param string $value Value.
		 * @return void
		 */
		public function header( $key, $value ) {
			$this->headers[ $key ] = $value;
		}

		/** @return mixed */
		public function get_data() {
			return $this->data;
		}

		/** @return int */
		public function get_status() {
			return $this->status;
		}
	}
}

if ( ! function_exists( 'is_wp_error' ) ) {
	/**
	 * @param mixed $thing Value.
	 * @return bool
	 */
	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}
}

if ( ! function_exists( 'current_user_can' ) ) {
	/**
	 * @param string $cap Cap.
	 * @return bool
	 */
	function current_user_can( $cap ) {
		unset( $cap );
		return ! empty( $GLOBALS['modula_test_can_manage'] );
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $key     Key.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $key, $default = false ) {
		return array_key_exists( $key, $GLOBALS['modula_test_options'] )
			? $GLOBALS['modula_test_options'][ $key ]
			: $default;
	}
}

if ( ! function_exists( 'update_option' ) ) {
	/**
	 * @param string $key      Key.
	 * @param mixed  $value    Value.
	 * @param mixed  $autoload Autoload.
	 * @return bool
	 */
	function update_option( $key, $value, $autoload = null ) {
		unset( $autoload );
		$GLOBALS['modula_test_options'][ $key ] = $value;
		return true;
	}
}

if ( ! function_exists( 'wp_upload_dir' ) ) {
	/**
	 * @return array
	 */
	function wp_upload_dir() {
		return array(
			'basedir' => $GLOBALS['modula_test_upload_basedir'],
			'baseurl' => 'https://example.test/wp-content/uploads',
			'error'   => $GLOBALS['modula_test_upload_error'],
		);
	}
}

if ( ! function_exists( 'wp_mkdir_p' ) ) {
	/**
	 * @param string $target Target.
	 * @return bool
	 */
	function wp_mkdir_p( $target ) {
		return is_dir( $target ) || mkdir( $target, 0777, true );
	}
}

if ( ! function_exists( 'trailingslashit' ) ) {
	/**
	 * @param string $value Path.
	 * @return string
	 */
	function trailingslashit( $value ) {
		return rtrim( $value, '/\\' ) . '/';
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		if ( 'modula_debug_log_now' === $hook && isset( $GLOBALS['modula_debug_log_now'] ) ) {
			return (int) $GLOBALS['modula_debug_log_now'];
		}
		return $value;
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_key( $value ) {
		return strtolower( preg_replace( '/[^a-z0-9_\-]/', '', (string) $value ) );
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_text_field( $value ) {
		$value = strip_tags( (string) $value );
		$value = preg_replace( '/[\r\n\t]+/', ' ', $value );
		return trim( $value );
	}
}

if ( ! function_exists( 'wp_json_encode' ) ) {
	/**
	 * @param mixed $data Data.
	 * @return string|false
	 */
	function wp_json_encode( $data ) {
		return json_encode( $data );
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function __( $text ) {
		return $text;
	}
}

require_once MODULA_PATH . 'includes/features/debug-log/class-modula-debug-log.php';
require_once MODULA_PATH . 'includes/features/debug-log/class-modula-debug-log-rest.php';

// --- Permissions ---
modula_debug_log_rest_reset();
$GLOBALS['modula_test_can_manage'] = true;
modula_debug_log_rest_assert( Modula_Debug_Log_Rest::permissions_check(), 'manage_options allowed' );
$GLOBALS['modula_test_can_manage'] = false;
modula_debug_log_rest_assert( ! Modula_Debug_Log_Rest::permissions_check(), 'non-admin denied' );

// --- Action denied without cap ---
modula_debug_log_rest_reset();
$GLOBALS['modula_test_can_manage'] = false;
$result = Modula_Debug_Log_Rest::handle_action( 'enable' );
modula_debug_log_rest_assert( is_wp_error( $result ), 'enable denied without cap' );
modula_debug_log_rest_assert( 403 === (int) $result->get_error_data()['status'], 'denied status 403' );

// --- Enable / disable / clear / download ---
modula_debug_log_rest_reset();
$result = Modula_Debug_Log_Rest::handle_action( 'enable' );
modula_debug_log_rest_assert( $result instanceof WP_REST_Response && 200 === $result->get_status(), 'enable returns 200' );
modula_debug_log_rest_assert( Modula_Debug_Log::get_instance()->is_active(), 'enable activates log' );

Modula_Debug_Log::get_instance()->write( 'error', 'settings.rest', 'from rest test', array() );

$download = Modula_Debug_Log_Rest::handle_download();
modula_debug_log_rest_assert( $download instanceof WP_REST_Response, 'download returns response' );
$data = $download->get_data();
modula_debug_log_rest_assert( is_array( $data ) && isset( $data['body'], $data['filename'] ), 'download payload shape' );
modula_debug_log_rest_assert( false !== strpos( (string) $data['body'], 'from rest test' ), 'download body has entry' );
modula_debug_log_rest_assert( isset( $download->headers['Content-Disposition'] ), 'download sets Content-Disposition' );

$clear = Modula_Debug_Log_Rest::handle_action( 'clear' );
modula_debug_log_rest_assert( $clear instanceof WP_REST_Response && 200 === $clear->get_status(), 'clear returns 200' );
modula_debug_log_rest_assert( Modula_Debug_Log::get_instance()->is_active(), 'clear keeps logging active' );
modula_debug_log_rest_assert( null === Modula_Debug_Log::get_instance()->get_download_payload(), 'clear removes file' );

$disable = Modula_Debug_Log_Rest::handle_action( 'disable' );
modula_debug_log_rest_assert( $disable instanceof WP_REST_Response && 200 === $disable->get_status(), 'disable returns 200' );
modula_debug_log_rest_assert( ! Modula_Debug_Log::get_instance()->is_active(), 'disable deactivates log' );

$bad = Modula_Debug_Log_Rest::handle_action( 'nope' );
modula_debug_log_rest_assert( is_wp_error( $bad ), 'unknown action is error' );

$GLOBALS['modula_test_can_manage'] = false;
$denied_dl = Modula_Debug_Log_Rest::handle_download();
modula_debug_log_rest_assert( is_wp_error( $denied_dl ), 'download denied without cap' );

if ( is_dir( $GLOBALS['modula_test_upload_basedir'] ) ) {
	modula_debug_log_rest_rrmdir( $GLOBALS['modula_test_upload_basedir'] );
}

if ( $failures > 0 ) {
	echo "\n{$failures} assertion(s) failed\n";
	exit( 1 );
}

echo "\nAll assertions passed\n";
exit( 0 );
