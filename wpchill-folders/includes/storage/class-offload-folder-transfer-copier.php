<?php
/**
 * Folder transfer copier backed by Offload_Transfer_Service.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Offload_Folder_Transfer_Copier
 */
final class Offload_Folder_Transfer_Copier implements Folder_Transfer_Copier {

	/**
	 * @var Offload_Transfer_Service
	 */
	private $transfer;

	/**
	 * @param Offload_Transfer_Service $transfer Offload transfer.
	 */
	public function __construct( Offload_Transfer_Service $transfer ) {
		$this->transfer = $transfer;
	}

	public function remote_snapshot( $type, $connection_id, $attachment_id, $key ) {
		return $this->transfer->remote_snapshot( $type, $connection_id, $attachment_id, $key );
	}
	public function copy_guarded( $type, $connection_id, $attachment_id, $key, array $expected ) {
		return $this->transfer->copy_guarded( $type, $connection_id, $attachment_id, $key, $expected );
	}

	/**
	 * {@inheritdoc}
	 */
	public function copy_offload( $connection_id, $attachment_id, $destination_key ) {
		return $this->transfer->offload_existing( $connection_id, $attachment_id, $destination_key );
	}

	/**
	 * {@inheritdoc}
	 */
	public function copy_onload( $connection_id, $attachment_id, $remote_key ) {
		unset( $connection_id, $remote_key );
		return $this->transfer->onload_existing( $attachment_id );
	}
}
