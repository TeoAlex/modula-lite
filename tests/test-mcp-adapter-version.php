<?php
/**
 * CLI tests: Modula takes part in the MCP Adapter's requests only from adapter 0.7.0, and stays out
 * of an older or unreadable adapter without raising an error.
 *
 * Seams: Adapter::state() and takes_part(), the adapter hook callbacks as the adapter calls them,
 * and Oauth::unavailable() / Bearer_Auth, which read the same answer. A class constant is fixed for
 * a process, so each adapter version runs in a child process of this script.
 *
 * php tests/test-mcp-adapter-version.php
 *
 * @package Modula
 */

$modula_adapter_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_adapter_test_assert( $ok, $msg ) {
	global $modula_adapter_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_adapter_failures;
	echo "FAIL - {$msg}\n";
}

define( 'ABSPATH', true );

/**
 * @param string $text Text; the text domain argument is ignored.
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

/** @return bool */
function wp_register_ability() {
	return true;
}

/** @return bool */
function is_multisite() {
	return false;
}

/** @return bool */
function is_ssl() {
	return true;
}

/**
 * @param string $value Value.
 * @return string
 */
function sanitize_text_field( $value ) {
	return $value;
}

/**
 * @param string $value Value.
 * @return string
 */
function wp_unslash( $value ) {
	return $value;
}

/**
 * @param mixed $name Ability name.
 * @return bool
 */
function wp_has_ability( $name ) {
	return in_array( $name, array( 'modula/read', 'modula/write' ), true );
}

/**
 * @param string $name Ability name.
 * @return WP_Ability
 */
function wp_get_ability( $name ) {
	return new WP_Ability( $name );
}

/** Minimal WP_Error for the CLI. */
class WP_Error {
	/** @var string */
	private $code;

	/** @param string $code Error code. */
	public function __construct( $code = '' ) {
		$this->code = $code;
	}

	/** @return string */
	public function get_error_code() {
		return $this->code;
	}
}

/** Minimal Modula ability exposed as an MCP tool. */
class WP_Ability {
	/** @var string */
	public $name;

	/** @param string $name Ability name. */
	public function __construct( $name ) {
		$this->name = $name;
	}

	/** @return string */
	public function get_category() {
		return 'modula';
	}

	/** @return array{public:bool,type:string} */
	public function get_meta_item() {
		return array(
			'public' => true,
			'type'   => 'tool',
		);
	}
}

/** A listed tool, as the adapter's protocol record. */
class Modula_Adapter_Test_Tool {
	/** @var array */
	private $data;

	/** @param array $data Serialized tool. */
	public function __construct( array $data ) {
		$this->data = $data;
	}

	/** @return string */
	public function getName() { // phpcs:ignore WordPress.NamingConventions.ValidFunctionName.MethodNameInvalid -- The adapter's record API.
		return $this->data['name'];
	}

	/** @return array */
	public function jsonSerialize() {
		return $this->data;
	}

	/** @return array */
	public function get_adapter_meta() {
		return array( 'ability' => 'modula-read-attachment-image' === $this->data['name'] ? 'modula/read-attachment-image' : str_replace( 'modula-', 'modula/', $this->data['name'] ) );
	}
}

/** The negotiated protocol schema. */
class Modula_Adapter_Test_Schema {
	/**
	 * @param string $record Record class.
	 * @param array  $data   Record data.
	 * @return Modula_Adapter_Test_Tool
	 */
	public function fromArray( $record, array $data ) { // phpcs:ignore WordPress.NamingConventions.ValidFunctionName.MethodNameInvalid, Generic.CodeAnalysis.UnusedFunctionParameter.FoundBeforeLastUsed -- The adapter's schema API.
		return new Modula_Adapter_Test_Tool( $data );
	}
}

/** An adapter server: knows its tools by name. */
class Modula_Adapter_Test_Server {
	/**
	 * @param string $name Tool name.
	 * @return Modula_Adapter_Test_Tool|null
	 */
	public function get_mcp_tool( $name ) {
		return 0 === strpos( $name, 'modula-' ) ? new Modula_Adapter_Test_Tool( array( 'name' => $name ) ) : null;
	}
}

// Agent_Access stands in for a read-only connection: writes are refused.
eval(
	'namespace Modula\V2\Abilities;
	final class Agent_Access {
		public static function allows( \WP_Ability $ability ): bool {
			return "modula/write" !== $ability->name;
		}
	}'
);

$modula_adapter_root = dirname( __DIR__ ) . '/includes/v2/';
require $modula_adapter_root . 'mcp/class-adapter.php';

use Modula\V2\Abilities\Attachment_Image;
use Modula\V2\Abilities\Input_Context;
use Modula\V2\Abilities\Integration;
use Modula\V2\Mcp\Adapter;
use Modula\V2\Mcp\Bearer_Auth;
use Modula\V2\Mcp\Connections;
use Modula\V2\Mcp\Oauth;

/**
 * The parent process: the version rule, then one child per adapter version.
 *
 * @return void
 */
function modula_adapter_test_parent() {
	$rule = array(
		array( '0.6.1', false ),
		array( '0.6.2', false ),
		array( '0.7.0-beta1', false ),
		array( '', false ),
		array( 'not-a-version', false ),
		array( null, false ),
		array( '0.7.0', true ),
		array( '0.7.1', true ),
		array( '1.0.0', true ),
	);
	foreach ( $rule as list( $version, $supported ) ) {
		modula_adapter_test_assert( $supported === Adapter::is_supported_version( $version ), 'version ' . var_export( $version, true ) . ( $supported ? ' is supported' : ' is too old' ) ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_var_export
	}

	modula_adapter_test_assert( ! Adapter::takes_part() && ! Adapter::is_too_old(), 'without a loaded adapter Modula takes no part and nothing is too old' );

	foreach ( array( '0.6.1', '0.6.2', 'none', 'int', '0.7.0', '0.7.1' ) as $version ) {
		$output = array();
		$status = 0;
		exec( escapeshellarg( PHP_BINARY ) . ' ' . escapeshellarg( __FILE__ ) . ' ' . escapeshellarg( $version ), $output, $status ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.system_calls_exec
		echo implode( "\n", $output ) . "\n";
		modula_adapter_test_assert( 0 === $status, "adapter {$version}: child process passed" );
	}
}

/**
 * Loads the code under test next to a stub adapter of one version.
 *
 * @param string $version Version, `none` for no constant or `int` for a non-string one.
 * @return void
 */
function modula_adapter_test_load( $version ) {
	$constants = array(
		'none' => '',
		'int'  => 'public const VERSION = 7;',
	);
	$constant  = $constants[ $version ] ?? 'public const VERSION = "' . $version . '";';
	// phpcs:ignore Squiz.PHP.Eval.Discouraged -- The stub's constant is what is under test.
	eval(
		'namespace WP\MCP\Core;
		final class McpAdapter {
			' . $constant . '
			public static function instance() {
				return new self();
			}
			public function get_server( $id ) {
				return new \Modula_Adapter_Test_Server();
			}
		}'
	);
	global $modula_adapter_root;
	foreach ( array( 'abilities/class-integration.php', 'abilities/class-input-context.php', 'abilities/class-attachment-image.php', 'mcp/class-connections.php', 'mcp/class-oauth.php', 'mcp/class-bearer-auth.php' ) as $file ) {
		require $modula_adapter_root . $file;
	}
}

/** @return Modula_Adapter_Test_Tool[] Tools as an adapter lists them. */
function modula_adapter_test_tools() {
	return array(
		new Modula_Adapter_Test_Tool(
			array(
				'name'         => 'modula-read',
				'outputSchema' => array( 'type' => 'object' ),
			)
		),
		new Modula_Adapter_Test_Tool( array( 'name' => 'modula-write' ) ),
		new Modula_Adapter_Test_Tool( array( 'name' => 'other-plugin-tool' ) ),
	);
}

/**
 * An adapter below 0.7.0, or one that does not say.
 *
 * @param string $label Adapter under test.
 * @return void
 */
function modula_adapter_test_too_old( $label ) {
	$server = new Modula_Adapter_Test_Server();
	$tools  = modula_adapter_test_tools();

	modula_adapter_test_assert( Adapter::TOO_OLD === Adapter::state(), "{$label}: state is too-old, not one of the other states" );
	modula_adapter_test_assert( Adapter::is_too_old() && ! Adapter::takes_part(), "{$label}: Modula takes no part" );
	modula_adapter_test_assert( null === Adapter::default_server(), "{$label}: Modula does not treat the adapter's server as its own" );

	modula_adapter_test_assert( $tools === Integration::tools_list( $tools, $server ), "{$label}: a two-argument tools list comes back unchanged" );
	modula_adapter_test_assert( $tools === Integration::tools_list( $tools, $server, new Modula_Adapter_Test_Schema() ), "{$label}: the version decides, even if a schema is passed" );

	$config = array(
		'tools'                  => array( 'other/tool' ),
		'server_description'     => 'theirs',
		'server_route_namespace' => 'mcp',
		'server_route'           => 'mcp-adapter-default-server',
	);
	modula_adapter_test_assert( $config === Integration::server_config( $config ), "{$label}: no Modula tools and no server instructions" );

	$arguments = array( 'ability_name' => 'modula/update-gallery' );
	modula_adapter_test_assert( $arguments === Input_Context::require_exact_authoring_input( $arguments, 'execute-ability', $tools[0] ), "{$label}: tool call input is left alone" );

	$result = array(
		'data'            => 'aGk=',
		'visual_revision' => 'r1',
	);
	$image  = new Modula_Adapter_Test_Tool( array( 'name' => 'modula-read-attachment-image' ) );
	modula_adapter_test_assert( $result === Attachment_Image::mcp_result( $result, array(), 'modula-read-attachment-image', $image ), "{$label}: tool results are left alone" );

	$too_old = 'modula_mcp_adapter_too_old';
	modula_adapter_test_assert( $too_old === Connections::server_unmet()->get_error_code(), "{$label}: connections report the too-old reason" );
	modula_adapter_test_assert( $too_old === Oauth::unavailable()->get_error_code(), "{$label}: OAuth is unavailable for the too-old reason" );
	modula_adapter_test_assert( $too_old === Adapter::activate()->get_error_code(), "{$label}: activation refuses instead of activating over a loaded adapter" );

	$_SERVER['HTTP_AUTHORIZATION'] = 'Bearer foreign-token';
	$GLOBALS['wp']                 = (object) array( 'query_vars' => array( 'rest_route' => '/mcp/mcp-adapter-default-server' ) );
	modula_adapter_test_assert( null === Bearer_Auth::authenticate( null ), "{$label}: a Bearer token is left undecided" );
}

/**
 * Adapter 0.7.0 and newer.
 *
 * @param string $label Adapter under test.
 * @return void
 */
function modula_adapter_test_supported( $label ) {
	$server = new Modula_Adapter_Test_Server();
	$tools  = modula_adapter_test_tools();

	modula_adapter_test_assert( Adapter::ACTIVE === Adapter::state(), "{$label}: state is active" );
	modula_adapter_test_assert( Adapter::takes_part() && ! Adapter::is_too_old(), "{$label}: Modula takes part" );
	modula_adapter_test_assert( null !== Adapter::default_server(), "{$label}: the default server is read" );
	modula_adapter_test_assert( null === Connections::server_unmet(), "{$label}: connections have nothing unmet" );
	modula_adapter_test_assert( true === Adapter::activate(), "{$label}: activation has nothing to do" );

	$listed = Integration::tools_list( $tools, $server, new Modula_Adapter_Test_Schema() );
	$names  = array_map(
		static function ( $tool ) {
			return $tool->getName();
		},
		$listed
	);
	modula_adapter_test_assert( array( 'modula-read', 'other-plugin-tool' ) === $names, "{$label}: a read-only connection lists only reads, reindexed, other tools kept" );
	modula_adapter_test_assert( ! array_key_exists( 'outputSchema', $listed[0]->jsonSerialize() ), "{$label}: output schemas are dropped" );

	modula_adapter_test_assert( $tools === Integration::tools_list( $tools, $server ), "{$label}: without a schema the list still comes back unchanged" );

	$image = new Modula_Adapter_Test_Tool( array( 'name' => 'modula-read-attachment-image' ) );
	$shown = Attachment_Image::mcp_result(
		array(
			'data'            => 'aGk=',
			'visual_revision' => 'r1',
			'mime_type'       => 'image/png',
		),
		array(),
		'modula-read-attachment-image',
		$image
	);
	modula_adapter_test_assert( 'image' === ( $shown['type'] ?? null ), "{$label}: image results are still shaped for the client" );
}

$modula_adapter_version = $argv[1] ?? null;
if ( null === $modula_adapter_version ) {
	modula_adapter_test_parent();
} else {
	modula_adapter_test_load( $modula_adapter_version );
	$modula_adapter_label = "adapter {$modula_adapter_version}";
	if ( in_array( $modula_adapter_version, array( '0.7.0', '0.7.1' ), true ) ) {
		modula_adapter_test_supported( $modula_adapter_label );
	} else {
		modula_adapter_test_too_old( $modula_adapter_label );
	}
}

if ( $modula_adapter_failures > 0 ) {
	echo "\n{$modula_adapter_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
