<?php
/**
 * Make a bucket anonymously readable so public object URLs work in the browser.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class S3_Compatible_Public_Read
 */
final class S3_Compatible_Public_Read {

	/**
	 * Turn off Block Public Access and allow s3:GetObject for everyone.
	 *
	 * @param array $connection Connection fields including bucket.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public static function apply( array $connection ) {
		$endpoint   = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region     = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$access_key = isset( $connection['access_key'] ) ? (string) $connection['access_key'] : '';
		$secret_key = isset( $connection['secret_key'] ) ? (string) $connection['secret_key'] : '';
		$bucket     = isset( $connection['bucket'] ) ? trim( (string) $connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $region || '' === $access_key || '' === $secret_key ) {
			return self::error( 'wpchill_folders_connection_invalid', __( 'Missing connection fields.', 'wpchill-folders' ) );
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return self::error( 'wpchill_folders_public_read_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$block = self::put_public_access_block( $endpoint, $bucket, $region, $access_key, $secret_key );
		if ( self::is_error( $block ) && ! self::is_unsupported( $block ) ) {
			return $block;
		}

		$policy = self::put_public_get_policy( $endpoint, $bucket, $region, $access_key, $secret_key );
		if ( self::is_error( $policy ) && ! self::is_unsupported( $policy ) ) {
			return $policy;
		}

		return true;
	}

	/**
	 * @param string $endpoint   Endpoint.
	 * @param string $bucket     Bucket.
	 * @param string $region     Region.
	 * @param string $access_key Access key.
	 * @param string $secret_key Secret key.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	private static function put_public_access_block( $endpoint, $bucket, $region, $access_key, $secret_key ) {
		$payload = '<PublicAccessBlockConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><BlockPublicAcls>false</BlockPublicAcls><IgnorePublicAcls>false</IgnorePublicAcls><BlockPublicPolicy>false</BlockPublicPolicy><RestrictPublicBuckets>false</RestrictPublicBuckets></PublicAccessBlockConfiguration>';

		return self::signed_put(
			$endpoint,
			$bucket,
			$region,
			$access_key,
			$secret_key,
			array( 'publicAccessBlock' => '' ),
			$payload,
			array( 'Content-Type' => 'application/xml' )
		);
	}

	/**
	 * @param string $endpoint   Endpoint.
	 * @param string $bucket     Bucket.
	 * @param string $region     Region.
	 * @param string $access_key Access key.
	 * @param string $secret_key Secret key.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	private static function put_public_get_policy( $endpoint, $bucket, $region, $access_key, $secret_key ) {
		$policy = array(
			'Version'   => '2012-10-17',
			'Statement' => array(
				array(
					'Sid'       => 'WpchillFoldersPublicRead',
					'Effect'    => 'Allow',
					'Principal' => '*',
					'Action'    => 's3:GetObject',
					'Resource'  => 'arn:aws:s3:::' . $bucket . '/*',
				),
			),
		);
		if ( function_exists( 'wp_json_encode' ) ) {
			$payload = wp_json_encode( $policy );
		} else {
			$payload = json_encode( $policy );
		}
		if ( ! is_string( $payload ) || '' === $payload ) {
			$payload = '{"Version":"2012-10-17","Statement":[{"Sid":"WpchillFoldersPublicRead","Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::' . $bucket . '/*"}]}';
		}

		return self::signed_put(
			$endpoint,
			$bucket,
			$region,
			$access_key,
			$secret_key,
			array( 'policy' => '' ),
			$payload,
			array( 'Content-Type' => 'application/json' )
		);
	}

	/**
	 * @param string               $endpoint      Endpoint.
	 * @param string               $bucket        Bucket.
	 * @param string               $region        Region.
	 * @param string               $access_key    Access key.
	 * @param string               $secret_key    Secret key.
	 * @param array<string,string> $query         Query.
	 * @param string               $payload       Body.
	 * @param array<string,string> $extra_headers Extra signed headers.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	private static function signed_put( $endpoint, $bucket, $region, $access_key, $secret_key, array $query, $payload, array $extra_headers ) {
		$target = S3_Compatible_Request::resolve_target( $endpoint, $bucket, $region );
		$signed = S3_Compatible_Request::sign(
			'PUT',
			$target['host'],
			$target['path'],
			$query,
			$access_key,
			$secret_key,
			$region,
			$payload,
			$extra_headers
		);

		$url = $target['url'];
		if ( '' !== $signed['query'] ) {
			$url .= ( false === strpos( $url, '?' ) ? '?' : '&' ) . $signed['query'];
		}

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'PUT',
				'timeout' => 20,
				'headers' => $signed['headers'],
				'body'    => $payload,
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return self::error( 'wpchill_folders_public_read_failed', $response->get_error_message() );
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
				__( 'Public-read request failed with HTTP %d', 'wpchill-folders' ),
				$code
			);
		}

		return self::error( 'wpchill_folders_public_read_failed', $message, $code );
	}

	/**
	 * Provider does not implement Block Public Access / bucket policy (MinIO, some R2).
	 *
	 * @param mixed $error Error.
	 * @return bool
	 */
	private static function is_unsupported( $error ) {
		$code = 0;
		if ( is_object( $error ) && method_exists( $error, 'get_error_data' ) ) {
			$data = $error->get_error_data();
			$code = is_array( $data ) && isset( $data['status'] ) ? (int) $data['status'] : 0;
		} elseif ( is_array( $error ) && isset( $error['status'] ) ) {
			$code = (int) $error['status'];
		}

		return in_array( $code, array( 404, 405, 501 ), true );
	}

	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	private static function is_error( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return true;
		}
		return is_array( $value ) && isset( $value['code'], $value['message'] );
	}

	/**
	 * @param string $code    Code.
	 * @param string $message Message.
	 * @param int    $status  HTTP status.
	 * @return \WP_Error|array{code:string,message:string,status:int}
	 */
	private static function error( $code, $message, $status = 0 ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message, array( 'status' => (int) $status ) );
		}
		return array(
			'code'    => $code,
			'message' => $message,
			'status'  => (int) $status,
		);
	}
}
