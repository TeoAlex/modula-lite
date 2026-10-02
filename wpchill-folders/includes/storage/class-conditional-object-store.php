<?php
/** Conditional remote effects for queued transfers; no unsafe unconditional fallback. */
namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;
final class Conditional_Object_Store implements Object_Store {
	private $expected;
	public function __construct( array $expected ) {
		$this->expected = $expected; }
	public static function identity( array $connection, string $key ) {
		$response = self::request( $connection, $key, 'HEAD' );
		if ( is_wp_error( $response ) ) {
			return $response; }
		$status = (int) wp_remote_retrieve_response_code( $response );
		if ( 404 === $status ) {
			return array(
				'exists' => false,
				'etag'   => '',
			); }
		$etag = (string) wp_remote_retrieve_header( $response, 'etag' );
		return 200 === $status && '' !== $etag ? array(
			'exists' => true,
			'etag'   => $etag,
		) : new \WP_Error( 'remote_identity_unconfirmed', 'Remote object identity could not be confirmed.' );
	}
	public function put( array $connection, $key, $body, $content_type = '' ) {
		$headers = array(
			'if-none-match' => '*',
			'x-amz-acl'     => 'public-read',
		);
		if ( $content_type ) {
			$headers['content-type'] = $content_type; }
		$response = self::request( $connection, $key, 'PUT', $headers, $body );
		if ( ! is_wp_error( $response ) && false !== strpos( wp_remote_retrieve_body( $response ), 'AccessControlListNotSupported' ) ) {
			unset( $headers['x-amz-acl'] );
			$response = self::request( $connection, $key, 'PUT', $headers, $body );
		}
		return $this->confirmed( $response );
	}
	public function get( array $connection, $key ) {
		$response = self::request( $connection, $key, 'GET', $this->match( $key ) );
		$this->confirmed( $response );
		return wp_remote_retrieve_body( $response );
	}
	public function delete( array $connection, $key ) {
		if ( isset( $this->expected[ $key ] ) && ! $this->expected[ $key ]['exists'] ) {
			return true; }
		return $this->confirmed( self::request( $connection, $key, 'DELETE', $this->match( $key ) ) );
	}
	private function match( string $key ): array {
		if ( empty( $this->expected[ $key ]['exists'] ) || empty( $this->expected[ $key ]['etag'] ) ) {
			throw new \RuntimeException( 'Remote identity missing.' ); }
		return array( 'if-match' => $this->expected[ $key ]['etag'] );
	}
	private function confirmed( $response ): bool {
		if ( is_wp_error( $response ) ) {
			throw new \RuntimeException( 'Remote effect unconfirmed.' ); }
		$status = (int) wp_remote_retrieve_response_code( $response );
		if ( 412 === $status || 409 === $status ) {
			throw new \DomainException( 'remote_revision_conflict' ); }
		if ( $status < 200 || $status >= 300 ) {
			throw new \RuntimeException( 'Conditional remote effect unconfirmed.' ); }
		return true;
	}
	private static function request( array $connection, string $key, string $method, array $headers = array(), string $body = '' ) {
		$url   = S3_Compatible_Request::public_object_url( $connection, $key );
		$parts = wp_parse_url( $url );
		if ( ! $parts || empty( $parts['host'] ) || empty( $parts['path'] ) ) {
			return new \WP_Error( 'remote_identity_unconfirmed', 'Remote object unavailable.' ); }
		$host   = $parts['host'] . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' );
		$signed = S3_Compatible_Request::sign( $method, $host, $parts['path'], array(), $connection['access_key'], $connection['secret_key'], $connection['region'], $body, $headers );
		return wp_remote_request(
			$url,
			array(
				'method'      => $method,
				'timeout'     => 60,
				'redirection' => 0,
				'headers'     => $signed['headers'],
				'body'        => $body,
			)
		);
	}
}
