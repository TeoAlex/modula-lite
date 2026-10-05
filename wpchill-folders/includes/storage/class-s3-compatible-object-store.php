<?php
/**
 * S3-compatible PutObject via WordPress HTTP API (SigV4).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class S3_Compatible_Object_Store
 */
final class S3_Compatible_Object_Store implements Object_Store {

	/**
	 * Read a bounded, conditionally fetched object snapshot without publishing it.
	 * ETags are opaque validators, never assumed to be content checksums.
	 */
	public function read_snapshot( array $connection, string $key, int $max_bytes ) {
		$url   = S3_Compatible_Request::public_object_url( $connection, $key );
		$parts = wp_parse_url( $url );
		if ( ! $parts || empty( $parts['host'] ) || empty( $parts['path'] ) || $max_bytes < 1 ) {
			return new \WP_Error( 'storage_unavailable', 'Storage image unavailable.' );
		}
		foreach ( array( 'access_key', 'secret_key', 'region', 'bucket' ) as $field ) {
			if ( empty( $connection[ $field ] ) ) {
				return new \WP_Error( 'storage_unavailable', 'Storage image unavailable.' );
			}
		}
		$host    = $parts['host'] . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' );
		$request = static function ( $method, $headers = array() ) use ( $connection, $url, $parts, $host, $max_bytes ) {
			$signed = S3_Compatible_Request::sign( $method, $host, $parts['path'], array(), $connection['access_key'], $connection['secret_key'], $connection['region'], '', $headers );
			return wp_remote_request(
				$url,
				array(
					'method'              => $method,
					'headers'             => $signed['headers'],
					'timeout'             => 15,
					'redirection'         => 0,
					'limit_response_size' => 'HEAD' === $method ? 1024 : $max_bytes + 1,
					'decompress'          => false,
				)
			);
		};
		$head = $request( 'HEAD' );
		if ( is_wp_error( $head ) || 200 !== (int) wp_remote_retrieve_response_code( $head ) ) {
			return new \WP_Error( 'storage_unavailable', 'Storage object missing, denied or timed out.' );
		}
		$length = (string) wp_remote_retrieve_header( $head, 'content-length' );
		$etag   = (string) wp_remote_retrieve_header( $head, 'etag' );
		if ( ! ctype_digit( $length ) || '' === $etag || ! preg_match( '/^"[^"\r\n]+"$/D', $etag ) ) {
			return new \WP_Error( 'storage_unverifiable', 'Storage source has no verifiable size or strong validator.' );
		}
		if ( (float) $length > $max_bytes ) {
			return new \WP_Error( 'storage_over_limit', 'Storage image exceeds the source byte limit.' );
		}
		$get = $request( 'GET', array( 'If-Match' => $etag ) );
		if ( is_wp_error( $get ) ) {
			return new \WP_Error( 'storage_unavailable', 'Storage image read failed or timed out.' );
		}
		if ( 412 === (int) wp_remote_retrieve_response_code( $get ) ) {
			return new \WP_Error( 'storage_conflict', 'Storage image changed during inspection.' );
		}
		if ( 200 !== (int) wp_remote_retrieve_response_code( $get ) ) {
			return new \WP_Error( 'storage_unavailable', 'Storage image read was refused.' );
		}
		$bytes = wp_remote_retrieve_body( $get );
		if ( strlen( $bytes ) > $max_bytes ) {
			return new \WP_Error( 'storage_over_limit', 'Storage image exceeds the source byte limit.' );
		}
		if ( strlen( $bytes ) !== (int) $length || $etag !== (string) wp_remote_retrieve_header( $get, 'etag' ) ) {
			return new \WP_Error( 'storage_conflict', 'Storage image changed or was truncated during inspection.' );
		}
		return array( 'bytes' => $bytes, 'etag' => $etag );
	}

	/** Verify a remote object without downloading or changing its bytes. */
	public function head( array $connection, string $key ) {
		$url = S3_Compatible_Request::public_object_url( $connection, $key );
		$parts = wp_parse_url( $url );
		if ( ! $parts || empty( $parts['host'] ) || empty( $parts['path'] ) ) { return new \WP_Error( 'storage_head_failed', 'Remote object unavailable.' ); }
		$host = $parts['host'] . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' );
		$signed = S3_Compatible_Request::sign( 'HEAD', $host, $parts['path'], array(), $connection['access_key'], $connection['secret_key'], $connection['region'] );
		$response = wp_remote_request( $url, array( 'method' => 'HEAD', 'timeout' => 20, 'redirection' => 0, 'headers' => $signed['headers'] ) );
		return ! is_wp_error( $response ) && 200 === (int) wp_remote_retrieve_response_code( $response ) ? true : new \WP_Error( 'storage_head_failed', 'Remote object unavailable.' );
	}

	/**
	 * {@inheritdoc}
	 */
	public function put( array $connection, $key, $body, $content_type = '' ) {
		$key        = ltrim( str_replace( '\\', '/', (string) $key ), '/' );
		$endpoint   = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region     = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$access_key = isset( $connection['access_key'] ) ? (string) $connection['access_key'] : '';
		$secret_key = isset( $connection['secret_key'] ) ? (string) $connection['secret_key'] : '';
		$bucket     = isset( $connection['bucket'] ) ? trim( (string) $connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $region || '' === $access_key || '' === $secret_key || '' === $key ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'Missing connection fields for transfer.', 'wpchill-folders' ) );
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return $this->error( 'wpchill_folders_transfer_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$url = S3_Compatible_Request::public_object_url(
			array(
				'endpoint' => $endpoint,
				'region'   => $region,
				'bucket'   => $bucket,
			),
			$key
		);
		if ( '' === $url ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'Could not build the object URL.', 'wpchill-folders' ) );
		}

		$parts = function_exists( 'wp_parse_url' ) ? wp_parse_url( $url ) : parse_url( $url );
		if ( ! is_array( $parts ) || empty( $parts['host'] ) || empty( $parts['path'] ) ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'Could not build the object URL.', 'wpchill-folders' ) );
		}

		$host = (string) $parts['host'];
		if ( ! empty( $parts['port'] ) ) {
			$host .= ':' . $parts['port'];
		}

		$signed = S3_Compatible_Request::sign(
			'PUT',
			$host,
			(string) $parts['path'],
			array(),
			$access_key,
			$secret_key,
			$region,
			(string) $body,
			array(
				'x-amz-acl' => 'public-read',
			)
		);

		$headers = $signed['headers'];
		if ( '' !== $content_type ) {
			$headers['Content-Type'] = (string) $content_type;
		}

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'PUT',
				'timeout' => 60,
				'headers' => $headers,
				'body'    => (string) $body,
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_transfer_failed', $response->get_error_message() );
		}

		$code = function_exists( 'wp_remote_retrieve_response_code' )
			? (int) wp_remote_retrieve_response_code( $response )
			: 0;
		if ( $code >= 200 && $code < 300 ) {
			return true;
		}

		$body_text = function_exists( 'wp_remote_retrieve_body' ) ? (string) wp_remote_retrieve_body( $response ) : '';
		if ( $code >= 400 && $code < 500 && false !== stripos( $body_text, 'AccessControlListNotSupported' ) ) {
			return $this->put_without_acl(
				$url,
				$host,
				(string) $parts['path'],
				$access_key,
				$secret_key,
				$region,
				(string) $body,
				(string) $content_type
			);
		}

		$message = function_exists( 'wp_remote_retrieve_response_message' )
			? (string) wp_remote_retrieve_response_message( $response )
			: '';
		if ( '' === $message ) {
			$message = sprintf(
				/* translators: %d: HTTP status code */
				__( 'Object upload failed with HTTP %d', 'wpchill-folders' ),
				$code
			);
		}

		return $this->error( 'wpchill_folders_transfer_failed', $message );
	}

	/**
	 * {@inheritdoc}
	 */
	public function get( array $connection, $key ) {
		$key        = ltrim( str_replace( '\\', '/', (string) $key ), '/' );
		$endpoint   = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region     = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$access_key = isset( $connection['access_key'] ) ? (string) $connection['access_key'] : '';
		$secret_key = isset( $connection['secret_key'] ) ? (string) $connection['secret_key'] : '';
		$bucket     = isset( $connection['bucket'] ) ? trim( (string) $connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $region || '' === $access_key || '' === $secret_key || '' === $key ) {
			return $this->error( 'wpchill_folders_onload_invalid', __( 'Missing connection fields for download.', 'wpchill-folders' ) );
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return $this->error( 'wpchill_folders_onload_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$url = S3_Compatible_Request::public_object_url(
			array(
				'endpoint' => $endpoint,
				'region'   => $region,
				'bucket'   => $bucket,
			),
			$key
		);
		if ( '' === $url ) {
			return $this->error( 'wpchill_folders_onload_invalid', __( 'Could not build the object URL.', 'wpchill-folders' ) );
		}

		$parts = function_exists( 'wp_parse_url' ) ? wp_parse_url( $url ) : parse_url( $url );
		if ( ! is_array( $parts ) || empty( $parts['host'] ) || empty( $parts['path'] ) ) {
			return $this->error( 'wpchill_folders_onload_invalid', __( 'Could not build the object URL.', 'wpchill-folders' ) );
		}

		$host = (string) $parts['host'];
		if ( ! empty( $parts['port'] ) ) {
			$host .= ':' . $parts['port'];
		}

		$signed = S3_Compatible_Request::sign(
			'GET',
			$host,
			(string) $parts['path'],
			array(),
			$access_key,
			$secret_key,
			$region
		);

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'GET',
				'timeout' => 60,
				'headers' => $signed['headers'],
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_onload_failed', $response->get_error_message() );
		}

		$code = function_exists( 'wp_remote_retrieve_response_code' )
			? (int) wp_remote_retrieve_response_code( $response )
			: 0;
		if ( $code >= 200 && $code < 300 ) {
			$body = function_exists( 'wp_remote_retrieve_body' )
				? (string) wp_remote_retrieve_body( $response )
				: '';
			return $body;
		}

		$message = function_exists( 'wp_remote_retrieve_response_message' )
			? (string) wp_remote_retrieve_response_message( $response )
			: '';
		if ( '' === $message ) {
			$message = sprintf(
				/* translators: %d: HTTP status code */
				__( 'Object download failed with HTTP %d', 'wpchill-folders' ),
				$code
			);
		}

		return $this->error( 'wpchill_folders_onload_failed', $message );
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( array $connection, $key ) {
		$key        = ltrim( str_replace( '\\', '/', (string) $key ), '/' );
		$endpoint   = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region     = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$access_key = isset( $connection['access_key'] ) ? (string) $connection['access_key'] : '';
		$secret_key = isset( $connection['secret_key'] ) ? (string) $connection['secret_key'] : '';
		$bucket     = isset( $connection['bucket'] ) ? trim( (string) $connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $region || '' === $access_key || '' === $secret_key || '' === $key ) {
			return $this->error( 'wpchill_folders_cloud_delete_invalid', __( 'Missing connection fields for delete.', 'wpchill-folders' ) );
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return $this->error( 'wpchill_folders_cloud_delete_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$url = S3_Compatible_Request::public_object_url(
			array(
				'endpoint' => $endpoint,
				'region'   => $region,
				'bucket'   => $bucket,
			),
			$key
		);
		if ( '' === $url ) {
			return $this->error( 'wpchill_folders_cloud_delete_invalid', __( 'Could not build the object URL.', 'wpchill-folders' ) );
		}

		$parts = function_exists( 'wp_parse_url' ) ? wp_parse_url( $url ) : parse_url( $url );
		if ( ! is_array( $parts ) || empty( $parts['host'] ) || empty( $parts['path'] ) ) {
			return $this->error( 'wpchill_folders_cloud_delete_invalid', __( 'Could not build the object URL.', 'wpchill-folders' ) );
		}

		$host = (string) $parts['host'];
		if ( ! empty( $parts['port'] ) ) {
			$host .= ':' . $parts['port'];
		}

		$signed = S3_Compatible_Request::sign(
			'DELETE',
			$host,
			(string) $parts['path'],
			array(),
			$access_key,
			$secret_key,
			$region
		);

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'DELETE',
				'timeout' => 30,
				'headers' => $signed['headers'],
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_cloud_delete_failed', $response->get_error_message() );
		}

		$code = function_exists( 'wp_remote_retrieve_response_code' )
			? (int) wp_remote_retrieve_response_code( $response )
			: 0;
		if ( ( $code >= 200 && $code < 300 ) || 404 === $code ) {
			return true;
		}

		$message = function_exists( 'wp_remote_retrieve_response_message' )
			? (string) wp_remote_retrieve_response_message( $response )
			: '';
		if ( '' === $message ) {
			$message = sprintf(
				/* translators: %d: HTTP status code */
				__( 'Object delete failed with HTTP %d', 'wpchill-folders' ),
				$code
			);
		}

		return $this->error( 'wpchill_folders_cloud_delete_failed', $message );
	}

	/**
	 * Retry PutObject without ACL when the bucket uses Object Ownership (ACLs disabled).
	 *
	 * @param string $url          Object URL.
	 * @param string $host         Host.
	 * @param string $path         Canonical path.
	 * @param string $access_key   Access key.
	 * @param string $secret_key   Secret key.
	 * @param string $region       Region.
	 * @param string $body         Object body.
	 * @param string $content_type Content type.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	private function put_without_acl( $url, $host, $path, $access_key, $secret_key, $region, $body, $content_type ) {
		$signed = S3_Compatible_Request::sign(
			'PUT',
			$host,
			$path,
			array(),
			$access_key,
			$secret_key,
			$region,
			$body
		);

		$headers = $signed['headers'];
		if ( '' !== $content_type ) {
			$headers['Content-Type'] = $content_type;
		}

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'PUT',
				'timeout' => 60,
				'headers' => $headers,
				'body'    => $body,
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_transfer_failed', $response->get_error_message() );
		}

		$code = function_exists( 'wp_remote_retrieve_response_code' )
			? (int) wp_remote_retrieve_response_code( $response )
			: 0;
		if ( $code >= 200 && $code < 300 ) {
			return true;
		}

		$message = function_exists( 'wp_remote_retrieve_response_message' )
			? (string) wp_remote_retrieve_response_message( $response )
			: '';
		if ( '' === $message ) {
			$message = sprintf(
				/* translators: %d: HTTP status code */
				__( 'Object upload failed with HTTP %d', 'wpchill-folders' ),
				$code
			);
		}

		return $this->error( 'wpchill_folders_transfer_failed', $message );
	}

	/**
	 * @param string $code    Code.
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
