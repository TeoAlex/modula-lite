<?php
/**
 * Live ListObjects (delimiter) adapter for a storage connection source group.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class S3_Compatible_Source_Group_List_Adapter
 */
final class S3_Compatible_Source_Group_List_Adapter implements Source_Group_List_Adapter {

	/**
	 * @var array
	 */
	private $connection;

	/**
	 * @param array $connection Connection fields.
	 */
	public function __construct( array $connection ) {
		$this->connection = $connection;
	}

	/**
	 * {@inheritdoc}
	 */
	public function list_children( $parent_key = '' ) {
		$parent_key = (string) $parent_key;
		$endpoint   = isset( $this->connection['endpoint'] ) ? trim( (string) $this->connection['endpoint'] ) : '';
		$region     = isset( $this->connection['region'] ) ? trim( (string) $this->connection['region'] ) : '';
		$access_key = isset( $this->connection['access_key'] ) ? (string) $this->connection['access_key'] : '';
		$secret_key = isset( $this->connection['secret_key'] ) ? (string) $this->connection['secret_key'] : '';
		$bucket     = isset( $this->connection['bucket'] ) ? trim( (string) $this->connection['bucket'] ) : '';

		if ( '' === $bucket || '' === $region || '' === $access_key || '' === $secret_key ) {
			return array();
		}

		if ( ! function_exists( 'wp_remote_request' ) ) {
			return array();
		}

		$target = S3_Compatible_Request::resolve_target( $endpoint, $bucket, $region );
		$query  = array(
			'delimiter' => '/',
			'list-type' => '2',
		);
		if ( '' !== $parent_key ) {
			$query['prefix'] = $parent_key;
		}

		$signed = S3_Compatible_Request::sign(
			'GET',
			$target['host'],
			$target['path'],
			$query,
			$access_key,
			$secret_key,
			$region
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
			return array();
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( $code < 200 || $code >= 300 ) {
			return array();
		}

		$body = function_exists( 'wp_remote_retrieve_body' ) ? wp_remote_retrieve_body( $response ) : '';
		return $this->rows_from_list_xml( $body, $parent_key );
	}

	/**
	 * @param string $body       ListBucketResult XML.
	 * @param string $parent_key Requested remote prefix.
	 * @return array
	 */
	private function rows_from_list_xml( $body, $parent_key ) {
		$body = (string) $body;
		if ( '' === $body ) {
			return array();
		}

		$previous = libxml_use_internal_errors( true );
		$xml      = simplexml_load_string( $body, 'SimpleXMLElement', LIBXML_NONET );
		libxml_clear_errors();
		libxml_use_internal_errors( $previous );

		if ( false === $xml ) {
			return array();
		}

		$prefix_keys = array();
		foreach ( $xml->xpath( '//*[local-name()="CommonPrefixes"]/*[local-name()="Prefix"]' ) as $node ) {
			$key = (string) $node;
			if ( '' === $key || $key === $parent_key ) {
				continue;
			}
			$prefix_keys[ $key ] = true;
		}

		$rows = array();
		foreach ( array_keys( $prefix_keys ) as $key ) {
			$rows[] = array(
				'key'      => $key,
				'name'     => $this->child_name( $key, $parent_key ),
				'kind'     => 'prefix',
				'ingested' => false,
			);
		}

		foreach ( $xml->xpath( '//*[local-name()="Contents"]/*[local-name()="Key"]' ) as $node ) {
			$key = (string) $node;
			if ( '' === $key || $key === $parent_key || isset( $prefix_keys[ $key ] ) ) {
				continue;
			}
			if ( '/' === substr( $key, -1 ) ) {
				continue;
			}
			$rows[] = array(
				'key'      => $key,
				'name'     => $this->child_name( $key, $parent_key ),
				'kind'     => 'object',
				'ingested' => false,
			);
		}

		return $rows;
	}

	/**
	 * @param string $key        Full key or prefix.
	 * @param string $parent_key Parent prefix.
	 * @return string
	 */
	private function child_name( $key, $parent_key ) {
		$relative = $key;
		if ( '' !== $parent_key && 0 === strpos( $key, $parent_key ) ) {
			$relative = substr( $key, strlen( $parent_key ) );
		}
		$relative = trim( str_replace( '\\', '/', $relative ), '/' );
		$parts    = explode( '/', $relative );
		$name     = end( $parts );
		return false === $name || '' === $name ? $key : $name;
	}
}
