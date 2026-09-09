<?php
/**
 * SigV4 request helpers for S3-compatible endpoints.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class S3_Compatible_Request
 */
final class S3_Compatible_Request {

	/**
	 * @param string $endpoint Custom endpoint URL.
	 * @param string $bucket   Bucket name.
	 * @param string $region   Region.
	 * @return array{host:string,path:string,url:string}
	 */
	public static function resolve_target( $endpoint, $bucket, $region ) {
		if ( '' !== $endpoint ) {
			$endpoint = self::normalize_endpoint( $endpoint );
			$parts    = function_exists( 'wp_parse_url' ) ? wp_parse_url( $endpoint ) : parse_url( $endpoint );
			if ( is_array( $parts ) && ! empty( $parts['host'] ) ) {
				$scheme = ! empty( $parts['scheme'] ) ? $parts['scheme'] : 'https';
				$host   = $parts['host'];
				if ( ! empty( $parts['port'] ) ) {
					$host .= ':' . $parts['port'];
				}
				$base = isset( $parts['path'] ) ? rtrim( (string) $parts['path'], '/' ) : '';
				$path = $base . '/' . rawurlencode( $bucket );
				if ( '' === $path || '/' !== $path[0] ) {
					$path = '/' . ltrim( $path, '/' );
				}
				return array(
					'host' => $host,
					'path' => $path,
					'url'  => $scheme . '://' . $host . $path,
				);
			}
		}

		if ( 'us-east-1' === $region ) {
			$host = $bucket . '.s3.amazonaws.com';
		} else {
			$host = $bucket . '.s3.' . $region . '.amazonaws.com';
		}

		return array(
			'host' => $host,
			'path' => '/',
			'url'  => 'https://' . $host . '/',
		);
	}

	/**
	 * Account-level target for ListBuckets (no bucket in host or path).
	 *
	 * Empty endpoint is AWS: s3.amazonaws.com (us-east-1) or s3.{region}.amazonaws.com.
	 *
	 * @param string $endpoint Custom endpoint URL.
	 * @param string $region   Region.
	 * @return array{host:string,path:string,url:string}
	 */
	public static function resolve_account_target( $endpoint, $region ) {
		$endpoint = trim( (string) $endpoint );
		$region   = trim( (string) $region );

		if ( '' !== $endpoint ) {
			$endpoint = self::normalize_endpoint( $endpoint );
			$parts    = function_exists( 'wp_parse_url' ) ? wp_parse_url( $endpoint ) : parse_url( $endpoint );
			if ( is_array( $parts ) && ! empty( $parts['host'] ) ) {
				$scheme = ! empty( $parts['scheme'] ) ? $parts['scheme'] : 'https';
				$host   = $parts['host'];
				if ( ! empty( $parts['port'] ) ) {
					$host .= ':' . $parts['port'];
				}
				$path = isset( $parts['path'] ) ? rtrim( (string) $parts['path'], '/' ) : '';
				if ( '' === $path ) {
					$path = '/';
				} elseif ( '/' !== $path[0] ) {
					$path = '/' . $path;
				}
				$url_path = '/' === $path ? '/' : $path . '/';
				return array(
					'host' => $host,
					'path' => $path,
					'url'  => $scheme . '://' . $host . $url_path,
				);
			}
		}

		if ( 'us-east-1' === $region ) {
			$host = 's3.amazonaws.com';
		} else {
			$host = 's3.' . $region . '.amazonaws.com';
		}

		return array(
			'host' => $host,
			'path' => '/',
			'url'  => 'https://' . $host . '/',
		);
	}

	/**
	 * @param array<string, string> $query Query pairs.
	 * @return string Canonical / URL query string.
	 */
	public static function canonical_query( array $query ) {
		$keys = array_keys( $query );
		sort( $keys );
		$pairs = array();
		foreach ( $keys as $key ) {
			$pairs[] = rawurlencode( (string) $key ) . '=' . rawurlencode( (string) $query[ $key ] );
		}
		return implode( '&', $pairs );
	}

	/**
	 * @param string                $method     HTTP method.
	 * @param string                $host       Host header value.
	 * @param string                $path       Canonical URI path.
	 * @param array<string,string> $query      Query pairs.
	 * @param string                $access_key Access key.
	 * @param string                $secret_key Secret key.
	 * @param string                $region     Region.
	 * @param string                $payload    Request body (empty for GET/HEAD).
	 * @param array<string,string> $extra_headers Extra signed headers (e.g. x-amz-acl).
	 * @return array{headers:array<string,string>,query:string}
	 */
	public static function sign( $method, $host, $path, array $query, $access_key, $secret_key, $region, $payload = '', array $extra_headers = array() ) {
		$amz_date     = gmdate( 'Ymd\THis\Z' );
		$date_stamp   = gmdate( 'Ymd' );
		$payload_hash = hash( 'sha256', (string) $payload );
		$query_string = self::canonical_query( $query );

		$canonical = array(
			'host'                 => $host,
			'x-amz-content-sha256' => $payload_hash,
			'x-amz-date'           => $amz_date,
		);
		foreach ( $extra_headers as $name => $value ) {
			$canonical[ strtolower( (string) $name ) ] = trim( (string) $value );
		}
		ksort( $canonical );

		$canonical_headers = '';
		$signed_names      = array();
		foreach ( $canonical as $name => $value ) {
			$canonical_headers .= $name . ':' . $value . "\n";
			$signed_names[]     = $name;
		}
		$signed_headers    = implode( ';', $signed_names );
		$canonical_request = strtoupper( (string) $method ) . "\n{$path}\n{$query_string}\n{$canonical_headers}\n{$signed_headers}\n{$payload_hash}";

		$algorithm        = 'AWS4-HMAC-SHA256';
		$credential_scope = "{$date_stamp}/{$region}/s3/aws4_request";
		$string_to_sign   = "{$algorithm}\n{$amz_date}\n{$credential_scope}\n" . hash( 'sha256', $canonical_request );
		$signing_key      = self::signing_key( $secret_key, $date_stamp, $region, 's3' );
		$signature        = hash_hmac( 'sha256', $string_to_sign, $signing_key );
		$authorization    = "{$algorithm} Credential={$access_key}/{$credential_scope}, SignedHeaders={$signed_headers}, Signature={$signature}";

		$headers = array(
			'Host'                 => $host,
			'X-Amz-Content-Sha256' => $payload_hash,
			'X-Amz-Date'           => $amz_date,
			'Authorization'        => $authorization,
		);
		foreach ( $extra_headers as $name => $value ) {
			$headers[ (string) $name ] = (string) $value;
		}

		return array(
			'headers' => $headers,
			'query'   => $query_string,
		);
	}

	/**
	 * Public-read object URL for an ingested key (no signing).
	 *
	 * @param array  $connection Connection fields.
	 * @param string $key        Object key.
	 * @return string Empty when bucket/key missing.
	 */
	public static function public_object_url( array $connection, $key ) {
		$key      = ltrim( str_replace( '\\', '/', (string) $key ), '/' );
		$endpoint = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region   = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$bucket   = isset( $connection['bucket'] ) ? trim( (string) $connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $key ) {
			return '';
		}

		$target    = self::resolve_target( $endpoint, $bucket, $region );
		$encoded   = implode(
			'/',
			array_map(
				'rawurlencode',
				explode( '/', $key )
			)
		);
		$base_path = rtrim( (string) $target['path'], '/' );
		if ( '/' === $base_path || '' === $base_path ) {
			$path = '/' . $encoded;
		} else {
			$path = $base_path . '/' . $encoded;
		}

		$parts  = function_exists( 'wp_parse_url' ) ? wp_parse_url( $target['url'] ) : parse_url( $target['url'] );
		$scheme = is_array( $parts ) && ! empty( $parts['scheme'] ) ? $parts['scheme'] : 'https';

		return $scheme . '://' . $target['host'] . $path;
	}

	/**
	 * Ensure custom endpoints parse as URLs (hosts often omit the scheme).
	 *
	 * @param string $endpoint Endpoint.
	 * @return string
	 */
	public static function normalize_endpoint( $endpoint ) {
		$endpoint = trim( (string) $endpoint );
		if ( '' === $endpoint ) {
			return '';
		}
		if ( ! preg_match( '#^[a-z][a-z0-9+.-]*://#i', $endpoint ) ) {
			return 'https://' . $endpoint;
		}
		return $endpoint;
	}

	/**
	 * @param string $secret     Secret key.
	 * @param string $date_stamp YYYYMMDD.
	 * @param string $region     Region.
	 * @param string $service    Service name.
	 * @return string
	 */
	private static function signing_key( $secret, $date_stamp, $region, $service ) {
		$k_date    = hash_hmac( 'sha256', $date_stamp, 'AWS4' . $secret, true );
		$k_region  = hash_hmac( 'sha256', $region, $k_date, true );
		$k_service = hash_hmac( 'sha256', $service, $k_region, true );
		return hash_hmac( 'sha256', 'aws4_request', $k_service, true );
	}
}
