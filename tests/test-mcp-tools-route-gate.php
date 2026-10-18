<?php
/**
 * CLI tests: the Modula MCP tools join the adapter's default server only on requests that serve it,
 * and an HTTP tools/call lists only the Modula tool it names.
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
 * @param mixed $thing Value.
 * @return bool
 */
function is_wp_error( $thing ) {
	return $thing instanceof WP_Error;
}

/** Minimal WP_Error for the CLI. */
class WP_Error {
}

/**
 * The raw request body, as WP_REST_Server reads it from php://input.
 */
class WP_REST_Server {
	/** @var string */
	public static $body = '';

	/** @return string */
	public static function get_raw_data() {
		return self::$body;
	}
}

/**
 * Minimal WP_Ability for the CLI.
 */
class WP_Ability {
	/** @var string */
	private $name;
	/** @var string */
	private $category;
	/** @var array */
	private $meta;

	/**
	 * @param string $name     Ability name.
	 * @param string $category Category.
	 * @param array  $meta     Meta.
	 */
	public function __construct( $name, $category, $meta ) {
		$this->name     = $name;
		$this->category = $category;
		$this->meta     = $meta;
	}

	/** @return string */
	public function get_name() {
		return $this->name;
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

/**
 * The catalog: two MCP-public Modula tools, one internal Modula ability and another plugin's tool.
 * Called once Integration is loaded, so its ability name constants exist.
 *
 * @return array<string,WP_Ability>
 */
function wp_get_abilities() {
	$tool = array(
		'mcp' => array(
			'public' => true,
			'type'   => 'tool',
		),
	);
	$list = Modula\V2\Abilities\Integration::LIST_GALLERIES;
	$read = Modula\V2\Abilities\Integration::READ_GALLERY;
	return array(
		$list             => new WP_Ability( $list, 'modula', $tool ),
		'modula/internal' => new WP_Ability( 'modula/internal', 'modula', array() ),
		'other/tool'      => new WP_Ability( 'other/tool', 'other', $tool ),
		$read             => new WP_Ability( $read, 'modula', $tool ),
	);
}

// The instructions depend on the ability catalog; this test only checks which tools they describe.
// The adapter's tool names "/" as "-"; renames stand in for a mcp_adapter_tool_name filter.
eval(
	'namespace Modula\V2\Abilities;
	final class Server_Instructions {
		public static function text( array $tools ): string {
			return "Modula instructions: " . implode( ",", $tools );
		}
	}
	namespace WP\MCP\Domain\Tools;
	final class McpTool {
		public static $renames = array();
		public static $built   = 0;
		private $name;
		public static function fromAbility( \WP_Ability $ability ) {
			++self::$built;
			$tool       = new self();
			$tool->name = self::$renames[ $ability->get_name() ] ?? str_replace( "/", "-", $ability->get_name() );
			return $tool;
		}
		public function get_name(): string {
			return $this->name;
		}
	}'
);

require dirname( __DIR__ ) . '/includes/v2/mcp/class-adapter.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-integration.php';

use Modula\V2\Abilities\Integration;
use WP\MCP\Domain\Tools\McpTool;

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
 * @param string      $body   Raw request body.
 * @return mixed
 */
function modula_route_gate_test_filter( $route, $config = null, $body = '' ) {
	// WP::parse_request() sets the rest_route query var before rest_api_init.
	$GLOBALS['wp']        = (object) array( 'query_vars' => null === $route ? array() : array( 'rest_route' => $route ) );
	WP_REST_Server::$body = $body;
	return Integration::server_config( null === $config ? modula_route_gate_test_config() : $config );
}

/**
 * A JSON-RPC message body.
 *
 * @param string     $method JSON-RPC method.
 * @param array|null $params Parameters.
 * @return string
 */
function modula_route_gate_test_message( $method, $params = null ) {
	$message = array(
		'jsonrpc' => '2.0',
		'id'      => 1,
		'method'  => $method,
	);
	if ( null !== $params ) {
		$message['params'] = $params;
	}
	// phpcs:ignore WordPress.WP.AlternativeFunctions.json_encode_json_encode -- runs without WordPress, so wp_json_encode() is missing.
	return json_encode( $message );
}

/**
 * Tools listed for an HTTP tools/call that names a tool.
 *
 * @param string $name Called tool name.
 * @return array
 */
function modula_route_gate_test_call( $name ) {
	$body = modula_route_gate_test_message(
		'tools/call',
		array(
			'name'      => $name,
			'arguments' => new stdClass(),
		)
	);
	return modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server', null, $body );
}

/** @return void */
function modula_route_gate_test_run() {
	$unchanged   = modula_route_gate_test_config();
	$adapter     = array( 'mcp-adapter/discover-abilities' );
	$read_only   = array( 'mcp-adapter/discover-abilities', Integration::READ_GALLERY );
	$listed      = array( 'mcp-adapter/discover-abilities', Integration::LIST_GALLERIES, Integration::READ_GALLERY );
	$description = 'Modula instructions: ' . implode( ',', $listed );
	$route       = '/mcp/mcp-adapter-default-server';

	modula_route_gate_test_assert( modula_route_gate_test_filter( '/' ) === $unchanged, 'the REST index leaves the configuration unchanged' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( '/wp/v2/modula-gallery' ) === $unchanged, 'another REST route leaves the configuration unchanged' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( null ) === $unchanged, 'a request without a REST route leaves it unchanged' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server/extra' ) === $unchanged, 'a route below the server route leaves it unchanged' );

	$served = modula_route_gate_test_filter( $route );
	modula_route_gate_test_assert( $listed === $served['tools'], 'the server route lists only the MCP-public Modula tools' );
	modula_route_gate_test_assert( $description === $served['server_description'], 'the server route gets the Modula instructions' );

	$served = modula_route_gate_test_filter( '/mcp/mcp-adapter-default-server/' );
	modula_route_gate_test_assert( $listed === $served['tools'], 'the server route with a trailing slash lists the tools' );

	$moved                           = modula_route_gate_test_config();
	$moved['server_route_namespace'] = '/custom/v1/';
	$moved['server_route']           = 'modula';
	$served                          = modula_route_gate_test_filter( '/custom/v1/modula', $moved );
	modula_route_gate_test_assert( $listed === $served['tools'], 'a filtered server route is read from the configuration' );

	$broken = modula_route_gate_test_config();
	unset( $broken['server_route'] );
	modula_route_gate_test_assert( modula_route_gate_test_filter( $route, $broken ) === $broken, 'a configuration without its route lists nothing' );

	// A tools/call builds only the Modula tool it names.
	McpTool::$built = 0;
	$served         = modula_route_gate_test_call( 'modula-read-gallery' );
	modula_route_gate_test_assert( $read_only === $served['tools'], 'a tools/call lists only the Modula tool it names' );
	modula_route_gate_test_assert( 1 === McpTool::$built, 'the likely tool is built first, and alone when it matches' );
	modula_route_gate_test_assert( $description === $served['server_description'], 'a tools/call keeps the instructions for every Modula tool' );

	$served = modula_route_gate_test_call( 'mcp-adapter-execute-ability' );
	modula_route_gate_test_assert( $adapter === $served['tools'], 'a call to an adapter tool lists no Modula tool' );
	$served = modula_route_gate_test_call( 'modula-no-such-tool' );
	modula_route_gate_test_assert( $adapter === $served['tools'], 'a call to an unknown tool lists no Modula tool' );

	McpTool::$renames = array( Integration::READ_GALLERY => 'modula-gallery-reader' );
	$served           = modula_route_gate_test_call( 'modula-gallery-reader' );
	modula_route_gate_test_assert( $read_only === $served['tools'], 'a renamed tool is found by its adapter name' );
	$served = modula_route_gate_test_call( 'modula-read-gallery' );
	modula_route_gate_test_assert( $adapter === $served['tools'], 'the former name of a renamed tool lists no Modula tool' );
	McpTool::$renames = array();

	// Every other request keeps the full list.
	$served = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'tools/list' ) );
	modula_route_gate_test_assert( $listed === $served['tools'], 'tools/list lists every Modula tool' );
	$served = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'initialize', array( 'protocolVersion' => '2025-11-25' ) ) );
	modula_route_gate_test_assert( $listed === $served['tools'], 'initialize lists every Modula tool' );
	$call   = modula_route_gate_test_message( 'tools/call', array( 'name' => 'modula-read-gallery' ) );
	$served = modula_route_gate_test_filter( $route, null, "[{$call},{$call}]" );
	modula_route_gate_test_assert( $listed === $served['tools'], 'a batch lists every Modula tool' );
	$served = modula_route_gate_test_filter( $route, null, '{"method":"tools/call"' );
	modula_route_gate_test_assert( $listed === $served['tools'], 'an invalid body lists every Modula tool' );
	$served = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'tools/call', array( 'name' => 7 ) ) );
	modula_route_gate_test_assert( $listed === $served['tools'], 'a tools/call without a string name lists every Modula tool' );

	define( 'WP_CLI', true );
	$cli = modula_route_gate_test_filter( null );
	modula_route_gate_test_assert( $listed === $cli['tools'], 'WP-CLI lists the tools without a REST route' );
	$cli = modula_route_gate_test_filter( null, null, modula_route_gate_test_message( 'tools/call', array( 'name' => 'modula-read-gallery' ) ) );
	modula_route_gate_test_assert( $listed === $cli['tools'], 'WP-CLI lists every tool whatever the input holds' );
}

modula_route_gate_test_run();

if ( $modula_route_gate_failures > 0 ) {
	echo "\n{$modula_route_gate_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll MCP tools route gate checks passed.\n";
