<?php
/**
 * In-memory bucket catalog (CLI tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Bucket_Catalog
 */
final class In_Memory_Bucket_Catalog implements Bucket_Catalog {

	/**
	 * @var string[]
	 */
	public $buckets = array();

	/**
	 * @var \WP_Error|array{code:string,message:string}|null
	 */
	public $list_error = null;

	/**
	 * @var \WP_Error|array{code:string,message:string}|null
	 */
	public $create_error = null;

	/**
	 * @var array|null
	 */
	public $last_connection = null;

	/**
	 * {@inheritdoc}
	 */
	public function list_buckets( array $connection ) {
		$this->last_connection = $connection;
		if ( null !== $this->list_error ) {
			return $this->list_error;
		}
		return $this->buckets;
	}

	/**
	 * {@inheritdoc}
	 */
	public function create_bucket( array $connection, $name ) {
		$this->last_connection = $connection;
		if ( null !== $this->create_error ) {
			return $this->create_error;
		}
		$name = trim( (string) $name );
		if ( '' !== $name && ! in_array( $name, $this->buckets, true ) ) {
			$this->buckets[] = $name;
		}
		return $name;
	}
}
