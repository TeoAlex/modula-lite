<?php
/**
 * Copies one member during a folder transfer batch.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Folder_Transfer_Copier
 */
interface Folder_Transfer_Copier {

	/**
	 * Copy a still-local attachment onto the connection under a destination key.
	 *
	 * @param string $connection_id    Storage connection id.
	 * @param int    $attachment_id    Attachment id.
	 * @param string $destination_key  Remote object key.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function copy_offload( $connection_id, $attachment_id, $destination_key );

	/**
	 * Download a storage-backed attachment into uploads, drop the provider map, delete member objects.
	 *
	 * @param string $connection_id Storage connection id.
	 * @param int    $attachment_id Attachment id.
	 * @param string $remote_key    Member remote object key.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function copy_onload( $connection_id, $attachment_id, $remote_key );
}
