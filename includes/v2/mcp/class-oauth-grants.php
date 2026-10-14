<?php
/**
 * OAuth connections: authorization codes, grants and their access tokens (ADR 0044).
 *
 * Only SHA-256 hashes of codes and tokens are stored. An access token reads
 * `<grant id>.<secret>`: the id finds the grant, the secret's hash proves it.
 * Every grant acts as the Modula agent; its approver is recorded, never acted as.
 */
namespace Modula\V2\Mcp;

use Modula\V2\Abilities\Agent;

defined( 'ABSPATH' ) || exit;

final class Oauth_Grants {
	/** Grant id => array{client_id:string,approver:int,created:int,token_hash:string,token_expires:int}. */
	public const OPTION = 'modula_mcp_oauth_grants';

	/**
	 * Grant id => last-used time. Kept apart from the grants, so recording a call never
	 * rewrites, and can never drop, a grant created by a concurrent token exchange.
	 */
	public const LAST_USED_OPTION = 'modula_mcp_oauth_last_used';

	public const CODE_TTL  = 10 * MINUTE_IN_SECONDS;
	public const TOKEN_TTL = HOUR_IN_SECONDS;

	/** Codes live in transients keyed by their hash, so they expire without a sweep. */
	private const CODE_PREFIX = 'modula_mcp_oauth_code_';

	/** Last-used is a date for the connections list; recording it more often only costs writes. */
	private const LAST_USED_PRECISION = MINUTE_IN_SECONDS;

	/**
	 * Issues a single-use authorization code bound to the request and its approver.
	 *
	 * @param array{client_id:string,redirect_uri:string,code_challenge:string} $request  Validated authorization request.
	 * @param int                                                                $approver Administrator who approved it.
	 * @return string|\WP_Error
	 */
	public static function issue_code( array $request, int $approver ) {
		$code   = bin2hex( random_bytes( 32 ) );
		$issued = array(
			'client_id'      => $request['client_id'],
			'redirect_uri'   => $request['redirect_uri'],
			'code_challenge' => $request['code_challenge'],
			'approver'       => $approver,
			'expires'        => time() + self::CODE_TTL,
		);
		if ( ! set_transient( self::CODE_PREFIX . self::hash( $code ), $issued, self::CODE_TTL ) ) {
			return new \WP_Error( 'modula_mcp_oauth_code_failed', __( 'The approval could not be saved. Try connecting again.', 'modula-best-grid-gallery' ) );
		}
		return $code;
	}

	/**
	 * Exchanges a code for an access token. The code is spent whatever the outcome.
	 *
	 * @return array{access_token:string,token_type:string,expires_in:int}|\WP_Error Error codes are OAuth error codes.
	 */
	public static function exchange_code( string $client_id, string $code, string $redirect_uri, string $verifier ) {
		$issued = self::claim_code( $code );
		if ( null === $issued ) {
			return self::invalid_grant( __( 'The authorization code is invalid, expired or already used.', 'modula-best-grid-gallery' ) );
		}
		if ( ! self::code_matches( $issued, $client_id, $redirect_uri, $verifier ) ) {
			return self::invalid_grant( __( 'The authorization code does not match this client, redirect URI or code verifier.', 'modula-best-grid-gallery' ) );
		}
		if ( ! user_can( $issued['approver'], 'manage_options' ) ) {
			return self::invalid_grant( __( 'The administrator who approved this connection can no longer approve it.', 'modula-best-grid-gallery' ) );
		}
		if ( ! Agent::user_id() ) {
			return self::agent_missing( 'server_error', 500 );
		}
		return self::create_grant( $client_id, $issued['approver'] );
	}

	/**
	 * The user an access token acts as: always the Modula agent.
	 *
	 * @return int|\WP_Error
	 */
	public static function authenticate( string $token ) {
		$parts = explode( '.', $token, 2 );
		if ( 2 !== count( $parts ) || ! self::is_live_token( $parts[0], $parts[1] ) ) {
			return new \WP_Error( 'modula_mcp_oauth_token_invalid', __( 'The access token is invalid or expired.', 'modula-best-grid-gallery' ) );
		}
		$agent = Agent::user_id();
		if ( ! $agent ) {
			return self::agent_missing( 'modula_mcp_oauth_agent_missing', 401 );
		}
		self::record_use( $parts[0] );
		return $agent;
	}

	/** Whether the grant exists, the secret hashes to its token and the token has not expired. */
	private static function is_live_token( string $grant_id, string $secret ): bool {
		$grant = self::all()[ $grant_id ] ?? null;
		return is_array( $grant )
			&& hash_equals( $grant['token_hash'], self::hash( $secret ) )
			&& $grant['token_expires'] >= time();
	}

	private static function agent_missing( string $code, int $status ): \WP_Error {
		return new \WP_Error( $code, __( 'The Modula agent no longer exists. Connect again.', 'modula-best-grid-gallery' ), array( 'status' => $status ) );
	}

	/**
	 * Removes the code so no other request can use it; null when it is unknown, taken or expired.
	 * Deleting is the claim: of two concurrent exchanges, only one deletes the stored code.
	 *
	 * @return array{client_id:string,redirect_uri:string,code_challenge:string,approver:int,expires:int}|null
	 */
	private static function claim_code( string $code ): ?array {
		if ( 1 !== preg_match( '/^[a-f0-9]{64}$/', $code ) ) {
			return null;
		}
		$key    = self::CODE_PREFIX . self::hash( $code );
		$issued = get_transient( $key );
		if ( ! is_array( $issued ) || ! delete_transient( $key ) || $issued['expires'] < time() ) {
			return null;
		}
		return $issued;
	}

	/**
	 * PKCE S256 (RFC 7636): the verifier hashes to the challenge the approval was bound to.
	 *
	 * @param array{client_id:string,redirect_uri:string,code_challenge:string} $issued Claimed code.
	 */
	private static function code_matches( array $issued, string $client_id, string $redirect_uri, string $verifier ): bool {
		if ( $issued['client_id'] !== $client_id || $issued['redirect_uri'] !== $redirect_uri ) {
			return false;
		}
		if ( 1 !== preg_match( '/^[A-Za-z0-9._~-]{43,128}$/', $verifier ) ) {
			return false;
		}
		$challenge = rtrim( strtr( base64_encode( hash( 'sha256', $verifier, true ) ), '+/', '-_' ), '=' ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- PKCE requires base64url.
		return hash_equals( $issued['code_challenge'], $challenge );
	}

	/** @return array{access_token:string,token_type:string,expires_in:int}|\WP_Error */
	private static function create_grant( string $client_id, int $approver ) {
		$id            = bin2hex( random_bytes( 8 ) );
		$secret        = bin2hex( random_bytes( 32 ) );
		$grants        = self::without_expired( self::all() );
		$grants[ $id ] = array(
			'client_id'     => $client_id,
			'approver'      => $approver,
			'created'       => time(),
			'token_hash'    => self::hash( $secret ),
			'token_expires' => time() + self::TOKEN_TTL,
		);
		// The client first: a grant whose client could still expire would outlive its client.
		if ( ! Oauth_Clients::mark_connected( $client_id ) || ! update_option( self::OPTION, $grants, false ) ) {
			return new \WP_Error( 'server_error', __( 'The connection could not be saved.', 'modula-best-grid-gallery' ), array( 'status' => 500 ) );
		}
		return array(
			'access_token' => $id . '.' . $secret,
			'token_type'   => 'Bearer',
			'expires_in'   => self::TOKEN_TTL,
		);
	}

	/**
	 * Best effort by design: a failed write only leaves an older last-used date,
	 * and refusing an authenticated call over it would be worse.
	 */
	private static function record_use( string $id ): void {
		$last_used = get_option( self::LAST_USED_OPTION, array() );
		$last_used = is_array( $last_used ) ? array_intersect_key( $last_used, self::all() ) : array();
		if ( time() - (int) ( $last_used[ $id ] ?? 0 ) < self::LAST_USED_PRECISION ) {
			return;
		}
		$last_used[ $id ] = time();
		update_option( self::LAST_USED_OPTION, $last_used, false );
	}

	/**
	 * Without a refresh token yet, a grant ends with its access token.
	 *
	 * @param array<string,array{token_expires:int}> $grants Stored grants.
	 * @return array<string,array{token_expires:int}>
	 */
	private static function without_expired( array $grants ): array {
		return array_filter(
			$grants,
			static function ( $grant ) {
				return $grant['token_expires'] >= time();
			}
		);
	}

	/** @return array<string,array{client_id:string,approver:int,created:int,token_hash:string,token_expires:int}> */
	private static function all(): array {
		$grants = get_option( self::OPTION, array() );
		return is_array( $grants ) ? $grants : array();
	}

	private static function invalid_grant( string $message ): \WP_Error {
		return new \WP_Error( 'invalid_grant', $message, array( 'status' => 400 ) );
	}

	private static function hash( string $value ): string {
		return hash( 'sha256', $value );
	}
}
