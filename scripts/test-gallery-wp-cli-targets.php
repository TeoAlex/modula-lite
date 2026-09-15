<?php
/**
 * Seam test: Gallery WP-CLI target selection + convert/restore outcome mapping.
 *
 * php scripts/test-gallery-wp-cli-targets.php
 *
 * @package Modula
 */

if ( ! class_exists( 'WP_Error', false ) ) {
	/**
	 * Minimal WP_Error stub.
	 */
	class WP_Error {
		/**
		 * @var string
		 */
		private $code;

		/**
		 * @var string
		 */
		private $message;

		/**
		 * @param string $code    Code.
		 * @param string $message Message.
		 * @param mixed  $data    Unused.
		 */
		public function __construct( $code = '', $message = '', $data = array() ) {
			unset( $data );
			$this->code    = (string) $code;
			$this->message = (string) $message;
		}

		/**
		 * @return string
		 */
		public function get_error_code() {
			return $this->code;
		}

		/**
		 * @return string
		 */
		public function get_error_message() {
			return $this->message;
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

if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}

require dirname( __DIR__ ) . '/includes/v2/cli/class-gallery-targets.php';

use Modula\V2\Cli\Gallery_Targets;

$failures = 0;

/**
 * @param string $label Label.
 * @param bool   $ok    Assertion.
 * @return void
 */
function assert_true( $label, $ok ) {
	global $failures;
	if ( $ok ) {
		echo "OK  {$label}\n";
		return;
	}
	++$failures;
	echo "FAIL {$label}\n";
}

// Selection: IDs xor --all.
assert_true(
	'IDs alone ok',
	true === Gallery_Targets::validate_selection( array( 12, 34 ), false )
);
assert_true(
	'--all alone ok',
	true === Gallery_Targets::validate_selection( array(), true )
);
$conflict = Gallery_Targets::validate_selection( array( 12 ), true );
assert_true(
	'IDs + --all conflict',
	is_wp_error( $conflict ) && 'modula_cli_selection_conflict' === $conflict->get_error_code()
);
$missing = Gallery_Targets::validate_selection( array(), false );
assert_true(
	'neither IDs nor --all',
	is_wp_error( $missing ) && 'modula_cli_selection_missing' === $missing->get_error_code()
);

// --all confirmation.
assert_true(
	'dry-run --all without --yes ok',
	true === Gallery_Targets::validate_all_confirmation( true, true, false )
);
assert_true(
	'--all --yes ok',
	true === Gallery_Targets::validate_all_confirmation( true, false, true )
);
$needs_yes = Gallery_Targets::validate_all_confirmation( true, false, false );
assert_true(
	'--all write needs --yes',
	is_wp_error( $needs_yes ) && 'modula_cli_all_needs_yes' === $needs_yes->get_error_code()
);

// Convert mapping: already beta is idempotent success.
$converted = Gallery_Targets::map_convert_result( 42 );
assert_true( 'convert success', 'converted' === $converted['outcome'] );

$already = Gallery_Targets::map_convert_result(
	new WP_Error( 'modula_convert_beta_already_beta', 'already' )
);
assert_true( 'convert already_beta', 'already_beta' === $already['outcome'] );

$convert_err = Gallery_Targets::map_convert_result(
	new WP_Error( 'modula_convert_beta_forbidden', 'nope' )
);
assert_true( 'convert error', 'error' === $convert_err['outcome'] );

// Restore mapping: no backup skip only when bulk.
$restored = Gallery_Targets::map_restore_result( 42, true );
assert_true( 'restore success', 'restored' === $restored['outcome'] );

$skip = Gallery_Targets::map_restore_result(
	new WP_Error( 'modula_restore_classic_no_backup', 'no backup' ),
	true
);
assert_true( 'restore no backup bulk skip', 'skipped' === $skip['outcome'] );

$no_backup_id = Gallery_Targets::map_restore_result(
	new WP_Error( 'modula_restore_classic_no_backup', 'no backup' ),
	false
);
assert_true( 'restore no backup explicit error', 'error' === $no_backup_id['outcome'] );

assert_true( 'write status default publish', 'publish' === Gallery_Targets::default_write_status() );
assert_true( 'list status default any', 'any' === Gallery_Targets::default_list_status() );

if ( $failures > 0 ) {
	fwrite( STDERR, "\n{$failures} failure(s)\n" );
	exit( 1 );
}

echo "\nAll Gallery WP-CLI target seam tests passed.\n";
exit( 0 );
