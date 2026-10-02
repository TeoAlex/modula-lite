<?php
/**
 * Un-ingest and delete-from-bucket for ingested attachments.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

use WPChill\Folders\Memberships\Membership_Service;

defined( 'ABSPATH' ) || exit;

/**
 * Class Cloud_Delete_Service
 */
final class Cloud_Delete_Service {

	/**
	 * @var Provider_Map_Repository
	 */
	private $maps;

	/**
	 * @var Membership_Service|null
	 */
	private $memberships;

	/**
	 * @var Object_Store|null
	 */
	private $store;

	/**
	 * @var Connection_Service|null
	 */
	private $connections;

	/**
	 * @param Provider_Map_Repository $maps        Provider maps.
	 * @param Membership_Service|null $memberships Optional membership clearer.
	 * @param Object_Store|null       $store       Object store (required for bucket delete).
	 * @param Connection_Service|null $connections Connections (required for bucket delete).
	 */
	public function __construct(
		Provider_Map_Repository $maps,
		?Membership_Service $memberships = null,
		?Object_Store $store = null,
		?Connection_Service $connections = null
	) {
		$this->maps        = $maps;
		$this->memberships = $memberships;
		$this->store       = $store;
		$this->connections = $connections;
	}

	/**
	 * Remove the WordPress attachment and provider map. The bucket object stays.
	 *
	 * @param int $attachment_id Attachment id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function uningest( $attachment_id ) {
		return \WPChill\Folders\Mutation_Lock::run( 'storage', function () use ( $attachment_id ) { return $this->uningest_locked( $attachment_id ); } );
	}
	private function uningest_locked( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		if ( $attachment_id <= 0 ) {
			return $this->error( 'wpchill_folders_cloud_delete_invalid', __( 'An attachment is required.', 'wpchill-folders' ) );
		}

		$map = $this->maps->find_by_attachment( $attachment_id );
		if ( null === $map ) {
			return $this->error( 'wpchill_folders_not_ingested', __( 'This attachment is not ingested.', 'wpchill-folders' ), 404 );
		}

		return $this->remove_from_wordpress( $attachment_id, $map, false );
	}

	/**
	 * Delete the remote object and then un-ingest the attachment.
	 *
	 * @param int $attachment_id Attachment id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function delete_from_bucket( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		if ( $attachment_id <= 0 ) {
			return $this->error( 'wpchill_folders_cloud_delete_invalid', __( 'An attachment is required.', 'wpchill-folders' ) );
		}

		$map = $this->maps->find_by_attachment( $attachment_id );
		if ( null === $map ) {
			return $this->error( 'wpchill_folders_not_ingested', __( 'This attachment is not ingested.', 'wpchill-folders' ), 404 );
		}

		if ( null === $this->store || null === $this->connections ) {
			return $this->error( 'wpchill_folders_cloud_delete_unavailable', __( 'Cloud delete is unavailable.', 'wpchill-folders' ) );
		}

		$connection_id = (string) $map['connection_id'];
		$connection    = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		$key  = (string) $map['key'];
		$keys = $this->remote_keys( $attachment_id, $key );
		foreach ( $keys as $remote_key ) {
			$deleted = $this->store->delete( $connection, $remote_key );
			if ( $this->is_error( $deleted ) && $remote_key === $key ) {
				return $deleted;
			}
		}

		return $this->remove_from_wordpress( $attachment_id, $map, true );
	}

	/**
	 * Original key plus generated size sibling keys.
	 *
	 * @param int    $attachment_id Attachment id.
	 * @param string $original_key  Remote original key.
	 * @return string[]
	 */
	private function remote_keys( $attachment_id, $original_key ) {
		$keys = array( (string) $original_key );
		$meta = function_exists( 'wp_get_attachment_metadata' )
			? wp_get_attachment_metadata( (int) $attachment_id )
			: false;

		if ( ! is_array( $meta ) || empty( $meta['sizes'] ) || ! is_array( $meta['sizes'] ) ) {
			return $keys;
		}

		foreach ( $meta['sizes'] as $size ) {
			if ( ! is_array( $size ) || empty( $size['file'] ) ) {
				continue;
			}
			$sibling = $this->sibling_key( $original_key, (string) $size['file'] );
			if ( '' !== $sibling && ! in_array( $sibling, $keys, true ) ) {
				$keys[] = $sibling;
			}
		}

		return $keys;
	}

	/**
	 * @param string $object_key Original key.
	 * @param string $size_file  Size basename.
	 * @return string
	 */
	private function sibling_key( $object_key, $size_file ) {
		$dir = dirname( str_replace( '\\', '/', (string) $object_key ) );
		if ( '.' === $dir || '/' === $dir ) {
			return $size_file;
		}
		return $dir . '/' . $size_file;
	}

	/**
	 * @param int   $attachment_id Attachment id.
	 * @param array $map           Provider map.
	 * @param bool  $object_deleted Whether the remote object was deleted.
	 * @return array
	 */
	private function remove_from_wordpress( $attachment_id, array $map, $object_deleted ) {
		// Keep the mapping and membership when WordPress's usage guard refuses deletion.
		// Uningest never removes local bytes that happen to share the remote-looking path.
		$preserve = static function ( $path ) { return ''; };
		if ( ! $object_deleted ) { add_filter( 'wp_delete_file', $preserve, PHP_INT_MAX ); }
		try { $deleted = function_exists( 'wp_delete_attachment' ) ? wp_delete_attachment( $attachment_id, true ) : false; }
		finally { if ( ! $object_deleted ) { remove_filter( 'wp_delete_file', $preserve, PHP_INT_MAX ); } }
		if ( ! $deleted ) { return $this->error( 'wpchill_folders_uningest_refused', 'WordPress refused attachment deletion.' ); }
		if ( null !== $this->memberships ) {
			$this->memberships->unassign( array( 'object_id' => $attachment_id, 'object_type' => 'attachment' ) );
		}
		$this->maps->delete( $attachment_id );

		return array(
			'attachment_id'  => (int) $attachment_id,
			'connection_id'  => (string) $map['connection_id'],
			'key'            => (string) $map['key'],
			'deleted'        => true,
			'object_deleted' => (bool) $object_deleted,
		);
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
	 * @param int    $status  HTTP status.
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private function error( $code, $message, $status = 400 ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message, array( 'status' => $status ) );
		}
		return array(
			'code'    => $code,
			'message' => $message,
		);
	}
}
