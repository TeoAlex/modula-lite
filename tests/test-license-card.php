<?php
/**
 * CLI tests: the license as the license card gets it, and the card's key
 * actions (ADR 0049).
 *
 * Seam: Modula_License_Card, behind POST /modula-best-grid-gallery/v1/license.
 * Compatible Pro's Licensing is a fake that records its calls; no license
 * server is reached.
 *
 * php tests/test-license-card.php
 *
 * @package Modula
 */

namespace Modula_Pro\Extensions {

	/**
	 * Fake of Compatible Pro's Licensing: answers from the test's stored
	 * state and records the calls Lite makes.
	 */
	class Licensing {

		/** @var array{state:string,plan:string,renewal_grace_ends:int|null} */
		public $state = array(
			'state'              => 'none',
			'plan'               => '',
			'renewal_grace_ends' => null,
		);

		/** @var object|false Stored license server answer. */
		public $data = false;

		/** @var mixed What the next activate / deactivate / check returns. */
		public $answer = false;

		/** @var array<int,array> Calls as [ method, argument ]. */
		public $calls = array();

		/** @var array|null Stored state after a successful activate. */
		public $state_after = null;

		/** @var self|null What get_instance() returns. */
		public static $instance = null;

		/**
		 * @return self|null
		 */
		public static function get_instance() {
			return self::$instance;
		}

		/**
		 * @return array
		 */
		public function get_license_state() {
			return $this->state;
		}

		/**
		 * @return object|false
		 */
		public function get_license_data() {
			return $this->data;
		}

		/**
		 * @param string $license_key Key.
		 * @return mixed
		 */
		public function activate_license( $license_key ) {
			$this->calls[] = array( 'activate', $license_key );
			$this->settle();
			return $this->answer;
		}

		/**
		 * @param string $license_key Key.
		 * @return mixed
		 */
		public function deactivate_license( $license_key ) {
			$this->calls[] = array( 'deactivate', $license_key );
			$this->settle();
			return $this->answer;
		}

		/**
		 * @return mixed
		 */
		public function check_license() {
			$this->calls[] = array( 'check', null );
			return $this->answer;
		}

		/**
		 * Applies the stored state the action leaves behind.
		 *
		 * @return void
		 */
		private function settle() {
			if ( null !== $this->state_after ) {
				$this->state = $this->state_after;
			}
		}
	}
}

namespace {

	$modula_license_card_failures = 0;

	/**
	 * @param bool   $ok  Assertion.
	 * @param string $msg Label.
	 * @return void
	 */
	function modula_license_card_assert( $ok, $msg ) {
		global $modula_license_card_failures;
		if ( $ok ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_license_card_failures;
		echo "FAIL - {$msg}\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}
	define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

	$GLOBALS['modula_license_card_compatible'] = true;
	$GLOBALS['modula_license_card_options']    = array();

	/**
	 * @return bool
	 */
	function modula_is_compatible_pro() {
		return $GLOBALS['modula_license_card_compatible'];
	}

	/**
	 * @param string $option   Option name.
	 * @param mixed  $fallback Default.
	 * @return mixed
	 */
	function get_option( $option, $fallback = false ) {
		return $GLOBALS['modula_license_card_options'][ $option ] ?? $fallback;
	}

	/**
	 * @param string $text Text.
	 * @return string
	 */
	function __( $text ) {
		return $text;
	}

	/**
	 * @param mixed $thing Value.
	 * @return bool
	 */
	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}

	/**
	 * Minimal WP_Error: code, message and data.
	 */
	class WP_Error {
		/** @var string */
		public $code;

		/** @var string */
		public $message;

		/** @var mixed */
		public $data;

		/**
		 * @param string $code    Error code.
		 * @param string $message Message.
		 * @param mixed  $data    Data.
		 */
		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code    = $code;
			$this->message = $message;
			$this->data    = $data;
		}
	}

	/**
	 * Compatible Pro released before get_license_state(): Licensing without it.
	 */
	class Modula_License_Card_Test_Legacy_Licensing {

		/** @var bool|null What is_license_valid() answers. */
		public $valid = null;

		/** @var object|false */
		public $data = false;

		/**
		 * @return bool|null
		 */
		public function is_license_valid() {
			return $this->valid;
		}

		/**
		 * @return object|false
		 */
		public function get_license_data() {
			return $this->data;
		}

		/**
		 * @return false
		 */
		public function check_license() {
			return false;
		}
	}

	require MODULA_PATH . 'includes/admin/rest-api/class-modula-license-card.php';

	const MODULA_LICENSE_CARD_TEST_KEY = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b47F3A';

	/**
	 * A stored license server answer, as Pro keeps it.
	 *
	 * @param array $fields Fields over an active Agency license.
	 * @return object
	 */
	function modula_license_card_test_answer( $fields = array() ) {
		return (object) array_merge(
			array(
				'status'           => 'active',
				'license_key'      => MODULA_LICENSE_CARD_TEST_KEY,
				'product_name'     => 'Agency license',
				'product_slug'     => 'business',
				'expiration'       => 1893456000,
				'is_lifetime'      => false,
				'activation_limit' => 99,
				'activation_count' => 1,
				'activations'      => array( array( 'site_url' => 'https://example.test' ) ),
			),
			$fields
		);
	}

	/**
	 * Pro's licensing with an active license stored.
	 *
	 * @param array $fields Stored answer fields.
	 * @return \Modula_Pro\Extensions\Licensing
	 */
	function modula_license_card_test_active( $fields = array() ) {
		$licensing        = new \Modula_Pro\Extensions\Licensing();
		$licensing->data  = modula_license_card_test_answer( $fields );
		$licensing->state = array(
			'state'              => 'active',
			'plan'               => 'business',
			'renewal_grace_ends' => null,
		);
		$GLOBALS['modula_license_card_options']['modula_pro_license_key'] = MODULA_LICENSE_CARD_TEST_KEY;
		return $licensing;
	}

	/**
	 * Pro's licensing with no license.
	 *
	 * @return \Modula_Pro\Extensions\Licensing
	 */
	function modula_license_card_test_none() {
		$GLOBALS['modula_license_card_options'] = array();
		return new \Modula_Pro\Extensions\Licensing();
	}

	/**
	 * Whether a value, encoded as the route sends it, contains the full key.
	 *
	 * @param mixed $value Route result.
	 * @return bool
	 */
	function modula_license_card_test_leaks_key( $value ) {
		return false !== strpos( json_encode( $value ), MODULA_LICENSE_CARD_TEST_KEY );
	}

	/**
	 * @param mixed  $result Route result.
	 * @param string $code   Expected error code.
	 * @param int    $status Expected HTTP status.
	 * @return bool
	 */
	function modula_license_card_test_is_error( $result, $code, $status ) {
		return $result instanceof WP_Error
			&& $code === $result->code
			&& is_array( $result->data )
			&& $status === $result->data['status']
			&& is_string( $result->message )
			&& '' !== $result->message;
	}

	// --- Availability -------------------------------------------------------

	$GLOBALS['modula_license_card_compatible'] = false;
	modula_license_card_assert( false === Modula_License_Card::is_available(), 'without Compatible Pro: no license card' );
	$unavailable = Modula_License_Card::handle( 'check', '' );
	modula_license_card_assert( modula_license_card_test_is_error( $unavailable, 'modula_license_unavailable', 400 ), 'without Compatible Pro: the route answers unavailable' );
	modula_license_card_assert( 'none' === Modula_License_Card::current_state(), 'without Compatible Pro: no license state' );
	$GLOBALS['modula_license_card_compatible'] = true;
	modula_license_card_assert( true === Modula_License_Card::is_available(), 'with Compatible Pro: the license card is available' );

	// --- Current state (the extensions route's upgrade offers) --------------

	\Modula_Pro\Extensions\Licensing::$instance = new \Modula_Pro\Extensions\Licensing();
	foreach ( array( 'active', 'renewal_grace', 'expired', 'none' ) as $state_name ) {
		\Modula_Pro\Extensions\Licensing::$instance->state = array(
			'state'              => $state_name,
			'plan'               => '',
			'renewal_grace_ends' => null,
		);
		modula_license_card_assert( $state_name === Modula_License_Card::current_state(), "current state: Pro's {$state_name} state" );
	}
	\Modula_Pro\Extensions\Licensing::$instance->state = array( 'state' => 'lapsed' );
	modula_license_card_assert( 'none' === Modula_License_Card::current_state(), 'current state: a state the card does not know reads as none' );
	\Modula_Pro\Extensions\Licensing::$instance = null;

	// --- Projection ---------------------------------------------------------

	$licensing         = modula_license_card_test_active();
	$licensing->answer = modula_license_card_test_answer();
	$license           = ( new Modula_License_Card( $licensing ) )->run( 'check', '' );
	modula_license_card_assert(
		array(
			'state'              => 'active',
			'product'            => 'Agency license',
			'lifetime'           => false,
			'expires'            => 1893456000,
			'renewal_grace_ends' => null,
			'key_last_four'      => '7F3A',
			'sites'              => array(
				'used'  => 1,
				'limit' => 99,
			),
		) === $license,
		'active: plan name, renewal date, last four of the key and site counts'
	);
	modula_license_card_assert( ! modula_license_card_test_leaks_key( $license ), 'active: the full key never leaves the server' );
	modula_license_card_assert( array( array( 'check', null ) ) === $licensing->calls, 'check: asks Pro to check the saved key' );

	/**
	 * The license a check projects from an active stored answer.
	 *
	 * @param array $fields Stored answer fields.
	 * @return array|WP_Error
	 */
	function modula_license_card_test_check( $fields ) {
		return ( new Modula_License_Card( modula_license_card_test_active( $fields ) ) )->run( 'check', '' );
	}

	$license = modula_license_card_test_check(
		array(
			'expiration'  => 'lifetime',
			'is_lifetime' => true,
		)
	);
	modula_license_card_assert( true === $license['lifetime'] && null === $license['expires'], 'lifetime: no renewal date' );

	$license = modula_license_card_test_check(
		array(
			'expiration'  => 0,
			'is_lifetime' => '1',
		)
	);
	modula_license_card_assert( true === $license['lifetime'] && null === $license['expires'], 'lifetime from the server flag, with no date' );

	$license = modula_license_card_test_check( array( 'is_lifetime' => 'false' ) );
	modula_license_card_assert( false === $license['lifetime'] && 1893456000 === $license['expires'], 'a lifetime flag other than true or 1 is not lifetime' );

	$license = modula_license_card_test_check( array( 'expiration' => '1893456000' ) );
	modula_license_card_assert( 1893456000 === $license['expires'], 'a numeric string date is read as a timestamp' );

	$license = modula_license_card_test_check( array( 'expiration' => 'soon' ) );
	modula_license_card_assert( false === $license['lifetime'] && null === $license['expires'], 'an unreadable date is no date' );

	foreach ( array( 0, null, '0' ) as $limit ) {
		$license = modula_license_card_test_check(
			array(
				'activation_limit' => $limit,
				'activation_count' => '3',
			)
		);
		modula_license_card_assert(
			array(
				'used'  => 3,
				'limit' => null,
			) === $license['sites'],
			'site limit ' . json_encode( $limit ) . ': unlimited sites'
		);
	}

	$license = modula_license_card_test_check(
		array(
			'activation_count' => -2,
			'product_name'     => array( 'x' ),
		)
	);
	modula_license_card_assert( 0 === $license['sites']['used'] && '' === $license['product'], 'malformed counts and names are dropped' );

	$license = modula_license_card_test_check( array( 'license_key' => 'abc' ) );
	modula_license_card_assert( '' === $license['key_last_four'], 'a key of four characters or fewer is not shown at all' );

	/**
	 * The license a check projects from an expired stored answer.
	 *
	 * @param string          $state      Pro's state: renewal_grace or expired.
	 * @param int|string|null $grace_ends Pro's renewal grace end, as Pro sends it.
	 * @return array|WP_Error
	 */
	function modula_license_card_test_expired( $state, $grace_ends ) {
		$licensing        = modula_license_card_test_active( array( 'status' => 'expired' ) );
		$licensing->state = array(
			'state'              => $state,
			'plan'               => 'renewal_grace' === $state ? 'business' : '',
			'renewal_grace_ends' => $grace_ends,
		);
		return ( new Modula_License_Card( $licensing ) )->run( 'check', '' );
	}

	/**
	 * The projection of the expired Agency license in a state.
	 *
	 * @param string   $state      renewal_grace or expired.
	 * @param int|null $grace_ends Renewal grace end the route should send.
	 * @return array
	 */
	function modula_license_card_test_expired_projection( $state, $grace_ends ) {
		return array(
			'state'              => $state,
			'product'            => 'Agency license',
			'lifetime'           => false,
			'expires'            => 1893456000,
			'renewal_grace_ends' => $grace_ends,
			'key_last_four'      => '7F3A',
			'sites'              => array(
				'used'  => 1,
				'limit' => 99,
			),
		);
	}

	$license = modula_license_card_test_expired( 'renewal_grace', 1894665600 );
	modula_license_card_assert(
		modula_license_card_test_expired_projection( 'renewal_grace', 1894665600 ) === $license,
		'renewal grace: the expired license with its expiry date, key, sites and renewal grace end'
	);
	modula_license_card_assert( ! modula_license_card_test_leaks_key( $license ), 'renewal grace: the full key never leaves the server' );

	$license = modula_license_card_test_expired( 'renewal_grace', null );
	modula_license_card_assert( 'renewal_grace' === $license['state'] && null === $license['renewal_grace_ends'], 'renewal grace without an end date: no end date' );

	$license = modula_license_card_test_expired( 'renewal_grace', '1894665600' );
	modula_license_card_assert( null === $license['renewal_grace_ends'], 'renewal grace: an end date that is not a timestamp is dropped' );

	$license = modula_license_card_test_expired( 'expired', null );
	modula_license_card_assert(
		modula_license_card_test_expired_projection( 'expired', null ) === $license,
		'expired past renewal grace: the license with its expiry date, key and sites, no renewal grace end'
	);
	modula_license_card_assert( ! modula_license_card_test_leaks_key( $license ), 'expired: the full key never leaves the server' );

	$license = modula_license_card_test_expired( 'expired', 1894665600 );
	modula_license_card_assert( null === $license['renewal_grace_ends'], 'expired: a renewal grace end from Pro is not passed on' );

	$licensing       = modula_license_card_test_none();
	$licensing->data = modula_license_card_test_answer();
	$license         = ( new Modula_License_Card( $licensing ) )->run( 'check', '' );
	modula_license_card_assert(
		array(
			'state'              => 'none',
			'product'            => '',
			'lifetime'           => false,
			'expires'            => null,
			'renewal_grace_ends' => null,
			'key_last_four'      => '',
			'sites'              => array(
				'used'  => 0,
				'limit' => null,
			),
		) === $license,
		'no license: no details, even when a stored answer names a product'
	);

	$licensing        = modula_license_card_test_active();
	$licensing->state = array(
		'state'              => 'mystery',
		'plan'               => '',
		'renewal_grace_ends' => null,
	);
	$license          = ( new Modula_License_Card( $licensing ) )->run( 'check', '' );
	modula_license_card_assert( 'none' === $license['state'] && '' === $license['product'], 'an unknown state reads as no license' );

	$licensing         = modula_license_card_test_active();
	$licensing->answer = false;
	$license           = ( new Modula_License_Card( $licensing ) )->run( 'check', '' );
	modula_license_card_assert( 'active' === $license['state'], 'a failed check still shows the stored license' );

	// Compatible Pro released before get_license_state().
	$legacy        = new Modula_License_Card_Test_Legacy_Licensing();
	$legacy->valid = true;
	$legacy->data  = modula_license_card_test_answer();
	$license       = ( new Modula_License_Card( $legacy ) )->run( 'check', '' );
	modula_license_card_assert( 'active' === $license['state'] && '7F3A' === $license['key_last_four'], 'older Compatible Pro: a valid license is active' );
	$legacy->valid = false;
	$license       = ( new Modula_License_Card( $legacy ) )->run( 'check', '' );
	modula_license_card_assert( 'none' === $license['state'], 'older Compatible Pro: anything else shows the key form' );

	// --- Activate -----------------------------------------------------------

	$licensing              = modula_license_card_test_none();
	$licensing->answer      = modula_license_card_test_answer();
	$licensing->data        = modula_license_card_test_answer();
	$licensing->state_after = array(
		'state'              => 'active',
		'plan'               => 'business',
		'renewal_grace_ends' => null,
	);
	$license                = ( new Modula_License_Card( $licensing ) )->run( 'activate', '  ' . MODULA_LICENSE_CARD_TEST_KEY . "\n" );
	modula_license_card_assert( array( array( 'activate', MODULA_LICENSE_CARD_TEST_KEY ) ) === $licensing->calls, 'activate: sends the trimmed key to Pro' );
	modula_license_card_assert( is_array( $license ) && 'active' === $license['state'] && '7F3A' === $license['key_last_four'], 'activate: answers with the active license' );
	modula_license_card_assert( ! modula_license_card_test_leaks_key( $license ), 'activate: the full key never leaves the server' );

	// An expired key is saved and enters renewal grace (or is expired past it): a successful activation.
	$expired_states = array(
		'renewal_grace' => 1894665600,
		'expired'       => null,
	);
	foreach ( $expired_states as $state => $grace_ends ) {
		$licensing              = modula_license_card_test_none();
		$licensing->answer      = modula_license_card_test_answer( array( 'status' => 'expired' ) );
		$licensing->data        = $licensing->answer;
		$licensing->state_after = array(
			'state'              => $state,
			'plan'               => 'renewal_grace' === $state ? 'business' : '',
			'renewal_grace_ends' => $grace_ends,
		);
		$license                = ( new Modula_License_Card( $licensing ) )->run( 'activate', MODULA_LICENSE_CARD_TEST_KEY );
		modula_license_card_assert(
			is_array( $license ) && $state === $license['state'] && $grace_ends === $license['renewal_grace_ends'] && '7F3A' === $license['key_last_four'],
			"activate an expired key ({$state}): answers with the expired license"
		);
	}

	// The server accepted the key but Pro stored no license: the site has none.
	$licensing         = modula_license_card_test_none();
	$licensing->answer = modula_license_card_test_answer();
	$result            = ( new Modula_License_Card( $licensing ) )->run( 'activate', MODULA_LICENSE_CARD_TEST_KEY );
	modula_license_card_assert( modula_license_card_test_is_error( $result, 'modula_license_not_activated', 400 ), 'activate accepted but no license stored: not activated' );

	foreach ( array( '', '   ', null, array( 'x' ) ) as $empty ) {
		$licensing = modula_license_card_test_none();
		$result    = ( new Modula_License_Card( $licensing ) )->run( 'activate', $empty );
		modula_license_card_assert(
			modula_license_card_test_is_error( $result, 'modula_license_key_missing', 400 ) && array() === $licensing->calls,
			'activate without a key (' . json_encode( $empty ) . '): error, Pro not called'
		);
	}

	$rejections = array(
		'request failed'     => false,
		'license not active' => modula_license_card_test_answer( array( 'status' => 'disabled' ) ),
		'malformed answer'   => array( 'status' => 'active' ),
		'error from Pro'     => new WP_Error( 'license_not_found', 'License not found.' ),
	);
	foreach ( $rejections as $label => $answer ) {
		$licensing         = modula_license_card_test_none();
		$licensing->answer = $answer;
		$result            = ( new Modula_License_Card( $licensing ) )->run( 'activate', 'bad-key-1234' );
		modula_license_card_assert( modula_license_card_test_is_error( $result, 'modula_license_not_activated', 400 ), "activate, {$label}: the key is not activated" );
		modula_license_card_assert( ! modula_license_card_test_leaks_key( $result ), "activate, {$label}: the error carries no key" );
	}

	// --- Deactivate ---------------------------------------------------------

	$licensing              = modula_license_card_test_active();
	$licensing->answer      = modula_license_card_test_answer();
	$licensing->state_after = array(
		'state'              => 'none',
		'plan'               => '',
		'renewal_grace_ends' => null,
	);
	$license                = ( new Modula_License_Card( $licensing ) )->run( 'deactivate', 'key-from-the-browser' );
	modula_license_card_assert( array( array( 'deactivate', MODULA_LICENSE_CARD_TEST_KEY ) ) === $licensing->calls, 'deactivate: uses the saved key, not one from the browser' );
	modula_license_card_assert( is_array( $license ) && 'none' === $license['state'], 'deactivate: answers with no license' );

	foreach ( array( false, new WP_Error( 'license_action_failed', 'Nope.' ) ) as $answer ) {
		$licensing         = modula_license_card_test_active();
		$licensing->answer = $answer;
		$result            = ( new Modula_License_Card( $licensing ) )->run( 'deactivate', '' );
		modula_license_card_assert( modula_license_card_test_is_error( $result, 'modula_license_not_deactivated', 502 ), 'deactivate fails: error' );
	}

	// Pro got an answer but kept the key (it deletes it only for a license status).
	$licensing         = modula_license_card_test_active();
	$licensing->answer = (object) array( 'success' => false );
	$result            = ( new Modula_License_Card( $licensing ) )->run( 'deactivate', '' );
	modula_license_card_assert( modula_license_card_test_is_error( $result, 'modula_license_not_deactivated', 502 ), 'deactivate answered but the license stays: error, not success' );

	$licensing = modula_license_card_test_none();
	$license   = ( new Modula_License_Card( $licensing ) )->run( 'deactivate', '' );
	modula_license_card_assert( array() === $licensing->calls && 'none' === $license['state'], 'deactivate with no saved key: nothing to do, no license' );

	// --- Unknown action -----------------------------------------------------

	$licensing = modula_license_card_test_active();
	$result    = ( new Modula_License_Card( $licensing ) )->run( 'delete', '' );
	modula_license_card_assert( modula_license_card_test_is_error( $result, 'modula_license_unknown_action', 400 ) && array() === $licensing->calls, 'an unknown action is refused before Pro is called' );

	if ( $modula_license_card_failures > 0 ) {
		echo "\n{$modula_license_card_failures} failure(s)\n";
		exit( 1 );
	}

	echo "\nAll license card checks passed.\n";
}
