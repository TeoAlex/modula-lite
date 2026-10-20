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
// The agent changes Modula settings and an extension over HTTP; cleanup restores the originals.
foreach ( array( 'modula_watermark', 'modula_standalone', 'modula_image_licensing_option', 'modula_pro_active_extensions' ) as $option ) {
	if ( ! isset( $state['ability_site_options'][ $option ] ) ) {
		$value                                    = get_option( $option, null );
		$state['ability_site_options'][ $option ] = array(
			'exists' => null !== $value,
			'value'  => $value,
		);
	}
}
update_option( $key, $state, false );
$first  = Agent::ensure();
$second = Agent::ensure();
modula_agent_assert( is_int( $first ) && $first === $second, 'Ensuring the agent twice must return the same user: ' . wp_json_encode( array( $first, $second ) ) );
if ( $state['agent_created'] ) {
	update_user_meta( $first, $marker, $run );
}
$prefix = $run . '-' . $mode . '-agent-';
update_option(
	'modula_e2e_ability_requests_' . $run,
	array_values(
		array_unique(
			array_merge(
				get_option( 'modula_e2e_ability_requests_' . $run, array() ),
				array_map(
					static function ( $suffix ) use ( $prefix ) {
						return $prefix . $suffix;
					},
					array( 'create', 'invalid', 'settings', 'settings-restore', 'premium', 'extension-first', 'extension-back', 'extension-unknown', 'debug', 'client' )
				)
			)
		)
	),
	false
);
// The extension the Compatible Pro journey toggles and toggles back: a disabled one when the package has it.
$extension = null;
foreach ( \Modula\V2\Abilities\Pro_Dependency::extensions() as $slug => $extension_status ) {
	if ( true === ( $extension_status['available'] ?? null ) && ( null === $extension || ! $extension_status['enabled'] ) ) {
		$extension = array(
			'slug'    => $slug,
			'enabled' => (bool) $extension_status['enabled'],
		);
	}
	if ( null !== $extension && ! $extension['enabled'] ) {
		break;
	}
}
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
		'edit_posts'               => current_user_can( 'edit_posts' ),
		'upload_files'             => current_user_can( 'upload_files' ),
		'manage_options'           => current_user_can( 'manage_options' ),
		'activate_plugins'         => current_user_can( 'activate_plugins' ),
		'modula_manage_settings'   => current_user_can( \Modula\V2\Abilities\Site_Settings::MANAGE_CAPABILITY ),
		'modula_toggle_extensions' => current_user_can( \Modula\V2\Abilities\Site_Settings::EXTENSION_CAPABILITY ),
	);
};
/**
 * The tool names one tools/list returns.
 *
 * @param string $session MCP session ID.
 */
function modula_agent_tools( $session ) {
	$listed = json_decode( wp_json_encode( modula_agent_rpc( 'tools/list', new stdClass(), $session )->get_data() ), true );
	return array_column( $listed['result']['tools'] ?? array(), 'name' );
}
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
		// A nested core request inherits the grant, which never includes manage_options.
		if ( \Modula\V2\Abilities\Site_Settings::READ === $name && ! isset( $window['settings_during'] ) ) {
			$window['settings_during'] = $capabilities();
			$window['core_settings']   = rest_do_request( new WP_REST_Request( 'GET', '/wp/v2/settings' ) )->get_status();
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
modula_agent_rpc( 'tools/call', array( 'name' => 'modula-read-site-settings', 'arguments' => new stdClass() ), $session );
$window['after_settings'] = $capabilities();
// A refused call records its reason code. The rows this fixture adds are removed again.
$activity_label = $prefix . 'activity';
\Modula\V2\Mcp\Activity::attribute_to(
	array(
		'label' => $activity_label,
		'kind'  => 'oauth',
	)
);
modula_agent_rpc( 'tools/call', array( 'name' => 'modula-read-diagnostics', 'arguments' => new stdClass() ), $session );
// A read-only connection lists and runs the settings read, never the settings write or the extension toggle.
// The restriction lasts the PHP request, so it comes last.
\Modula\V2\Abilities\Agent_Access::restrict_to_reads();
$read_only_tools = modula_agent_tools( $session );
$read_only_read  = json_decode( wp_json_encode( modula_agent_rpc( 'tools/call', array( 'name' => 'modula-read-site-settings', 'arguments' => new stdClass() ), $session )->get_data() ), true );
$read_only       = array(
	'read_listed'      => in_array( 'modula-read-site-settings', $read_only_tools, true ),
	'update_listed'    => in_array( 'modula-update-site-settings', $read_only_tools, true ),
	'extension_listed' => in_array( 'modula-set-extension', $read_only_tools, true ),
	'read_ran'         => isset( $read_only_read['result']['structuredContent']['revision'] ),
);

// Keep only this fixture's activity rows as evidence, and remove them from the log.
$activity = array();
$kept     = array();
foreach ( \Modula\V2\Mcp\Activity::rows() as $row ) {
	if ( $activity_label === $row['label'] ) {
		$activity[] = array_intersect_key( $row, array_flip( array( 'tool', 'ok', 'reason' ) ) );
		continue;
	}
	$kept[] = $row;
}
if ( $kept ) {
	update_option( \Modula\V2\Mcp\Activity::OPTION, $kept, false );
} else {
	delete_option( \Modula\V2\Mcp\Activity::OPTION );
}
$terminate = new WP_REST_Request( 'DELETE', '/mcp/mcp-adapter-default-server' );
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
		'activity'       => $activity,
		'read_only'      => $read_only,
		'extension'      => $extension,
		'slug'           => 'e2e-agent-' . substr( md5( $run ), 0, 8 ),
	)
);
