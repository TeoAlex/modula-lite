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

	/** One bounded provider page. Pure read; errors are distinct from an empty prefix. */
	public function list_page( string $prefix = '', string $cursor = '', int $limit = 20 ) {
		$c = $this->connection;
		foreach ( array( 'bucket', 'region', 'access_key', 'secret_key' ) as $field ) {
			if ( empty( $c[ $field ] ) ) { return new \WP_Error( 'storage_unavailable', 'Storage connection unavailable.' ); }
		}
		$target = S3_Compatible_Request::resolve_target( $c['endpoint'] ?? '', $c['bucket'], $c['region'] );
		$query = array( 'list-type' => '2', 'delimiter' => '/', 'prefix' => $prefix, 'max-keys' => max( 1, min( 100, $limit ) ) );
		if ( '' !== $cursor ) { $query['continuation-token'] = $cursor; }
		$signed = S3_Compatible_Request::sign( 'GET', $target['host'], $target['path'], $query, $c['access_key'], $c['secret_key'], $c['region'] );
		$response = wp_remote_request( $target['url'] . '?' . $signed['query'], array( 'method' => 'GET', 'timeout' => 20, 'redirection' => 0, 'limit_response_size' => 1048576, 'headers' => $signed['headers'] ) );
		if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) { return new \WP_Error( 'storage_read_failed', 'Remote listing could not be confirmed.' ); }
		$body = wp_remote_retrieve_body( $response );
		$previous = libxml_use_internal_errors( true );
		$xml = simplexml_load_string( $body, 'SimpleXMLElement', LIBXML_NONET );
		libxml_clear_errors(); libxml_use_internal_errors( $previous );
		if ( false === $xml || 'ListBucketResult' !== $xml->getName() ) { return new \WP_Error( 'storage_read_failed', 'Remote listing could not be confirmed.' ); }
		$token = $xml->xpath( '//*[local-name()="NextContinuationToken"]' );
		$truncated = $xml->xpath( '//*[local-name()="IsTruncated"]' );
		$more = isset( $truncated[0] ) && 'true' === (string) $truncated[0];
		$next = $more && isset( $token[0] ) ? (string) $token[0] : '';
		if ( $more && ( '' === $next || strlen( $next ) > 4096 ) ) { return new \WP_Error( 'storage_read_failed', 'Remote pagination could not be confirmed.' ); }
		return array( 'entries' => $this->rows_from_list_xml( $body, $prefix ), 'next_cursor' => $next );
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
