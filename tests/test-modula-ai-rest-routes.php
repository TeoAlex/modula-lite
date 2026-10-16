<?php
/**
 * CLI tests: every Modula AI REST route points at a callable handler.
 *
 * Seam: Modula\Ai\Admin_Area\Rest_Api::register_routes(), with
 * register_rest_route() recording the registrations.
 *
 * php tests/test-modula-ai-rest-routes.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_ai_routes_test_assert( $ok, $msg ) {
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

if ( ! defined( 'MODULA_AI_ENDPOINT' ) ) {
	define( 'MODULA_AI_ENDPOINT', 'https://ai.example.test' );
}

$GLOBALS['modula_ai_routes_test_routes'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @return true
	 */
	function add_action() {
		return true;
	}
}

if ( ! function_exists( 'register_rest_route' ) ) {
	/**
	 * Records a route registration.
	 *
	 * @param string $route_namespace Namespace.
	 * @param string $route           Route.
	 * @param array  $args            Route arguments.
	 * @return true
	 */
	function register_rest_route( $route_namespace, $route, $args ) {
		$GLOBALS['modula_ai_routes_test_routes'][] = array(
			'route' => $route_namespace . $route,
			'args'  => $args,
		);
		return true;
	}
}

require dirname( __DIR__ ) . '/includes/features/ai/admin-area/class-rest-api.php';

$api = new \Modula\Ai\Admin_Area\Rest_Api();
$api->register_routes();
$routes = $GLOBALS['modula_ai_routes_test_routes'];

modula_ai_routes_test_assert( count( $routes ) > 0, 'routes are registered' );

foreach ( $routes as $registration ) {
	$label = $registration['args']['methods'] . ' ' . $registration['route'];
	modula_ai_routes_test_assert( is_callable( $registration['args']['callback'] ), "{$label} has a callable callback" );
	modula_ai_routes_test_assert( is_callable( $registration['args']['permission_callback'] ), "{$label} has a callable permission check" );
}

/**
 * @param array  $routes Recorded routes.
 * @param string $method HTTP method.
 * @param string $route  Route with namespace.
 * @return bool
 */
function modula_ai_routes_test_has( $routes, $method, $route ) {
	foreach ( $routes as $registration ) {
		if ( $route === $registration['route'] && $method === $registration['args']['methods'] ) {
			return true;
		}
	}
	return false;
}

modula_ai_routes_test_assert(
	modula_ai_routes_test_has( $routes, 'GET', 'modula-ai-image-descriptor/v1/ai-settings' ),
	'GET ai-settings, which the settings, listing and editor apps read, stays registered'
);
modula_ai_routes_test_assert(
	! modula_ai_routes_test_has( $routes, 'POST', 'modula-ai-image-descriptor/v1/ai-settings' ),
	'no POST ai-settings: the Modula Settings save route stores the AI key and language'
);

if ( $failures > 0 ) {
	echo "{$failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
