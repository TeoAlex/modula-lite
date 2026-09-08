<?php
/**
 * Provider map repository for ingested remote objects.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Provider_Map_Repository
 */
interface Provider_Map_Repository {

	/**
	 * @param int   $attachment_id Attachment id.
	 * @param array $map           connection_id, bucket, key, provider.
	 * @return array Saved map with attachment_id.
	 */
	public function save( $attachment_id, array $map );

	/**
	 * @param int $attachment_id Attachment id.
	 * @return array|null
	 */
	public function find_by_attachment( $attachment_id );

	/**
	 * @param string $connection_id Connection id.
	 * @param string $key           Remote object key.
	 * @return int|null Attachment id.
	 */
	public function find_attachment_id( $connection_id, $key );

	/**
	 * @param string   $connection_id Connection id.
	 * @param string[] $keys          Remote object keys.
	 * @return array<string, true> Keys that have a map.
	 */
	public function ingested_keys( $connection_id, array $keys );

	/**
	 * Drop the provider map for an attachment (un-ingest).
	 *
	 * @param int $attachment_id Attachment id.
	 * @return bool True when a map was removed.
	 */
	public function delete( $attachment_id );
}
