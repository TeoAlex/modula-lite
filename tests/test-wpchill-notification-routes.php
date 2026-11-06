<?php
/**
 * CLI tests: the single-notification DELETE route matches every stored
 * notification key, including Image Proofing's
 * `selection-notice-<gallery>-<visitor name>` keys with spaces.
 *
 * Seam: WPChill_Rest_Api::register_routes(), with register_rest_route()
 * recording the registrations. A path is matched the way WP_REST_Server
 * does (`@^<route>$@i` on the decoded route), and the matched handler's
 * callback runs against a stub WPChill_Notifications.
 *
 * php tests/test-wpchill-notification-routes.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_notification_routes_test_assert( $ok, $msg ) {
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

$GLOBALS['modula_notification_routes_test_routes']  = array();
$GLOBALS['modula_notification_routes_test_cleared'] = array();

/**
 * @return true
 */
function add_action() {
	return true;
}

/**
 * @return true
 */
function do_action() {
	return true;
}

/**
 * @param mixed $response Response.
 * @return mixed
 */
function rest_ensure_response( $response ) {
	return $response;
}

/**
 * Records a route registration.
 *
 * @param string $route_namespace Namespace.
 * @param string $route           Route.
 * @param array  $args            Route arguments.
 * @return true
 */
function register_rest_route( $route_namespace, $route, $args ) {
	$GLOBALS['modula_notification_routes_test_routes'][] = array(
		'route' => '/' . $route_namespace . $route,
		'args'  => $args,
	);
	return true;
}

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound -- stands in for the real manager.
class WPChill_Notifications {
	/**
	 * @return WPChill_Notifications
	 */
	public static function get_instance() {
		return new self();
	}

	/**
	 * @param string $key       Notification key.
	 * @param bool   $permanent Block it from coming back.
	 * @return void
	 */
	public function clear_notification( $key, $permanent = false ) {
		$GLOBALS['modula_notification_routes_test_cleared'][] = array( $key, $permanent );
	}
}

/**
 * A WP_REST_Request with URL params and an empty JSON body.
 */
// phpcs:ignore Generic.Files.OneObjectStructurePerFile.MultipleFound -- test double.
class Modula_Notification_Routes_Test_Request {
	/**
	 * @var array<string, string>
	 */
	private $params;

	/**
	 * @param array<string, string> $params URL params from the route match.
	 */
	public function __construct( $params ) {
		$this->params = $params;
	}

	/**
	 * @return array
	 */
	public function get_json_params() {
		return array();
	}

	/**
	 * @param string $key Param name.
	 * @return string|null
	 */
	public function get_param( $key ) {
		return isset( $this->params[ $key ] ) ? $this->params[ $key ] : null;
	}
}

require dirname( __DIR__ ) . '/includes/admin/wpchill/class-wpchill-rest-api.php';

( new WPChill_Rest_Api() )->register_routes();

/**
 * The DELETE registration whose route matches the decoded path, as
 * WP_REST_Server::match_request_to_handler() matches it.
 *
 * @param string $path Decoded REST route.
 * @return array{args: array, params: array<string, string>}|null
 */
function modula_notification_routes_test_match( $path ) {
	foreach ( $GLOBALS['modula_notification_routes_test_routes'] as $registration ) {
		if ( 'DELETE' !== $registration['args']['methods'] ) {
			continue;
		}
		if ( ! preg_match( '@^' . $registration['route'] . '$@i', $path, $matches ) ) {
			continue;
		}
		return array(
			'args'   => $registration['args'],
			'params' => array_filter( $matches, 'is_string', ARRAY_FILTER_USE_KEY ),
		);
	}
	return null;
}

$modula_notification_routes_test_cases = array(
	'selection-notice-7019-Ana and Mark' => 'a key with spaces',
	'selection-notice-7019-12'           => 'a key with only word characters and dashes',
	'selection-notice-7019-José'         => 'a key with a non-ASCII character',
);

foreach ( $modula_notification_routes_test_cases as $modula_notification_routes_test_key => $modula_notification_routes_test_label ) {
	$GLOBALS['modula_notification_routes_test_cleared'] = array();

	$modula_notification_routes_test_handler = modula_notification_routes_test_match( '/wpchill/v1/notifications/' . $modula_notification_routes_test_key );

	modula_notification_routes_test_assert( null !== $modula_notification_routes_test_handler, "DELETE matches {$modula_notification_routes_test_label}" );
	if ( null === $modula_notification_routes_test_handler ) {
		continue;
	}

	$modula_notification_routes_test_response = call_user_func(
		$modula_notification_routes_test_handler['args']['callback'],
		new Modula_Notification_Routes_Test_Request( $modula_notification_routes_test_handler['params'] )
	);
	modula_notification_routes_test_assert( true === $modula_notification_routes_test_response, "{$modula_notification_routes_test_label}: the callback reports success" );
	modula_notification_routes_test_assert(
		array( array( $modula_notification_routes_test_key, false ) ) === $GLOBALS['modula_notification_routes_test_cleared'],
		"{$modula_notification_routes_test_label}: the stored key is cleared unchanged"
	);
}

modula_notification_routes_test_assert(
	null === modula_notification_routes_test_match( '/wpchill/v1/notifications/selection-notice-7019/extra' ),
	'DELETE does not match a path with an extra segment'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll passed\n";
