<?php
/** The Modula agent and one run-owned Application Password for the Basic-auth MCP journey. */
use Modula\V2\Abilities\Agent;
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) {
	exit( 1 );
}
function modula_agent_assert( $condition, $message ) {
	if ( ! $condition ) {
		WP_CLI::error( $message );
	}
}
$mode    = getenv( 'MODULA_E2E_MODE' );
$catalog = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
// Ownership is decided once per run and saved before anything is created, so an interrupted run
// still cleans up. Any trace of an agent (user, role or pointer) belongs to the site owner.
if ( ! isset( $state['agent_created'] ) ) {
	$state['agent_created'] = ! get_user_by( 'login', Agent::LOGIN ) && ! get_role( Agent::ROLE ) && null === get_option( Agent::OPTION, null );
	update_option( $key, $state, false );
}
$first  = Agent::ensure();
$second = Agent::ensure();
modula_agent_assert( is_int( $first ) && $first === $second, 'Ensuring the agent twice must return the same user: ' . wp_json_encode( array( $first, $second ) ) );
if ( $state['agent_created'] ) {
	update_user_meta( $first, $marker, $run );
}
$prefix = $run . '-' . $mode . '-agent-';
update_option(
	'modula_e2e_ability_requests_' . $run,
	array_values( array_unique( array_merge( get_option( 'modula_e2e_ability_requests_' . $run, array() ), array( $prefix . 'create', $prefix . 'invalid', $prefix . 'settings' ) ) ) ),
	false
);
$created = WP_Application_Passwords::create_new_application_password( $first, array( 'name' => $run . '-' . $mode ) );
modula_agent_assert( ! is_wp_error( $created ), 'The agent Application Password could not be created.' );
$attachments = array_column( array_slice( $catalog['attachments'], 0, 2 ), 'id' );
foreach ( $attachments as $attachment ) {
	modula_agent_assert( $first !== (int) get_post_field( 'post_author', $attachment ), 'Gallery images must belong to another user.' );
}
// One PHP process dispatching several MCP requests: the grant must not outlive a call, even a failed one.
function modula_agent_rpc( $method, $params, $session = '' ) {
	$request = new WP_REST_Request( 'POST', '/mcp/mcp-adapter-default-server' );
	$request->set_header( 'Content-Type', 'application/json' );
	$request->set_header( 'MCP-Protocol-Version', '2025-06-18' );
	if ( $session ) {
		$request->set_header( 'Mcp-Session-Id', $session );
	}
	$request->set_body( wp_json_encode( array( 'jsonrpc' => '2.0', 'id' => 1, 'method' => $method, 'params' => $params ) ) );
	return rest_do_request( $request );
}
$capabilities = static function () {
	return array(
		'edit_posts'       => current_user_can( 'edit_posts' ),
		'upload_files'     => current_user_can( 'upload_files' ),
		'manage_options'   => current_user_can( 'manage_options' ),
		'activate_plugins' => current_user_can( 'activate_plugins' ),
	);
};
wp_set_current_user( $first );
$window = array( 'before' => $capabilities() );
add_action(
	'wp_before_execute_ability',
	static function ( $name ) use ( &$window, $capabilities, $attachments, $catalog ) {
		if ( 'modula/list-galleries' === $name ) {
			$window['during']  = $capabilities();
			$window['objects'] = array(
				'attachment' => current_user_can( 'edit_post', $attachments[0] ),
				'page'       => current_user_can( 'edit_post', (int) $catalog['page_ids']['visible'] ),
			);
		}
	}
);
$session = modula_agent_rpc( 'initialize', array( 'protocolVersion' => '2025-06-18', 'capabilities' => new stdClass(), 'clientInfo' => array( 'name' => 'agent window', 'version' => '1' ) ) )->get_headers()['Mcp-Session-Id'] ?? '';
modula_agent_assert( '' !== $session, 'The agent must open an MCP session in-process.' );
modula_agent_rpc( 'tools/call', array( 'name' => 'modula-list-galleries', 'arguments' => array( 'per_page' => 1 ) ), $session );
$window['after_success'] = $capabilities();
$failed                  = modula_agent_rpc( 'tools/call', array( 'name' => 'modula-create-gallery', 'arguments' => array( 'request_id' => $prefix . 'invalid', 'title' => $prefix . 'invalid', 'status' => 'draft', 'attachment_ids' => array( PHP_INT_MAX ) ) ), $session );
$failed                  = json_decode( wp_json_encode( $failed->get_data() ), true )['result'] ?? array();
$window['failed']        = ( $failed['isError'] ?? false ) || 'succeeded' !== ( $failed['structuredContent']['status'] ?? '' );
$window['after_failure'] = $capabilities();
$window['core_after']    = rest_do_request( new WP_REST_Request( 'GET', '/wp/v2/posts' ) )->get_status();
$terminate               = new WP_REST_Request( 'DELETE', '/mcp/mcp-adapter-default-server' );
$terminate->set_header( 'Mcp-Session-Id', $session );
rest_do_request( $terminate );
wp_set_current_user( 0 );
$role = get_role( Agent::ROLE );
modula_e2e_output(
	array(
		'agent_id'       => $first,
		'login'          => get_userdata( $first )->user_login,
		'password'       => $created[0],
		'agents'         => count( get_users( array( 'role' => Agent::ROLE, 'fields' => 'ID' ) ) ),
		'role_caps'      => $role ? $role->capabilities : null,
		'attachment_ids' => $attachments,
		'page_id'        => (int) $catalog['page_ids']['visible'],
		'prefix'         => $prefix,
		'window'         => $window,
	)
);
