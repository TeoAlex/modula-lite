<?php
/**
 * S3-compatible ListBuckets / CreateBucket via WordPress HTTP API (SigV4).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class S3_Compatible_Bucket_Catalog
 */
final class S3_Compatible_Bucket_Catalog implements Bucket_Catalog {

	/**
	 * {@inheritdoc}
	 */
	public function list_buckets( array $connection ) {
		$parsed = $this->credentials( $connection );
		if ( $this->is_error( $parsed ) ) {
			return $parsed;
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return $this->error( 'wpchill_folders_list_buckets_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$target = S3_Compatible_Request::resolve_account_target( $parsed['endpoint'], $parsed['region'] );
		$signed = S3_Compatible_Request::sign(
			'GET',
			$target['host'],
			$target['path'],
			array(),
			$parsed['access_key'],
			$parsed['secret_key'],
			$parsed['region']
		);

		$url = $target['url'];
		if ( '' !== $signed['query'] ) {
			$url .= ( false === strpos( $url, '?' ) ? '?' : '&' ) . $signed['query'];
		}

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'GET',
				'timeout' => 20,
				'headers' => $signed['headers'],
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_list_buckets_failed', $response->get_error_message() );
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( $code < 200 || $code >= 300 ) {
			return $this->error( 'wpchill_folders_list_buckets_failed', $this->response_message( $response, $code ) );
		}

		$body  = function_exists( 'wp_remote_retrieve_body' ) ? wp_remote_retrieve_body( $response ) : '';
		$names = $this->names_from_list_xml( $body );
		if ( false === $names ) {
			return $this->error( 'wpchill_folders_list_buckets_failed', __( 'Could not read the bucket list.', 'wpchill-folders' ) );
		}

		return $names;
	}

	/**
	 * {@inheritdoc}
	 */
	public function create_bucket( array $connection, $name ) {
		$name = sanitize_text_field( (string) $name );
		if ( '' === $name ) {
			return $this->error( 'wpchill_folders_create_bucket_invalid', __( 'Bucket name is required.', 'wpchill-folders' ) );
		}

		$parsed = $this->credentials( $connection );
		if ( $this->is_error( $parsed ) ) {
			return $parsed;
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return $this->error( 'wpchill_folders_create_bucket_unavailable', __( 'HTTP API unavailable.', 'wpchill-folders' ) );
		}

		$target  = S3_Compatible_Request::resolve_target( $parsed['endpoint'], $name, $parsed['region'] );
		$payload = '';
		if ( '' === $parsed['endpoint'] && 'us-east-1' !== $parsed['region'] ) {
			$payload = '<CreateBucketConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><LocationConstraint>' . $this->xml_text( $parsed['region'] ) . '</LocationConstraint></CreateBucketConfiguration>';
		}

		$signed = S3_Compatible_Request::sign(
			'PUT',
			$target['host'],
			$target['path'],
			array(),
			$parsed['access_key'],
			$parsed['secret_key'],
			$parsed['region'],
			$payload
		);

		$headers = $signed['headers'];
		if ( '' !== $payload ) {
			$headers['Content-Type'] = 'application/xml';
		}

		$url = $target['url'];
		if ( '' !== $signed['query'] ) {
			$url .= ( false === strpos( $url, '?' ) ? '?' : '&' ) . $signed['query'];
		}

		$response = wp_remote_request(
			$url,
			array(
				'method'  => 'PUT',
				'timeout' => 20,
				'headers' => $headers,
				'body'    => $payload,
			)
		);

		if ( function_exists( 'is_wp_error' ) && is_wp_error( $response ) ) {
			return $this->error( 'wpchill_folders_create_bucket_failed', $response->get_error_message() );
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( $code >= 200 && $code < 300 ) {
			S3_Compatible_Public_Read::apply(
				array(
					'endpoint'   => $parsed['endpoint'],
					'region'     => $parsed['region'],
					'access_key' => $parsed['access_key'],
					'secret_key' => $parsed['secret_key'],
					'bucket'     => $name,
				)
			);
			return $name;
		}

		return $this->error( 'wpchill_folders_create_bucket_failed', $this->response_message( $response, $code ) );
	}

	/**
	 * @param array $connection Connection fields.
	 * @return array{endpoint:string,region:string,access_key:string,secret_key:string}|\WP_Error|array{code:string,message:string}
	 */
	private function credentials( array $connection ) {
		$endpoint   = isset( $connection['endpoint'] ) ? trim( (string) $connection['endpoint'] ) : '';
		$region     = isset( $connection['region'] ) ? trim( (string) $connection['region'] ) : '';
		$access_key = isset( $connection['access_key'] ) ? (string) $connection['access_key'] : '';
		$secret_key = isset( $connection['secret_key'] ) ? (string) $connection['secret_key'] : '';

		if ( '' === $region || '' === $access_key || '' === $secret_key ) {
			return $this->error( 'wpchill_folders_connection_invalid', __( 'Missing connection fields.', 'wpchill-folders' ) );
		}

		return array(
			'endpoint'   => $endpoint,
			'region'     => $region,
			'access_key' => $access_key,
			'secret_key' => $secret_key,
		);
	}

	/**
	 * @param string $body ListAllMyBucketsResult XML.
	 * @return string[]|false Names, or false when the body is not a list result.
	 */
	private function names_from_list_xml( $body ) {
		$body = (string) $body;
		if ( '' === $body ) {
			return false;
		}

		$previous = libxml_use_internal_errors( true );
		$xml      = simplexml_load_string( $body, 'SimpleXMLElement', LIBXML_NONET );
		libxml_clear_errors();
		libxml_use_internal_errors( $previous );

		if ( false === $xml ) {
			return false;
		}

		$list_root = $xml->xpath( '//*[local-name()="ListAllMyBucketsResult"]' );
		if ( ! is_array( $list_root ) || empty( $list_root ) ) {
			return false;
		}

		$names = array();
		foreach ( $xml->xpath( '//*[local-name()="Bucket"]/*[local-name()="Name"]' ) as $node ) {
			$name = trim( (string) $node );
			if ( '' === $name || in_array( $name, $names, true ) ) {
				continue;
			}
			$names[] = $name;
		}

		return $names;
	}

	/**
	 * @param mixed $response Response.
	 * @param int   $code     HTTP status.
	 * @return string
	 */
	private function response_message( $response, $code ) {
		$body     = function_exists( 'wp_remote_retrieve_body' ) ? wp_remote_retrieve_body( $response ) : '';
		$from_xml = $this->error_message_from_xml( $body );
		if ( '' !== $from_xml ) {
			return $from_xml;
		}

		$message = function_exists( 'wp_remote_retrieve_response_message' )
			? (string) wp_remote_retrieve_response_message( $response )
			: '';
		if ( '' !== $message ) {
			return $message;
		}

		return sprintf(
			/* translators: %d: HTTP status code */
			__( 'Request failed with HTTP %d', 'wpchill-folders' ),
			(int) $code
		);
	}

	/**
	 * @param string $body Error XML.
	 * @return string
	 */
	private function error_message_from_xml( $body ) {
		$body = (string) $body;
		if ( '' === $body ) {
			return '';
		}

		$previous = libxml_use_internal_errors( true );
		$xml      = simplexml_load_string( $body, 'SimpleXMLElement', LIBXML_NONET );
		libxml_clear_errors();
		libxml_use_internal_errors( $previous );

		if ( false === $xml ) {
			return '';
		}

		$nodes = $xml->xpath( '//*[local-name()="Message"]' );
		if ( ! is_array( $nodes ) || empty( $nodes ) ) {
			return '';
		}

		return trim( (string) $nodes[0] );
	}

	/**
	 * @param string $value Value.
	 * @return string
	 */
	private function xml_text( $value ) {
		return htmlspecialchars( (string) $value, ENT_QUOTES | ENT_XML1, 'UTF-8' );
	}

	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	private function is_error( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return true;
		}
		return is_array( $value ) && isset( $value['code'], $value['message'] );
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
