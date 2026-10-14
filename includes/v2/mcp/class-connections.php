<?php
/**
 * Direct MCP connections: one Application Password on the Modula agent per connection.
 * Modula keeps only the client and kind, keyed by the password UUID; never the password.
 */
namespace Modula\V2\Mcp;

use Modula\V2\Abilities\Agent;

defined( 'ABSPATH' ) || exit;

final class Connections {
	/** Agent user meta: password UUID => array{kind:string,client:string}. */
	public const META   = 'modula_mcp_connections';
	public const DIRECT = 'direct';

	/**
	 * Creates a Direct MCP connection and returns its one-time payload.
	 *
	 * @param string $client Client id from Clients.
	 * @return array{id:string,client:string,endpoint:string,username:string,password:string,config:array{format:string,content:string,app:string,locations:array<string,string>,note:string}}|\WP_Error
	 */
	public static function create( string $client ) {
		if ( ! Clients::exists( $client ) ) {
			return new \WP_Error( 'modula_mcp_unknown_client', __( 'Unknown MCP client.', 'modula-best-grid-gallery' ), array( 'status' => 400 ) );
		}
		if ( ! Clients::has_fallback( $client ) ) {
			return new \WP_Error( 'modula_mcp_no_password_connection', __( 'This MCP client connects only by signing in; it has no password connection.', 'modula-best-grid-gallery' ), array( 'status' => 400 ) );
		}
		if ( ! current_user_can( 'manage_options' ) ) {
			return new \WP_Error( 'rest_forbidden', __( 'Sorry, you are not allowed to manage MCP connections.', 'modula-best-grid-gallery' ), array( 'status' => 403 ) );
		}
		$unmet = self::site_unmet();
		if ( $unmet ) {
			return $unmet;
		}
		$agent = Agent::ensure();
		if ( is_wp_error( $agent ) ) {
			return $agent;
		}
		$name   = sprintf(
			/* translators: 1: MCP client name, 2: creation date */
			__( 'Modula MCP: %1$s, %2$s', 'modula-best-grid-gallery' ),
			Clients::label( $client ),
			wp_date( 'Y-m-d H:i' )
		);
		$issued = \WP_Application_Passwords::create_new_application_password( $agent, array( 'name' => $name ) );
		if ( is_wp_error( $issued ) ) {
			return new \WP_Error( 'modula_mcp_password_failed', $issued->get_error_message(), array( 'status' => 500, 'cause' => $issued->get_error_code() ) );
		}
		list( $password, $item ) = $issued;
		if ( ! self::record( $agent, $item['uuid'], $client ) ) {
			return self::revoke_unrecorded( $agent, $item['uuid'] );
		}
		$credential = array(
			'endpoint' => Adapter::endpoint(),
			'username' => Agent::LOGIN,
			'password' => $password,
		);
		return array(
			'id'     => $item['uuid'],
			'client' => $client,
			'config' => Clients::config( $client, $credential ),
		) + $credential;
	}

	/** What the site still lacks for a connection, checked before any write; null when ready. */
	public static function site_unmet(): ?\WP_Error {
		$server = self::server_unmet();
		if ( $server ) {
			return $server;
		}
		$passwords = Requirements::application_passwords();
		if ( ! $passwords['available'] ) {
			return new \WP_Error(
				'modula_mcp_passwords_unavailable',
				__( 'Application Passwords are not available on this site.', 'modula-best-grid-gallery' ),
				array(
					'status' => 409,
					'reason' => $passwords['reason'],
				)
			);
		}
		// Client configs quote the endpoint for shells; refuse one a shell would expand.
		if ( preg_match( '/["$`\\\\%!]/', Adapter::endpoint() ) ) {
			return new \WP_Error( 'modula_mcp_endpoint_unsupported', __( 'The site address contains characters MCP client configs cannot carry.', 'modula-best-grid-gallery' ), array( 'status' => 409 ) );
		}
		return null;
	}

	/** What every kind of connection needs: a single site with the MCP Adapter active; null when ready. */
	public static function server_unmet(): ?\WP_Error {
		if ( is_multisite() ) {
			return new \WP_Error( 'modula_mcp_multisite', __( 'MCP connections are not supported on multisite yet.', 'modula-best-grid-gallery' ), array( 'status' => 409 ) );
		}
		return self::adapter_unmet();
	}

	/** An unrecorded password is a connection the panel cannot show or disconnect; revoke it. */
	private static function revoke_unrecorded( int $agent, string $uuid ): \WP_Error {
		$revoked = \WP_Application_Passwords::delete_application_password( $agent, $uuid );
		if ( true !== $revoked ) {
			return new \WP_Error( 'modula_mcp_record_failed', __( 'The connection could not be saved, and its password could not be revoked. Revoke it from the Modula agent’s WordPress profile.', 'modula-best-grid-gallery' ), array( 'status' => 500 ) );
		}
		return new \WP_Error( 'modula_mcp_record_failed', __( 'The connection could not be saved.', 'modula-best-grid-gallery' ), array( 'status' => 500 ) );
	}

	/** One error code per adapter state, so the panel can say what to fix. */
	private static function adapter_unmet(): ?\WP_Error {
		switch ( Adapter::state() ) {
			case Adapter::ACTIVE:
				return null;
			case Adapter::INACTIVE:
				return new \WP_Error( 'modula_mcp_adapter_inactive', __( 'Activate the MCP Adapter plugin first.', 'modula-best-grid-gallery' ), array( 'status' => 409 ) );
			case Adapter::MISSING:
				return new \WP_Error( 'modula_mcp_adapter_missing', __( 'Install and activate the MCP Adapter plugin first.', 'modula-best-grid-gallery' ), array( 'status' => 409 ) );
			default:
				return new \WP_Error( 'modula_mcp_unsupported_wp', __( 'MCP connections need a newer version of WordPress.', 'modula-best-grid-gallery' ), array( 'status' => 409 ) );
		}
	}

	private static function record( int $agent, string $uuid, string $client ): bool {
		$connections          = get_user_meta( $agent, self::META, true );
		$connections          = is_array( $connections ) ? $connections : array();
		$connections[ $uuid ] = array(
			'kind'   => self::DIRECT,
			'client' => $client,
		);
		return (bool) update_user_meta( $agent, self::META, $connections );
	}
}
