<?php
/**
 * Public OAuth endpoints of the site's authorization server (ADR 0044): client registration
 * (RFC 7591) and the token endpoint. They answer in OAuth's error shape, not WordPress's.
 */
namespace Modula\V2\Rest;

use Modula\V2\Mcp\Oauth;
use Modula\V2\Mcp\Oauth_Clients;
use Modula\V2\Mcp\Oauth_Grants;

defined( 'ABSPATH' ) || exit;

final class Oauth_Controller {
	const NAMESPACE = Settings_Controller::NAMESPACE;
	const REGISTER  = '/oauth/register';
	const TOKEN     = '/oauth/token';

	public static function init(): void {
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
	}

	public static function url( string $route ): string {
		return rest_url( self::NAMESPACE . $route );
	}

	/** Without OAuth on this site, the endpoints do not exist. */
	public static function register_routes(): void {
		if ( Oauth::unmet() ) {
			return;
		}
		// Both endpoints are public by design: clients call them before anyone signs in.
		register_rest_route(
			self::NAMESPACE,
			self::REGISTER,
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'register_client' ),
				'permission_callback' => '__return_true',
			)
		);
		register_rest_route(
			self::NAMESPACE,
			self::TOKEN,
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'token' ),
				'permission_callback' => '__return_true',
			)
		);
	}

	/** @param \WP_REST_Request $request JSON client metadata. */
	public static function register_client( $request ): \WP_REST_Response {
		$ip         = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		$registered = Oauth_Clients::register( $request->get_json_params(), $ip );
		return self::respond( $registered, 201 );
	}

	/** @param \WP_REST_Request $request Form-encoded token request. */
	public static function token( $request ): \WP_REST_Response {
		$params = $request->get_body_params();
		if ( 'authorization_code' !== ( $params['grant_type'] ?? null ) ) {
			return self::respond( new \WP_Error( 'unsupported_grant_type', __( 'Only the authorization_code grant is supported.', 'modula-best-grid-gallery' ), array( 'status' => 400 ) ) );
		}
		$fields = self::string_params( $params, array( 'client_id', 'code', 'redirect_uri', 'code_verifier', 'resource' ) );
		if ( null === $fields || '' === $fields['client_id'] || '' === $fields['code'] || '' === $fields['code_verifier'] ) {
			return self::respond( new \WP_Error( 'invalid_request', __( 'client_id, code and code_verifier are required.', 'modula-best-grid-gallery' ), array( 'status' => 400 ) ) );
		}
		if ( ! Oauth_Clients::find( $fields['client_id'] ) ) {
			return self::respond( new \WP_Error( 'invalid_client', __( 'Unknown client.', 'modula-best-grid-gallery' ), array( 'status' => 401 ) ) );
		}
		if ( '' !== $fields['resource'] && ! Oauth::is_resource( $fields['resource'] ) ) {
			return self::respond( new \WP_Error( 'invalid_target', __( 'The resource is not this site’s MCP endpoint.', 'modula-best-grid-gallery' ), array( 'status' => 400 ) ) );
		}
		$token = Oauth_Grants::exchange_code( $fields['client_id'], $fields['code'], $fields['redirect_uri'], $fields['code_verifier'] );
		return self::respond( $token, 200 );
	}

	/**
	 * Named body parameters as strings, missing ones empty; null when one is not a string.
	 *
	 * @param array<string,mixed> $params Body parameters.
	 * @param string[]            $names  Parameters to read.
	 * @return array<string,string>|null
	 */
	private static function string_params( array $params, array $names ): ?array {
		$fields = array();
		foreach ( $names as $name ) {
			$value = $params[ $name ] ?? '';
			if ( ! is_string( $value ) ) {
				return null;
			}
			$fields[ $name ] = $value;
		}
		return $fields;
	}

	/**
	 * Projects a result into an OAuth response; tokens and registrations are never cached.
	 *
	 * @param array<string,mixed>|\WP_Error $result Response body, or an error whose code is an OAuth error code.
	 * @param int                           $status Status of a successful result.
	 */
	private static function respond( $result, int $status = 200 ): \WP_REST_Response {
		if ( is_wp_error( $result ) ) {
			$status = (int) ( $result->get_error_data()['status'] ?? 400 );
			$result = array(
				'error'             => $result->get_error_code(),
				'error_description' => $result->get_error_message(),
			);
		}
		$response = new \WP_REST_Response( $result, $status );
		$response->header( 'Cache-Control', 'no-store' );
		$response->header( 'Pragma', 'no-cache' );
		return $response;
	}
}
