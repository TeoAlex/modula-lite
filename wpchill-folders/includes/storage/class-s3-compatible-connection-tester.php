<?php
/**
 * S3-compatible HeadBucket probe via WordPress HTTP API (SigV4).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class S3_Compatible_Connection_Tester
 */
final class S3_Compatible_Connection_Tester implements Connection_Tester {

	/**
	 * {@inheritdoc}
	 */
	public function test( array $connection ) {
		$endpoint   = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region     = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$access_key = isset( $connection['access_key'] ) ? (string) $connection['access_key'] : '';
		$secret_key = isset( $connection['secret_key'] ) ? (string) $connection['secret_key'] : '';
		$bucket     = isset( $connection['bucket'] ) ? trim( (string) $connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $region || '' === $access_key || '' === $secret_key ) {
			return $this->error( 'wpchill_folders_connection_invalid', __( 'Missing connection fields for test.', 'wpchill-folders' ) );
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return $this->error( 'wpchill_folders_connection_test_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$target = $this->resolve_target( $endpoint, $bucket, $region );
		$host   = $target['host'];
		$path   = $target['path'];
		$url    = $target['url'];

		$amz_date     = gmdate( 'Ymd\THis\Z' );
		$date_stamp   = gmdate( 'Ymd' );
		$payload_hash = hash( 'sha256', '' );

		$canonical_headers = "host:{$host}\n" . "x-amz-content-sha256:{$payload_hash}\n" . "x-amz-date:{$amz_date}\n";
		$signed_headers    = 'host;x-amz-content-sha256;x-amz-date';
		$canonical_request = "HEAD\n{$path}\n\n{$canonical_headers}\n{$signed_headers}\n{$payload_hash}";

		$algorithm = 'AWS4-HMAC-SHA256';
		$credential_scope = "{$date_stamp}/{$region}/s3/aws4_request";
		$string_to_sign   = "{$algorithm}\n{$amz_date}\n{$credential_scope}\n" . hash( 'sha256', $canonical_request );
		$signing_key      = $this->signing_key( $secret_key, $date_stamp, $region, 's3' );
		$signature        = hash_hmac( 'sha256', $string_to_sign, $signing_key );
		$authorization    = "{$algorithm} Credential={$access_key}/{$credential_scope}, SignedHeaders={$signed_headers}, Signature={$signature}";

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'HEAD',
				'timeout' => 15,
				'headers' => array(
					'Host'                 => $host,
					'X-Amz-Content-Sha256' => $payload_hash,
					'X-Amz-Date'           => $amz_date,
					'Authorization'        => $authorization,
				),
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_connection_test_failed', $response->get_error_message() );
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( $code >= 200 && $code < 300 ) {
			return true;
		}

		$message = wp_remote_retrieve_response_message( $response );
		if ( '' === $message ) {
			$message = sprintf(
				/* translators: %d: HTTP status code */
				__( 'Connection test failed with HTTP %d', 'wpchill-folders' ),
				$code
			);
		}

		return $this->error( 'wpchill_folders_connection_test_failed', $message );
	}

	/**
	 * @param string $endpoint Custom endpoint URL.
	 * @param string $bucket   Bucket name.
	 * @param string $region   Region.
	 * @return array{host:string,path:string,url:string}
	 */
	private function resolve_target( $endpoint, $bucket, $region ) {
		if ( '' !== $endpoint ) {
			$endpoint = $this->normalize_endpoint( $endpoint );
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
	 * Ensure custom endpoints parse as URLs (hosts often omit the scheme).
	 *
	 * @param string $endpoint Endpoint.
	 * @return string
	 */
	private function normalize_endpoint( $endpoint ) {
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
	private function signing_key( $secret, $date_stamp, $region, $service ) {
		$k_date    = hash_hmac( 'sha256', $date_stamp, 'AWS4' . $secret, true );
		$k_region  = hash_hmac( 'sha256', $region, $k_date, true );
		$k_service = hash_hmac( 'sha256', $service, $k_region, true );
		return hash_hmac( 'sha256', 'aws4_request', $k_service, true );
	}

	/**
	 * @param string $code    Error code.
	 * @param string $message Message.
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private function error( $code, $message ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message );
		}
		return array(
			'code'    => $code,
			'message' => $message,
		);
	}
}
