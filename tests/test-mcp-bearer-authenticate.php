<?php
/**
 * CLI tests: on the MCP route Modula decides only about its own Bearer tokens, and leaves every
 * other token undecided so the plugin that issued it can authenticate the request.
 *
 * Seam: Bearer_Auth::authenticate(), as rest_authentication_errors calls it, with the real
 * Oauth_Grants and Connection_Switch on in-memory options. The rest are stubs.
 *
 * php tests/test-mcp-bearer-authenticate.php
 *
 * @package Modula
 */

$modula_bearer_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_bearer_test_assert( $ok, $msg ) {
	global $modula_bearer_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_bearer_failures;
	echo "FAIL - {$msg}\n";
}

define( 'ABSPATH', true );
define( 'MINUTE_IN_SECONDS', 60 );
define( 'HOUR_IN_SECONDS', 3600 );
define( 'DAY_IN_SECONDS', 86400 );

$modula_bearer_options    = array();
$modula_bearer_user       = 0;
$modula_bearer_approvers  = array( 7 );
$modula_bearer_restricted = false;

/** The parts of WP_Error the code under test reads. */
class WP_Error {
	/** @var string */
	private $code;

	/** @var string */
	private $message;

	/** @var mixed */
	private $data;

	/**
	 * @param string $code    Error code.
	 * @param string $message Message.
	 * @param mixed  $data    Error data.
	 */
	public function __construct( $code = '', $message = '', $data = '' ) {
		$this->code    = $code;
		$this->message = $message;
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

/**
 * @param mixed $thing Value.
 * @return bool
 */
function is_wp_error( $thing ) {
	return $thing instanceof WP_Error;
}

/**
 * @param string $text Text.
 * @return string
 */
function __( $text ) {
	return $text;
}

/**
 * @param string $value Value.
 * @return string
 */
function sanitize_text_field( $value ) {
	return trim( $value );
}

/**
 * @param string $value Value.
 * @return string
 */
function wp_unslash( $value ) {
	return $value;
}

/**
 * @param string $name    Option.
 * @param mixed  $fallback Default.
 * @return mixed
 */
function get_option( $name, $fallback = false ) {
	global $modula_bearer_options;
	return $modula_bearer_options[ $name ] ?? $fallback;
}

/**
 * @param string $name  Option.
 * @param mixed  $value Value.
 * @return bool
 */
function update_option( $name, $value ) {
	global $modula_bearer_options;
	$modula_bearer_options[ $name ] = $value;
	return true;
}

/**
 * @param string $name  Option.
 * @param mixed  $value Value.
 * @return bool
 */
function add_option( $name, $value ) {
	global $modula_bearer_options;
	if ( isset( $modula_bearer_options[ $name ] ) ) {
		return false;
	}
	$modula_bearer_options[ $name ] = $value;
	return true;
}

/**
 * @param string $name Option.
 * @return bool
 */
function delete_option( $name ) {
	global $modula_bearer_options;
	$existed = isset( $modula_bearer_options[ $name ] );
	unset( $modula_bearer_options[ $name ] );
	return $existed;
}

/**
 * @param string $name  Transient.
 * @param mixed  $value Value.
 * @return bool
 */
function set_transient( $name, $value ) {
	return update_option( "_transient_{$name}", $value );
}

/**
 * @param string $name Transient.
 * @return mixed
 */
function get_transient( $name ) {
	return get_option( "_transient_{$name}" );
}

/**
 * @param string $name Transient.
 * @return bool
 */
function delete_transient( $name ) {
	return delete_option( "_transient_{$name}" );
}

/**
 * @param int    $user       User.
 * @param string $capability Capability; only manage_options is asked for.
 * @return bool
 */
function user_can( $user, $capability ) {
	global $modula_bearer_approvers;
	return 'manage_options' === $capability && in_array( $user, $modula_bearer_approvers, true );
}

/**
 * @param int $user User.
 * @return void
 */
function wp_set_current_user( $user ) {
	global $modula_bearer_user;
	$modula_bearer_user = $user;
}

/** The option listing Oauth_Grants reads through $wpdb. */
class Modula_Bearer_Test_Wpdb {
	/** @var string */
	public $options = 'wp_options';

	/**
	 * @param string $text Text.
	 * @return string
	 */
	public function esc_like( $text ) {
		return $text;
	}

	/**
	 * @param string $query Query.
	 * @param string $like  LIKE value.
	 * @return string The LIKE value, which get_col() matches on.
	 */
	public function prepare( $query, $like ) {
		return $like;
	}

	/**
	 * @param string $like Prefix followed by %.
	 * @return string[]
	 */
	public function get_col( $like ) {
		global $modula_bearer_options;
		$prefix = rtrim( $like, '%' );
		return array_values(
			array_filter(
				array_keys( $modula_bearer_options ),
				static function ( $name ) use ( $prefix ) {
					return 0 === strpos( $name, $prefix );
				}
			)
		);
	}
}

$wpdb = new Modula_Bearer_Test_Wpdb();

// phpcs:ignore Squiz.PHP.Eval.Discouraged -- Stubs must live in the namespace of the code under test.
eval(
	'namespace Modula\V2\Abilities;
	final class Agent {
		public static function user_id(): int {
			return 42;
		}
	}
	final class Agent_Access {
		public static function restrict_to_reads(): void {
			$GLOBALS["modula_bearer_restricted"] = true;
		}
	}'
);

// phpcs:ignore Squiz.PHP.Eval.Discouraged -- Stubs must live in the namespace of the code under test.
eval(
	'namespace Modula\V2\Mcp;
	final class Adapter {
		public static $route = "/mcp/mcp-adapter-default-server";
		public static function requested_route(): string {
			return self::$route;
		}
		public static function is_default_server_route( string $route ): bool {
			return "/mcp/mcp-adapter-default-server" === $route;
		}
	}
	final class Oauth {
		public static $unmet = null;
		public static function unmet() {
			return self::$unmet;
		}
	}
	final class Oauth_Clients {
		public static function mark_connected( string $client_id ): bool {
			return true;
		}
	}
	final class Activity {
		public const CONNECT    = "connect";
		public const DISCONNECT = "disconnect";
		public static function attribute_to( array $connection ): void {}
		public static function record( string $event, array $connection ): void {}
	}
	final class Connections {
		public const ACCESS_READ_WRITE = "read-write";
		public const ACCESS_READ_ONLY  = "read-only";
		public const ACCESS_LEVELS     = array( self::ACCESS_READ_WRITE, self::ACCESS_READ_ONLY );
		public static function describe_grant( string $client_id ): array {
			return array( "label" => $client_id );
		}
	}'
);

require dirname( __DIR__ ) . '/includes/v2/mcp/class-connection-switch.php';
require dirname( __DIR__ ) . '/includes/v2/mcp/class-oauth-grants.php';
require dirname( __DIR__ ) . '/includes/v2/mcp/class-bearer-auth.php';

use Modula\V2\Mcp\Adapter;
use Modula\V2\Mcp\Bearer_Auth;
use Modula\V2\Mcp\Connection_Switch;
use Modula\V2\Mcp\Oauth;
use Modula\V2\Mcp\Oauth_Grants;

const MODULA_BEARER_TEST_CLIENT   = 'client-1';
const MODULA_BEARER_TEST_REDIRECT = 'https://client.example/callback';
const MODULA_BEARER_TEST_VERIFIER = 'verifier-verifier-verifier-verifier-verifier-1';

/**
 * Connects a client through the real code flow.
 *
 * @param string $access Connections::ACCESS_* value.
 * @return array{access_token:string,refresh_token:string}
 */
function modula_bearer_test_connect( $access = 'read-write' ) {
	$challenge = rtrim( strtr( base64_encode( hash( 'sha256', MODULA_BEARER_TEST_VERIFIER, true ) ), '+/', '-_' ), '=' ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- PKCE requires base64url.
	$code      = Oauth_Grants::issue_code(
		array(
			'client_id'      => MODULA_BEARER_TEST_CLIENT,
			'redirect_uri'   => MODULA_BEARER_TEST_REDIRECT,
			'code_challenge' => $challenge,
		),
		7,
		$access
	);
	return Oauth_Grants::exchange_code( MODULA_BEARER_TEST_CLIENT, $code, MODULA_BEARER_TEST_REDIRECT, MODULA_BEARER_TEST_VERIFIER );
}

/**
 * @param string $token Access or refresh token.
 * @return string The grant's option name.
 */
function modula_bearer_test_grant_option( $token ) {
	return Oauth_Grants::GRANT_PREFIX . strtok( $token, '.' );
}

/**
 * Runs authenticate() for one request.
 *
 * @param string|null $token Bearer token, null for none.
 * @param bool        $on    Whether Allow AI clients to connect is on.
 * @param mixed       $so_far Authentication decided by earlier filters.
 * @return mixed
 */
function modula_bearer_test_authenticate( $token, $on = true, $so_far = null ) {
	global $modula_bearer_user, $modula_bearer_restricted;
	$modula_bearer_user       = 0;
	$modula_bearer_restricted = false;
	unset( $_SERVER['HTTP_AUTHORIZATION'] );
	if ( null !== $token ) {
		$_SERVER['HTTP_AUTHORIZATION'] = "Bearer {$token}";
	}
	update_option( Connection_Switch::OPTION, $on ? '1' : '0' );
	return Bearer_Auth::authenticate( $so_far );
}

/**
 * @param mixed $outcome authenticate()'s result.
 * @return bool Whether it is the 401 that challenge() answers with Modula's challenge.
 */
function modula_bearer_test_is_refused( $outcome ) {
	return is_wp_error( $outcome )
		&& 'modula_mcp_invalid_token' === $outcome->get_error_code()
		&& array( 'status' => 401 ) === $outcome->get_error_data();
}

/**
 * @param mixed $outcome authenticate()'s result.
 * @return bool Whether it is the switch's 403 with the reason.
 */
function modula_bearer_test_is_switched_off( $outcome ) {
	return is_wp_error( $outcome )
		&& Connection_Switch::OFF === $outcome->get_error_code()
		&& array( 'status' => 403 ) === $outcome->get_error_data()
		&& '' !== $outcome->get_error_message();
}

// A token Modula never issued stays undecided, with the switch on and off.
$modula_hex_16 = str_repeat( 'ab', 8 );
$modula_hex_64 = str_repeat( 'cd', 32 );
$modula_foreign_tokens = array(
	'a JWT'                       => 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl',
	'an opaque token'             => 'agent_connector_0123456789',
	'hex without a separator'     => $modula_hex_16 . $modula_hex_64,
	'a shorter id'                => substr( $modula_hex_16, 1 ) . '.' . $modula_hex_64,
	'a shorter secret'            => $modula_hex_16 . '.' . substr( $modula_hex_64, 1 ),
	'uppercase hex'               => strtoupper( $modula_hex_16 . '.' . $modula_hex_64 ),
	'a prefix before the shape'   => 'x' . $modula_hex_16 . '.' . $modula_hex_64,
);
foreach ( $modula_foreign_tokens as $modula_label => $modula_token ) {
	foreach ( array( 'on' => true, 'off' => false ) as $modula_state => $modula_on ) {
		modula_bearer_test_assert(
			null === modula_bearer_test_authenticate( $modula_token, $modula_on ) && 0 === $modula_bearer_user,
			"{$modula_label} stays undecided with the switch {$modula_state}"
		);
	}
}

// A valid token signs in as the Modula agent.
$modula_tokens = modula_bearer_test_connect();
modula_bearer_test_assert(
	1 === preg_match( '/^[a-f0-9]{16}\.[a-f0-9]{64}$/', $modula_tokens['access_token'] ),
	'issued access tokens keep the shape already issued tokens have'
);
modula_bearer_test_assert(
	true === modula_bearer_test_authenticate( $modula_tokens['access_token'] ) && 42 === $modula_bearer_user && ! $modula_bearer_restricted,
	'a valid token signs in as the Modula agent, not limited to reads'
);

// A read-only grant is limited to reads.
$modula_read_only = modula_bearer_test_connect( 'read-only' );
modula_bearer_test_assert(
	true === modula_bearer_test_authenticate( $modula_read_only['access_token'] ) && 42 === $modula_bearer_user && $modula_bearer_restricted,
	'a read-only grant signs in as the agent and is limited to reads'
);

// A token issued before this change: stored by hand, so this case does not depend on today's issuing code.
$modula_old_id     = '0123456789abcdef';
$modula_old_secret = str_repeat( 'e1', 32 );
$modula_old_token  = $modula_old_id . '.' . $modula_old_secret;
update_option(
	Oauth_Grants::GRANT_PREFIX . $modula_old_id,
	array(
		'client_id'       => MODULA_BEARER_TEST_CLIENT,
		'approver'        => 7,
		'created'         => time() - DAY_IN_SECONDS,
		'token_hash'      => hash( 'sha256', $modula_old_secret ),
		'token_expires'   => time() + HOUR_IN_SECONDS,
		'refresh_hash'    => hash( 'sha256', 'old-refresh' ),
		'refresh_expires' => time() + DAY_IN_SECONDS,
	)
);
modula_bearer_test_assert(
	true === modula_bearer_test_authenticate( $modula_old_token ) && 42 === $modula_bearer_user && ! $modula_bearer_restricted,
	'a token issued before the change still signs in'
);

// Tokens Modula can tell are its own but that no longer work.
$modula_expired                  = modula_bearer_test_connect();
$modula_grant                    = get_option( modula_bearer_test_grant_option( $modula_expired['access_token'] ) );
$modula_grant['token_expires']   = time() - 1;
update_option( modula_bearer_test_grant_option( $modula_expired['access_token'] ), $modula_grant );

$modula_revoked = modula_bearer_test_connect();
Oauth_Grants::revoke_token( MODULA_BEARER_TEST_CLIENT, $modula_revoked['access_token'] );

$modula_pruned = modula_bearer_test_connect();
delete_option( modula_bearer_test_grant_option( $modula_pruned['access_token'] ) );

$modula_rotated = modula_bearer_test_connect();
Oauth_Grants::refresh( MODULA_BEARER_TEST_CLIENT, $modula_rotated['refresh_token'] );

$modula_refresh = modula_bearer_test_connect();

$modula_approver_lost = modula_bearer_test_connect();

$modula_refused = array(
	'an expired token'                        => $modula_expired['access_token'],
	'a revoked token'                         => $modula_revoked['access_token'],
	'a token whose grant row is pruned'       => $modula_pruned['access_token'],
	'a token replaced by a refresh'           => $modula_rotated['access_token'],
	'a refresh token sent as an access token' => $modula_refresh['refresh_token'],
	"a token in Modula's shape with no grant" => $modula_hex_16 . '.' . $modula_hex_64,
);
foreach ( $modula_refused as $modula_label => $modula_token ) {
	modula_bearer_test_assert(
		modula_bearer_test_is_refused( modula_bearer_test_authenticate( $modula_token ) ) && 0 === $modula_bearer_user,
		"{$modula_label} gets the 401 Modula challenges"
	);
	modula_bearer_test_assert(
		modula_bearer_test_is_switched_off( modula_bearer_test_authenticate( $modula_token, false ) ),
		"{$modula_label} gets the 403 while the switch is off"
	);
}

// The switch outranks a token that would otherwise work, and a client keeps it.
modula_bearer_test_assert(
	modula_bearer_test_is_switched_off( modula_bearer_test_authenticate( $modula_tokens['access_token'], false ) ) && 0 === $modula_bearer_user,
	'a valid token gets the 403 with the reason while the switch is off'
);
modula_bearer_test_assert(
	true === modula_bearer_test_authenticate( $modula_tokens['access_token'] ),
	'the same token signs in again once the switch is back on'
);

// An approver who can no longer approve ends the grant.
$modula_bearer_approvers = array();
modula_bearer_test_assert(
	modula_bearer_test_is_refused( modula_bearer_test_authenticate( $modula_approver_lost['access_token'] ) ),
	'a token whose approver lost manage_options gets the 401'
);
$modula_bearer_approvers = array( 7 );

// Outside the rule.
$modula_decided = new WP_Error( 'earlier', 'Earlier filter', array( 'status' => 401 ) );
modula_bearer_test_assert( $modula_decided === modula_bearer_test_authenticate( $modula_tokens['access_token'], true, $modula_decided ), 'an earlier refusal stands' );
modula_bearer_test_assert( true === modula_bearer_test_authenticate( 'foreign', true, true ), 'an earlier sign-in stands' );
modula_bearer_test_assert( null === modula_bearer_test_authenticate( null ), 'a request without a Bearer token stays undecided' );

Adapter::$route = '/wp/v2/posts';
modula_bearer_test_assert(
	null === modula_bearer_test_authenticate( $modula_tokens['access_token'] ) && 0 === $modula_bearer_user,
	"a Modula token on another route authenticates nothing"
);
Adapter::$route = '/mcp/mcp-adapter-default-server';

Oauth::$unmet = new WP_Error( 'modula_mcp_oauth_unavailable', 'Unavailable' );
modula_bearer_test_assert( null === modula_bearer_test_authenticate( $modula_tokens['access_token'] ), 'a Modula token stays undecided where OAuth is unavailable' );
Oauth::$unmet = null;

if ( $modula_bearer_failures > 0 ) {
	echo "\n{$modula_bearer_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
