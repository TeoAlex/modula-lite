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

/**
 * @param string $text Text; the text domain argument is ignored.
 * @return string
 */
function __( $text ) {
	return $text;
}

/** Minimal WP_Error for the CLI. */
class WP_Error {
	/** @var string */
	public $code;

	/** @param string $code Error code. */
	public function __construct( $code = '' ) {
		$this->code = $code;
	}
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
 * Minimal WP_Ability for the CLI, with core's constructor contract.
 */
class WP_Ability {
	/** @var bool Makes the next constructions throw, as core does for invalid properties. */
	public static $reject = false;
	/** @var string */
	private $name;
	/** @var array */
	private $args;

	/**
	 * @param string $name Ability name.
	 * @param array  $args Properties.
	 * @throws InvalidArgumentException When rejected or without a category.
	 */
	public function __construct( $name, $args ) {
		if ( self::$reject || empty( $args['category'] ) ) {
			throw new InvalidArgumentException( 'The ability properties must contain a `category` string.' );
		}
		$this->name = $name;
		$this->args = $args;
	}

	/** @return string */
	public function get_name() {
		return $this->name;
	}

	/** @return string */
	public function get_label() {
		return $this->args['label'] ?? '';
	}

	/** @return string */
	public function get_description() {
		return $this->args['description'] ?? '';
	}

	/** @return string */
	public function get_category() {
		return $this->args['category'];
	}

	/** @return array */
	public function get_input_schema() {
		return $this->args['input_schema'] ?? array();
	}

	/** @return array */
	public function get_output_schema() {
		return $this->args['output_schema'] ?? array();
	}

	/** @return array */
	public function get_meta() {
		return $this->args['meta'] ?? array();
	}

	/**
	 * @param string $key      Meta key.
	 * @param mixed  $fallback Value when the key is missing.
	 * @return mixed
	 */
	public function get_meta_item( $key, $fallback = null ) {
		return $this->get_meta()[ $key ] ?? $fallback;
	}

	/**
	 * The registered callbacks, for checking what a listing view would do if run.
	 *
	 * @return array{execute:callable,permission:callable}
	 */
	public function callbacks() {
		return array(
			'execute'    => $this->args['execute_callback'],
			'permission' => $this->args['permission_callback'],
		);
	}
}

/**
 * A registered ability with full properties.
 *
 * @param string $name     Ability name.
 * @param string $category Category.
 * @param array  $meta     Meta.
 * @return WP_Ability
 */
function modula_route_gate_test_ability( $name, $category, $meta ) {
	return new WP_Ability(
		$name,
		array(
			'label'               => "Label of {$name}",
			'description'         => "Description of {$name}",
			'category'            => $category,
			'input_schema'        => array( 'type' => 'object' ),
			'output_schema'       => array(
				'type'       => 'object',
				'properties' => array( 'status' => array( 'type' => 'string' ) ),
			),
			'meta'                => $meta,
			'execute_callback'    => '__return_true',
			'permission_callback' => '__return_true',
		)
	);
}

/**
 * The catalog: two MCP-public Modula tools, one internal Modula ability and another plugin's tool.
 * Called once Integration is loaded, so its ability name constants exist.
 *
 * @return array<string,WP_Ability>
 */
function wp_get_abilities() {
	static $catalog = null;
	if ( null !== $catalog ) {
		return $catalog;
	}
	$tool    = array(
		'mcp' => array(
			'public' => true,
			'type'   => 'tool',
		),
	);
	$list    = Modula\V2\Abilities\Integration::LIST_GALLERIES;
	$read    = Modula\V2\Abilities\Integration::READ_GALLERY;
	$catalog = array(
		$list             => modula_route_gate_test_ability( $list, 'modula', $tool ),
		'modula/internal' => modula_route_gate_test_ability( 'modula/internal', 'modula', array() ),
		'other/tool'      => modula_route_gate_test_ability( 'other/tool', 'other', $tool ),
		$read             => modula_route_gate_test_ability( $read, 'modula', $tool ),
	);
	return $catalog;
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
	namespace WP\MCP\Core;
	final class McpAdapter {
		public const VERSION = "0.7.1";
	}
	namespace WP\MCP\Domain\Tools;
	final class McpTool {
		public static $renames = array();
		public static $built   = 0;
		public $ability;
		private $name;
		public static function fromAbility( \WP_Ability $ability ) {
			++self::$built;
			$tool          = new self();
			$tool->ability = $ability;
			$tool->name    = self::$renames[ $ability->get_name() ] ?? str_replace( "/", "-", $ability->get_name() );
			return $tool;
		}
		public function get_name(): string {
			return $this->name;
		}
	}'
);

/**
 * Options the test sets; a missing one reads as its default.
 *
 * @param string $name     Option name.
 * @param mixed  $fallback Value when the option is missing.
 * @return mixed
 */
function get_option( $name, $fallback = false ) {
	return $GLOBALS['modula_route_gate_options'][ $name ] ?? $fallback;
}

require dirname( __DIR__ ) . '/includes/v2/mcp/class-adapter.php';
require dirname( __DIR__ ) . '/includes/v2/mcp/class-connection-switch.php';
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

	// A tools/list lists every Modula tool through listing views without output schemas.
	$served  = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'tools/list' ) );
	$views   = array_slice( $served['tools'], 1 );
	$catalog = wp_get_abilities();
	$head    = array_slice( $served['tools'], 0, 1 );
	modula_route_gate_test_assert( $adapter === $head && 2 === count( $views ), 'tools/list keeps the adapter tools and adds one tool per Modula tool' );
	$names = array();
	foreach ( $views as $tool ) {
		$names[] = $tool->get_name();
	}
	modula_route_gate_test_assert( array( 'modula-list-galleries', 'modula-read-gallery' ) === $names, 'the listing tools keep the adapter names, in catalog order' );
	modula_route_gate_test_assert( $description === $served['server_description'], 'tools/list keeps the instructions for every Modula tool' );
	$view = $views[1]->ability;
	$real = $catalog[ Integration::READ_GALLERY ];
	modula_route_gate_test_assert( Integration::READ_GALLERY === $view->get_name() && $real !== $view, 'a listing view is a separate ability with the registered name' );
	modula_route_gate_test_assert( array() === $view->get_output_schema() && array() !== $real->get_output_schema(), 'a listing view has no output schema, and the registered ability keeps its own' );
	modula_route_gate_test_assert(
		$real->get_label() === $view->get_label()
			&& $real->get_description() === $view->get_description()
			&& $real->get_input_schema() === $view->get_input_schema()
			&& $real->get_meta() === $view->get_meta(),
		'a listing view keeps the label, description, input schema and meta'
	);
	$callbacks = $view->callbacks();
	modula_route_gate_test_assert( is_wp_error( call_user_func( $callbacks['execute'] ) ) && '__return_false' === $callbacks['permission'], 'a listing view refuses to run or authorize' );

	WP_Ability::$reject = true;
	$served             = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'tools/list' ) );
	WP_Ability::$reject = false;
	modula_route_gate_test_assert( $listed === $served['tools'], 'a listing view that cannot be built falls back to the registered tool' );

	// Messages answered without tools get no Modula tool.
	foreach ( array( 'initialize', 'ping', 'notifications/initialized', 'notifications/cancelled' ) as $method ) {
		$served = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( $method ) );
		modula_route_gate_test_assert( $adapter === $served['tools'] && $description === $served['server_description'], "{$method} lists no Modula tool and keeps the instructions" );
	}

	// Every other request keeps the full list.
	$served = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'resources/list' ) );
	modula_route_gate_test_assert( $listed === $served['tools'], 'another method lists every Modula tool' );
	$served = modula_route_gate_test_filter( $route );
	modula_route_gate_test_assert( $listed === $served['tools'], 'an empty body lists every Modula tool' );
	$call   = modula_route_gate_test_message( 'tools/call', array( 'name' => 'modula-read-gallery' ) );
	$served = modula_route_gate_test_filter( $route, null, "[{$call},{$call}]" );
	modula_route_gate_test_assert( $listed === $served['tools'], 'a batch lists every Modula tool' );
	$served = modula_route_gate_test_filter( $route, null, '{"method":"tools/call"' );
	modula_route_gate_test_assert( $listed === $served['tools'], 'an invalid body lists every Modula tool' );
	$served = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'tools/call', array( 'name' => 7 ) ) );
	modula_route_gate_test_assert( $listed === $served['tools'], 'a tools/call without a string name lists every Modula tool' );

	$GLOBALS['modula_route_gate_options'] = array( Modula\V2\Mcp\Connection_Switch::OPTION => '0' );
	$served                               = modula_route_gate_test_filter( $route, null, modula_route_gate_test_message( 'tools/list' ) );
	modula_route_gate_test_assert( $unchanged === $served, 'with AI connections off, the server route keeps the adapter tools and description' );
	$GLOBALS['modula_route_gate_options'] = array();

	define( 'WP_CLI', true );
	$cli = modula_route_gate_test_filter( null );
	modula_route_gate_test_assert( $listed === $cli['tools'], 'WP-CLI lists the tools without a REST route' );
	$cli = modula_route_gate_test_filter( null, null, modula_route_gate_test_message( 'tools/call', array( 'name' => 'modula-read-gallery' ) ) );
	modula_route_gate_test_assert( $listed === $cli['tools'], 'WP-CLI lists every tool whatever the input holds' );
	$cli = modula_route_gate_test_filter( null, null, modula_route_gate_test_message( 'tools/list' ) );
	modula_route_gate_test_assert( $listed === $cli['tools'], 'WP-CLI lists the registered tools, not listing views' );

	$GLOBALS['modula_route_gate_options'] = array( Modula\V2\Mcp\Connection_Switch::OPTION => '0' );
	modula_route_gate_test_assert( modula_route_gate_test_filter( null ) === $unchanged, 'with AI connections off, WP-CLI leaves the configuration unchanged' );
	$GLOBALS['modula_route_gate_options'] = array();
}

modula_route_gate_test_run();

if ( $modula_route_gate_failures > 0 ) {
	echo "\n{$modula_route_gate_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll MCP tools route gate checks passed.\n";
