<?php
/**
 * CLI tests: Modula adds its OAuth challenge only to 401s that are its own to challenge, and leaves
 * another plugin's 401 on the MCP route untouched.
 *
 * Seam: Bearer_Auth::challenge(), as rest_post_dispatch calls it. Adapter and Oauth are stubs.
 *
 * php tests/test-mcp-bearer-challenge.php
 *
 * @package Modula
 */

$modula_challenge_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_challenge_test_assert( $ok, $msg ) {
	global $modula_challenge_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_challenge_failures;
	echo "FAIL - {$msg}\n";
}

define( 'ABSPATH', true );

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

/** The parts of WP_HTTP_Response that challenge() reads and writes. */
class Modula_Challenge_Test_Response {
	/** @var int */
	private $status;

	/** @var mixed */
	private $data;

	/** @var array<string,string> */
	private $headers;

	/**
	 * @param int                  $status  HTTP status.
	 * @param mixed                $data    Response body.
	 * @param array<string,string> $headers Headers already set.
	 */
	public function __construct( $status, $data, array $headers = array() ) {
		$this->status  = $status;
		$this->data    = $data;
		$this->headers = $headers;
	}

	/** @return int */
	public function get_status() {
		return $this->status;
	}

	/** @return mixed */
	public function get_data() {
		return $this->data;
	}

	/** @return array<string,string> */
	public function get_headers() {
		return $this->headers;
	}

	/**
	 * @param string $key   Header name.
	 * @param string $value Header value.
	 * @return void
	 */
	public function header( $key, $value ) {
		$this->headers[ $key ] = $value;
	}
}

/** The part of WP_REST_Request that challenge() reads. */
class Modula_Challenge_Test_Request {
	/** @var string */
	private $route;

	/** @param string $route Route. */
	public function __construct( $route ) {
		$this->route = $route;
	}

	/** @return string */
	public function get_route() {
		return $this->route;
	}
}

// phpcs:ignore Squiz.PHP.Eval.Discouraged -- Stubs must live in the namespace of the code under test.
eval(
	'namespace Modula\V2\Mcp;
	final class Adapter {
		public static function is_default_server_route( string $route ): bool {
			return "/mcp/mcp-adapter-default-server" === $route;
		}
	}
	final class Oauth {
		public static function unmet() {
			return null;
		}
		public static function protected_resource_metadata_url(): string {
			return "https://example.test/.well-known/oauth-protected-resource/wp-json/mcp/mcp-adapter-default-server";
		}
	}'
);

require dirname( __DIR__ ) . '/includes/v2/mcp/class-bearer-auth.php';

use Modula\V2\Mcp\Bearer_Auth;

const MODULA_CHALLENGE_TEST_ROUTE   = '/mcp/mcp-adapter-default-server';
const MODULA_CHALLENGE_TEST_PLAIN   = 'Bearer resource_metadata="https://example.test/.well-known/oauth-protected-resource/wp-json/mcp/mcp-adapter-default-server"';
const MODULA_CHALLENGE_TEST_REFUSED = 'Bearer error="invalid_token", resource_metadata="https://example.test/.well-known/oauth-protected-resource/wp-json/mcp/mcp-adapter-default-server"';

/**
 * Runs challenge() for one request and returns the headers the client would receive.
 *
 * @param array<string,string> $server  Credential entries of $_SERVER.
 * @param int                  $status  HTTP status.
 * @param mixed                $data    Response body.
 * @param array<string,string> $headers Headers already set.
 * @param string               $route   Route answered.
 * @return array<string,string>
 */
function modula_challenge_test_headers( array $server, $status, $data, array $headers = array(), $route = MODULA_CHALLENGE_TEST_ROUTE ) {
	foreach ( array( 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'PHP_AUTH_USER' ) as $key ) {
		unset( $_SERVER[ $key ] );
	}
	$_SERVER  = array_merge( $_SERVER, $server );
	$response = new Modula_Challenge_Test_Response( $status, $data, $headers );
	Bearer_Auth::challenge( $response, null, new Modula_Challenge_Test_Request( $route ) );
	return $response->get_headers();
}

$modula_foreign_error = array( 'code' => 'other_plugin_token_expired' );
$modula_own_error     = array( 'code' => 'modula_mcp_invalid_token' );
$modula_bearer        = array( 'HTTP_AUTHORIZATION' => 'Bearer foreign-token' );

// Another plugin's 401 for a request that carried credentials.
$modula_credentials = array(
	'a Bearer token'                     => $modula_bearer,
	'a redirected Bearer token'          => array( 'REDIRECT_HTTP_AUTHORIZATION' => 'Bearer foreign-token' ),
	'Basic credentials'                  => array( 'HTTP_AUTHORIZATION' => 'Basic dXNlcjpwYXNz' ),
	'Basic credentials as PHP_AUTH_USER' => array( 'PHP_AUTH_USER' => 'user' ),
	'a malformed Bearer header'          => array( 'HTTP_AUTHORIZATION' => 'Bearer not a token' ),
);
foreach ( $modula_credentials as $modula_label => $modula_server ) {
	modula_challenge_test_assert(
		array() === modula_challenge_test_headers( $modula_server, 401, $modula_foreign_error ),
		"another plugin's 401 for {$modula_label} gets no Modula challenge"
	);
}

// A 401 that already has a challenge keeps it.
$modula_theirs = 'Bearer realm="other-plugin"';
foreach ( array( 'WWW-Authenticate', 'www-authenticate' ) as $modula_name ) {
	$modula_headers = array( $modula_name => $modula_theirs );
	modula_challenge_test_assert( $modula_headers === modula_challenge_test_headers( array(), 401, $modula_foreign_error, $modula_headers ), "{$modula_name} without credentials is kept as sent" );
	modula_challenge_test_assert( $modula_headers === modula_challenge_test_headers( $modula_bearer, 401, $modula_own_error, $modula_headers ), "{$modula_name} is kept even on a token Modula refused" );
}

// Modula refused the token.
modula_challenge_test_assert(
	array( 'WWW-Authenticate' => MODULA_CHALLENGE_TEST_REFUSED ) === modula_challenge_test_headers( $modula_bearer, 401, $modula_own_error ),
	'a refused Modula token gets the challenge with invalid_token'
);

// No credentials and no challenge yet.
foreach ( array( 'an error body' => array( 'code' => 'rest_forbidden' ), 'a non-array body' => new stdClass() ) as $modula_label => $modula_body ) {
	modula_challenge_test_assert(
		array( 'WWW-Authenticate' => MODULA_CHALLENGE_TEST_PLAIN ) === modula_challenge_test_headers( array(), 401, $modula_body ),
		"a 401 without credentials and with {$modula_label} gets the challenge without an error"
	);
}
modula_challenge_test_assert(
	array( 'WWW-Authenticate' => MODULA_CHALLENGE_TEST_PLAIN ) === modula_challenge_test_headers( array( 'HTTP_AUTHORIZATION' => '' ), 401, array( 'code' => 'rest_forbidden' ) ),
	'an empty Authorization header counts as no credentials'
);

// Outside the rule.
modula_challenge_test_assert( array() === modula_challenge_test_headers( array(), 403, array( 'code' => 'rest_forbidden' ) ), 'a response other than 401 gets no challenge' );
modula_challenge_test_assert( array() === modula_challenge_test_headers( array(), 401, array( 'code' => 'rest_forbidden' ), array(), '/wp/v2/posts' ), 'a 401 on another route gets no challenge' );

if ( $modula_challenge_failures > 0 ) {
	echo "\n{$modula_challenge_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
