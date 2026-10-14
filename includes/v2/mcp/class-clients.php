<?php
/** The MCP clients a Direct MCP connection can be made for: one owner for ids, labels and configs. */
namespace Modula\V2\Mcp;

defined( 'ABSPATH' ) || exit;

final class Clients {
	public const CLAUDE_CODE = 'claude-code';

	/**
	 * Client id => label and config builder. Adding a client adds a row here.
	 *
	 * @return array<string,array{label:string,config:callable}>
	 */
	private static function definitions(): array {
		return array(
			self::CLAUDE_CODE => array(
				'label'  => __( 'Claude Code', 'modula-best-grid-gallery' ),
				'config' => array( self::class, 'claude_code' ),
			),
		);
	}

	/** @return array<int,array{id:string,label:string}> */
	public static function options(): array {
		$options = array();
		foreach ( self::definitions() as $id => $definition ) {
			$options[] = array(
				'id'    => $id,
				'label' => $definition['label'],
			);
		}
		return $options;
	}

	/** @return string[] */
	public static function ids(): array {
		return array_keys( self::definitions() );
	}

	public static function exists( string $client ): bool {
		return isset( self::definitions()[ $client ] );
	}

	public static function label( string $client ): string {
		return self::definitions()[ $client ]['label'] ?? $client;
	}

	/**
	 * The native config for a known client.
	 *
	 * `locations` lists where the config goes, per platform; a command has none.
	 *
	 * @param string                                             $client     Known client id.
	 * @param array{endpoint:string,username:string,password:string} $credential Connection credential.
	 * @return array{format:string,content:string,locations:array<string,string>}
	 */
	public static function config( string $client, array $credential ): array {
		return call_user_func( self::definitions()[ $client ]['config'], $credential );
	}

	/**
	 * A `claude mcp add` command for the HTTP transport with a Basic Authorization header.
	 *
	 * @param array{endpoint:string,username:string,password:string} $credential Connection credential.
	 * @return array{format:string,content:string,locations:array<string,string>}
	 */
	public static function claude_code( array $credential ): array {
		// Double quotes work in POSIX shells, PowerShell and cmd. Connections::site_unmet() refuses
		// endpoints a shell would expand; base64 never contains such characters.
		return array(
			'format'    => 'shell',
			'content'   => sprintf(
				'claude mcp add --transport http %s "%s" --header "Authorization: %s"',
				self::server_name(),
				$credential['endpoint'],
				self::authorization( $credential )
			),
			'locations' => array(),
		);
	}

	/** `modula-<site host>`, so several sites can coexist in one client. */
	public static function server_name(): string {
		$host = (string) wp_parse_url( home_url(), PHP_URL_HOST );
		$slug = trim( preg_replace( '/[^a-z0-9]+/', '-', strtolower( $host ) ), '-' );
		return 'modula-' . ( '' === $slug ? 'site' : $slug );
	}

	/** @param array{username:string,password:string} $credential */
	private static function authorization( array $credential ): string {
		return 'Basic ' . base64_encode( $credential['username'] . ':' . $credential['password'] ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- HTTP Basic authentication header.
	}
}
