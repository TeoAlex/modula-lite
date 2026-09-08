<?php
/**
 * List and create buckets from unsaved connection credentials.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Bucket_Catalog
 */
interface Bucket_Catalog {

	/**
	 * @param array $connection Connection fields (endpoint, region, keys). Bucket unused.
	 * @return string[]|\WP_Error|array{code:string,message:string}
	 */
	public function list_buckets( array $connection );

	/**
	 * @param array  $connection Connection fields.
	 * @param string $name       Bucket name.
	 * @return string|\WP_Error|array{code:string,message:string} Created name on success.
	 */
	public function create_bucket( array $connection, $name );
}
