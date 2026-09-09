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

		$target = S3_Compatible_Request::resolve_target( $endpoint, $bucket, $region );
		$signed = S3_Compatible_Request::sign(
			'HEAD',
			$target['host'],
			$target['path'],
			array(),
			$access_key,
			$secret_key,
			$region
		);

		$response = wp_remote_request(
			$target['url'],
			array(
				'method'  => 'HEAD',
				'timeout' => 15,
				'headers' => $signed['headers'],
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_connection_test_failed', $response->get_error_message() );
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( $code >= 200 && $code < 300 ) {
			$opened = S3_Compatible_Public_Read::apply( $connection );
			if ( $this->is_apply_error( $opened ) && '' === $endpoint ) {
				return $opened;
			}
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
	 * @param mixed $value Apply result.
	 * @return bool
	 */
	private function is_apply_error( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return true;
		}
		return is_array( $value ) && isset( $value['code'], $value['message'] );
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
