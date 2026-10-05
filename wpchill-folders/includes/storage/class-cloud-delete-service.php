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
	 * Validate and remove the WordPress representation before touching remote bytes.
	 *
	 * @param int $attachment_id Attachment id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function delete_from_bucket( $attachment_id, ?callable $progress = null ) {
		return \WPChill\Folders\Mutation_Lock::run( 'storage', function () use ( $attachment_id, $progress ) {
			return \WPChill\Folders\Mutation_Lock::run( 'attachment:' . (int) $attachment_id, function () use ( $attachment_id, $progress ) {
				return $this->delete_from_bucket_locked( (int) $attachment_id, $progress );
			} );
		} );
	}

	private function delete_from_bucket_locked( int $attachment_id, ?callable $progress ) {
		$map = $this->maps->find_by_attachment( $attachment_id );
		if ( ! $map ) {
			return $this->error( 'wpchill_folders_not_ingested', __( 'This attachment is not ingested.', 'wpchill-folders' ), 404 );
		}
		if ( function_exists( 'current_user_can' ) && ( ! current_user_can( 'upload_files' ) || ! current_user_can( \WPChill\Folders\Plugin::instance()->config()->capability() ) || ! current_user_can( 'read_post', $attachment_id ) || ! current_user_can( 'edit_post', $attachment_id ) || ! current_user_can( 'delete_post', $attachment_id ) || ! \WPChill\Folders\Plugin::instance()->config()->storage() ) ) {
			return $this->error( 'wpchill_folders_cloud_delete_forbidden', __( 'Current attachment permissions are required.', 'wpchill-folders' ), 403 );
		}
		if ( ( new Folder_Transfer_State() )->has_active() ) {
			return $this->error( 'wpchill_folders_transfer_busy', __( 'A transfer is active.', 'wpchill-folders' ), 409 );
		}
		if ( function_exists( 'apply_filters' ) && ! apply_filters( 'wpchill_folders_cloud_delete_allowed', true, $attachment_id ) ) {
			return $this->error( 'wpchill_folders_attachment_in_use', __( 'Known attachment usage prevents cloud deletion.', 'wpchill-folders' ), 409 );
		}
		$connection = $this->connections ? $this->connections->find( $map['connection_id'] ) : null;
		if ( ! $connection || ! $this->store ) {
			return $this->error( 'wpchill_folders_cloud_delete_unavailable', __( 'Cloud delete is unavailable.', 'wpchill-folders' ) );
		}
		$keys = $this->remote_keys( $attachment_id, $map['key'] );
		foreach ( $keys as $remote_key ) {
			if ( '' === $remote_key || '/' === $remote_key[0] || false !== strpos( $remote_key, '..' ) || false !== strpos( $remote_key, '\\' ) || preg_match( '/[\x00-\x1f]/', $remote_key ) ) { return $this->error( 'wpchill_folders_cloud_delete_invalid_key', __( 'Unsafe remote metadata.', 'wpchill-folders' ) ); }
		}
		$state = array( 'remote_deleted' => 0, 'remote_total' => count( $keys ), 'phase' => 'wordpress', 'representation' => 'retained', 'mapping' => 'present', 'remote_bytes' => 'unchanged' );
		$report = static function () use ( &$state, $progress ) { if ( $progress ) { $progress( $state ); } };
		$report();
		// Run the actual WordPress deletion (including all refusal hooks) before
		// touching the provider. Preserve local files: a remote-looking key can
		// resolve to unrelated local bytes. Keep the map until every DELETE succeeds.
		$preserve = static function () { return ''; };
		add_filter( 'wp_delete_file', $preserve, PHP_INT_MAX );
		try { $deleted = wp_delete_attachment( $attachment_id, true ); }
		finally { remove_filter( 'wp_delete_file', $preserve, PHP_INT_MAX ); }
		if ( ! $deleted || $this->is_error( $deleted ) || ( function_exists( 'get_post' ) && get_post( $attachment_id ) ) ) {
			return $this->error( 'wpchill_folders_uningest_refused', __( 'WordPress refused attachment deletion.', 'wpchill-folders' ) );
		}
		$state['representation'] = 'removed';
		$state['mapping'] = $this->maps->find_by_attachment( $attachment_id ) ? 'present' : 'index_retained';
		$state['phase'] = 'remote';
		foreach ( $keys as $remote_key ) {
			$state['remote_bytes'] = 'uncertain';
			$report();
			try { $deleted = $this->store->delete( $connection, $remote_key ); }
			catch ( \Throwable $error ) { $deleted = false; }
			if ( true !== $deleted ) {
				$error = $this->error( 'wpchill_folders_cloud_delete_uncertain', __( 'Remote deletion is unconfirmed; inspect retained mapping and provider objects. Do not retry automatically.', 'wpchill-folders' ) );
				if ( is_object( $error ) ) { $error->add_data( array( 'status' => 409, 'cloud_delete' => $state ) ); }
				else { $error['cloud_delete'] = $state; }
				return $error;
			}
			++$state['remote_deleted'];
			$state['remote_bytes'] = $state['remote_deleted'] === $state['remote_total'] ? 'removed' : 'partial';
			$report();
		}
		$state['remote_bytes'] = 'removed';
		$state['phase'] = 'mapping';
		$report();
		if ( null !== $this->memberships ) {
			$this->memberships->unassign( array( 'object_id' => $attachment_id, 'object_type' => 'attachment' ) );
		}
		$this->maps->delete( $attachment_id );
		if ( $this->maps->find_by_attachment( $attachment_id ) || $this->maps->find_attachment_id( $map['connection_id'], $map['key'] ) ) {
			return $this->error( 'wpchill_folders_cloud_delete_mapping_failed', __( 'Mapping removal is unconfirmed.', 'wpchill-folders' ) );
		}
		$state['mapping'] = 'removed';
		$state['phase'] = 'completed';
		$report();
		return array( 'attachment_id' => $attachment_id, 'connection_id' => $map['connection_id'], 'key' => $map['key'], 'deleted' => true, 'object_deleted' => true );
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
		if ( ! $deleted ) { return $this->error( 'wpchill_folders_uningest_refused', __( 'WordPress refused attachment deletion.', 'wpchill-folders' ) ); }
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
