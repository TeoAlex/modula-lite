<?php
/**
 * CLI tests: the Modula MCP tools join the adapter's default server only on requests that serve it.
 *
 * Seam: Integration::server_config, as the mcp_adapter_default_server_config filter runs it on
 * rest_api_init (or init under WP-CLI).
 *
 * php tests/test-mcp-tools-route-gate.php
 *
 * @package Modula
 */

$modula_route_gate_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_route_gate_test_assert( $ok, $msg ) {
	global $modula_route_gate_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_route_gate_failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

/**
 * @param string $text Text.
 * @return string
 */
function untrailingslashit( $text ) {
	return rtrim( $text, '/\\' );
}

/**
 * Minimal WP_Ability for the CLI.
 */
class WP_Ability {
	/** @var string */
	private $category;
	/** @var array */
	private $meta;

	/**
	 * @param string $category Category.
	 * @param array  $meta     Meta.
	 */
	public function __construct( $category, $meta ) {
		$this->category = $category;
		$this->meta     = $meta;
	}

	/** @return string */
	public function get_category() {
		return $this->category;
	}

	/**
	 * @param string $key      Meta key.
	 * @param mixed  $fallback Value when the key is missing.
	 * @return mixed
	 */
	public function get_meta_item( $key, $fallback = null ) {
		return $this->meta[ $key ] ?? $fallback;
	}
}

/** @return array<string,WP_Ability> */
function wp_get_abilities() {
	$tool = array(
		'mcp' => array(
			'public' => true,
			'type'   => 'tool',
		),
	);
	return array(
		'modula/list-galleries' => new WP_Ability( 'modula', $tool ),
		'modula/internal'       => new WP_Ability( 'modula', array() ),
		'other/tool'            => new WP_Ability( 'other', $tool ),
	);
}

// The instructions depend on the ability catalog; this test only needs to see that they were set.
eval(
	'namespace Modula\V2\Abilities;
	final class Server_Instructions {
		public static function text( array $tools ): string {
			return "Modula instructions";
		}
	}'
);

require dirname( __DIR__ ) . '/includes/v2/mcp/class-adapter.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-integration.php';

use Modula\V2\Abilities\Integration;

/**
 * The adapter's default server configuration, as its factory passes it to the filter.
 *
 * @return array
 */
function modula_route_gate_test_config() {
	return array(
		'server_route_namespace' => 'mcp',
		'server_route'           => 'mcp-adapter-default-server',
		'server_description'     => 'Adapter description',
		'tools'                  => array( 'mcp-adapter/discover-abilities' ),
	);
}

/**
 * Filters a server configuration for a request to a REST route, as the adapter does on rest_api_init.
 *
 * @param string|null $route  Requested REST route; null when the request names none.
 * @param array|null  $config Configuration to filter; the adapter's default when null.
 * @return mixed
 */
function modula_route_gate_test_filter( $route, $config = null ) {
	// WP::parse_request() sets the rest_route query var before rest_api_init.
	$GLOBALS['wp'] = (object) array( 'query_vars' => null === $route ? array() : array( 'rest_route' => $route ) );
	return Integration::server_config( null === $config ? modula_route_gate_test_config() : $config );
}

/** @return void */
function modula_route_gate_test_run() {
	$unchanged = modula_route_gate_test_config();
	$listed    = array( 'mcp-adapter/discover-abilities', 'modula/list-galleries' );

	modula_route_gate_test_assert( modula_route_gate_test_filter( '/' ) === $unchanged, 'the REST index leaves the configuration unchanged' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( '/wp/v2/modula-gallery' ) === $unchanged, 'another REST route leaves the configuration unchanged' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( null ) === $unchanged, 'a request without a REST route leaves it unchanged' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server/extra' ) === $unchanged, 'a route below the server route leaves it unchanged' );

	$served = modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server' );
	modula_route_gate_test_assert( $listed === $served['tools'], 'the server route lists only the MCP-public Modula tools' );
	modula_route_gate_test_assert( 'Modula instructions' === $served['server_description'], 'the server route gets the Modula instructions' );

	$served = modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server/' );
	modula_route_gate_test_assert( $listed === $served['tools'], 'the server route with a trailing slash lists the tools' );

	$moved                           = modula_route_gate_test_config();
	$moved['server_route_namespace'] = '/custom/v1/';
	$moved['server_route']           = 'modula';
	$served                          = modula_route_gate_test_filter( '/custom/v1/modula', $moved );
	modula_route_gate_test_assert( $listed === $served['tools'], 'a filtered server route is read from the configuration' );

	$broken = modula_route_gate_test_config();
	unset( $broken['server_route'] );
	modula_route_gate_test_assert( modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server', $broken ) === $broken, 'a configuration without its route lists nothing' );

	define( 'WP_CLI', true );
	$cli = modula_route_gate_test_filter( null );
	modula_route_gate_test_assert( $listed === $cli['tools'], 'WP-CLI lists the tools without a REST route' );
}

modula_route_gate_test_run();

if ( $modula_route_gate_failures > 0 ) {
	echo "\n{$modula_route_gate_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll MCP tools route gate checks passed.\n";
