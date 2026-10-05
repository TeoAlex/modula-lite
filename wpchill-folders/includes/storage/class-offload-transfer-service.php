<?php
/**
 * Offload transfer: put original on the connection, ingest, generate sizes, push sizes, delete temp.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Offload_Transfer_Service
 */
final class Offload_Transfer_Service {

	/**
	 * @var Ingest_Service
	 */
	private $ingest;

	/**
	 * @var Object_Store
	 */
	private $store;

	/**
	 * @var Connection_Service
	 */
	private $connections;

	/**
	 * @param Ingest_Service     $ingest      Ingest (ticket 04).
	 * @param Object_Store       $store       Object store.
	 * @param Connection_Service $connections Connections.
	 */
	public function __construct( Ingest_Service $ingest, Object_Store $store, Connection_Service $connections ) {
		$this->ingest      = $ingest;
		$this->store       = $store;
		$this->connections = $connections;
	}

	/** Snapshot every mapped remote key before enqueue; unknown objects cannot be deleted. */
	public function remote_snapshot( $type, $connection_id, $attachment_id, $key ) {
		if ( 'folder_onload' !== $type ) { return array(); }
		$connection = $this->connections->find( $connection_id );
		if ( ! $connection ) { return $this->error( 'remote_identity_unconfirmed', 'Source connection unavailable.' ); }
		$expected = array();
		foreach ( $this->remote_member_keys( $attachment_id, $key ) as $remote_key ) {
			$identity = Conditional_Object_Store::identity( $connection, $remote_key );
			if ( $this->is_error( $identity ) || ( $key === $remote_key && ! $identity['exists'] ) ) { return $this->error( 'remote_identity_unconfirmed', 'Source object identity unavailable.' ); }
			$expected[$remote_key] = $identity;
		}
		return $expected;
	}

	/** Scope conditional writes to queued transfers, leaving ordinary explicit file operations intact. */
	public function copy_guarded( $type, $connection_id, $attachment_id, $key, array $expected ) {
		$copy = clone $this;
		$copy->store = new Conditional_Object_Store( $expected );
		return 'folder_onload' === $type ? $copy->onload_existing( $attachment_id ) : $copy->offload_existing( $connection_id, $attachment_id, $key );
	}

	/**
	 * Upload a browser file onto a storage connection, then ingest and push sizes.
	 *
	 * Not WordPress media_handle_upload. The original is never copied into uploads/.
	 *
	 * @param string     $connection_id Storage connection id.
	 * @param string     $parent_key    Remote prefix (empty at the group root).
	 * @param array|null $file          Uploaded file array (tmp_name, name, type, error).
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function transfer( $connection_id, $parent_key, $file ) {
		$connection_id = (string) $connection_id;
		$parent_key    = (string) $parent_key;

		if ( '' === $connection_id ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'Storage connection is required.', 'wpchill-folders' ) );
		}

		$connection = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		$file = $this->normalize_file( $file );
		if ( $this->is_error( $file ) ) {
			return $file;
		}

		$filename = sanitize_file_name( (string) $file['name'] );
		if ( '' === $filename ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'A file name is required.', 'wpchill-folders' ) );
		}

		$key    = $this->object_key( $parent_key, $filename );
		$source = (string) $file['tmp_name'];
		$staged = null;

		try {
			$staged = $this->working_copy( $source, $filename );
			if ( $this->is_error( $staged ) ) {
				return $staged;
			}

			$body = file_get_contents( $staged['original'] );
			if ( false === $body ) {
				return $this->error( 'wpchill_folders_transfer_failed', __( 'Could not read the uploaded file.', 'wpchill-folders' ) );
			}

			$put = $this->store->put( $connection, $key, $body, (string) $file['type'] );
			if ( $this->is_error( $put ) ) {
				return $put;
			}

			$ingested = $this->ingest->ingest( $connection_id, $key );
			if ( $this->is_error( $ingested ) ) {
				return $ingested;
			}

			$attachment_id = isset( $ingested['attachment_id'] ) ? (int) $ingested['attachment_id'] : 0;
			if ( 0 === strpos( (string) $file['type'], 'image/' ) && $attachment_id > 0 ) {
				$this->generate_and_push_sizes( $attachment_id, $staged['original'], $key, $connection );
			}

			return $ingested;
		} finally {
			if ( is_array( $staged ) && isset( $staged['dir'] ) ) {
				$this->cleanup_dir( (string) $staged['dir'] );
			}
			if ( '' !== $source && is_file( $source ) ) {
				unlink( $source );
			}
		}
	}

	/**
	 * Copy an existing Media Library attachment onto a storage connection.
	 *
	 * Reuses ingest (provider map on the same post) and size-push. After a
	 * successful copy the local original is removed (industry default).
	 *
	 * @param string      $connection_id    Storage connection id.
	 * @param int         $attachment_id    Attachment id.
	 * @param string|null $destination_key  Optional remote object key (folder offload / assign).
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function offload_existing( $connection_id, $attachment_id, $destination_key = null ) {
		$connection_id = (string) $connection_id;
		$attachment_id = (int) $attachment_id;

		if ( '' === $connection_id ) {
			return $this->error( 'wpchill_folders_offload_invalid', __( 'Storage connection is required.', 'wpchill-folders' ) );
		}
		if ( $attachment_id <= 0 ) {
			return $this->error( 'wpchill_folders_offload_invalid', __( 'An attachment is required.', 'wpchill-folders' ) );
		}

		$connection = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		$relative = '';
		if ( function_exists( 'get_post_meta' ) ) {
			$raw      = get_post_meta( $attachment_id, '_wp_attached_file', true );
			$relative = ltrim( str_replace( '\\', '/', (string) $raw ), '/' );
		}
		if ( '' === $relative ) {
			return $this->error( 'wpchill_folders_offload_invalid', __( 'The attachment has no local file.', 'wpchill-folders' ) );
		}

		$key = $relative;
		if ( null !== $destination_key && '' !== trim( (string) $destination_key ) ) {
			$key = ltrim( str_replace( '\\', '/', (string) $destination_key ), '/' );
			if ( '' === $key || '/' === substr( $key, -1 ) ) {
				return $this->error( 'wpchill_folders_offload_invalid', __( 'A destination object key is required.', 'wpchill-folders' ) );
			}
		}

		$source = function_exists( 'get_attached_file' ) ? get_attached_file( $attachment_id ) : false;
		if ( ! is_string( $source ) || '' === $source || ! is_readable( $source ) ) {
			return $this->error( 'wpchill_folders_offload_failed', __( 'Could not read the local original.', 'wpchill-folders' ) );
		}

		$mime = function_exists( 'get_post_mime_type' ) ? get_post_mime_type( $attachment_id ) : '';
		if ( ! is_string( $mime ) || '' === $mime ) {
			$ft   = function_exists( 'wp_check_filetype' ) ? wp_check_filetype( basename( $key ) ) : array();
			$mime = ! empty( $ft['type'] ) ? (string) $ft['type'] : '';
		}

		$staged = null;
		try {
			$staged = $this->working_copy( $source, basename( $key ) );
			if ( $this->is_error( $staged ) ) {
				return $staged;
			}

			$body = file_get_contents( $staged['original'] );
			if ( false === $body ) {
				return $this->error( 'wpchill_folders_offload_failed', __( 'Could not read the local original.', 'wpchill-folders' ) );
			}

			$put = $this->store->put( $connection, $key, $body, (string) $mime );
			if ( $this->is_error( $put ) ) {
				return $put;
			}

			$ingested = $this->ingest->ingest_existing( $attachment_id, $connection_id, $key );
			if ( $this->is_error( $ingested ) ) {
				return $ingested;
			}

			if ( 0 === strpos( (string) $mime, 'image/' ) ) {
				$this->generate_and_push_sizes( $attachment_id, $staged['original'], $key, $connection );
			}

			$this->delete_local_files( $attachment_id, $source );

			return $ingested;
		} finally {
			if ( is_array( $staged ) && isset( $staged['dir'] ) ) {
				$this->cleanup_dir( (string) $staged['dir'] );
			}
		}
	}

	/**
	 * Download a storage-backed attachment into uploads, drop the provider map, delete member objects.
	 *
	 * Unmanaged keys under the same prefix are not touched (only mapped member keys are deleted).
	 *
	 * @param int $attachment_id Attachment id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function onload_existing( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		if ( $attachment_id <= 0 ) {
			return $this->error( 'wpchill_folders_onload_invalid', __( 'An attachment is required.', 'wpchill-folders' ) );
		}

		$map = $this->ingest->find_map( $attachment_id );
		if ( null === $map ) {
			return $this->error( 'wpchill_folders_onload_not_mapped', __( 'This attachment is not on storage.', 'wpchill-folders' ), 404 );
		}

		$connection_id = (string) $map['connection_id'];
		$key           = (string) $map['key'];
		$connection    = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		$body = $this->store->get( $connection, $key );
		if ( $this->is_error( $body ) ) {
			return $body;
		}

		$keys = $this->remote_member_keys( $attachment_id, $key );
		$written = $this->write_local_original( $attachment_id, $key, (string) $body );
		if ( $this->is_error( $written ) ) {
			return $written;
		}


		foreach ( $keys as $remote_key ) {
			$deleted = $this->store->delete( $connection, $remote_key );
			if ( $this->is_error( $deleted ) ) {
				return $deleted;
			}
		}

		$this->ingest->drop_map( $attachment_id );
		return array(
			'attachment_id' => $attachment_id,
			'local_file'    => (string) $written['relative'],
		);
	}

	/**
	 * Write downloaded bytes into the uploads directory and point the attachment at them.
	 *
	 * @param int    $attachment_id Attachment id.
	 * @param string $remote_key    Remote object key (basename source).
	 * @param string $body          Object bytes.
	 * @return array{relative:string,absolute:string}|\WP_Error|array{code:string,message:string}
	 */
	private function write_local_original( $attachment_id, $remote_key, $body ) {
		$basename = basename( str_replace( '\\', '/', (string) $remote_key ) );
		if ( '' === $basename ) {
			return $this->error( 'wpchill_folders_onload_invalid', __( 'A remote object key is required.', 'wpchill-folders' ) );
		}
		if ( function_exists( 'sanitize_file_name' ) ) {
			$basename = sanitize_file_name( $basename );
		}

		$uploads = function_exists( 'wp_upload_dir' ) ? wp_upload_dir() : false;
		if ( ! is_array( $uploads ) || ! empty( $uploads['error'] ) || empty( $uploads['path'] ) || empty( $uploads['subdir'] ) ) {
			// CLI / test fallback: store a year/month relative path without touching disk when uploads unavailable.
			$relative = gmdate( 'Y/m' ) . '/' . $basename;
			if ( function_exists( 'update_post_meta' ) ) {
				update_post_meta( (int) $attachment_id, '_wp_attached_file', $relative );
			}
			return array(
				'relative' => $relative,
				'absolute' => '',
			);
		}

		$dir = (string) $uploads['path'];
		if ( ! is_dir( $dir ) && function_exists( 'wp_mkdir_p' ) ) {
			wp_mkdir_p( $dir );
		}

		$absolute = trailingslashit( $dir ) . $basename;
		if ( $this->store instanceof Conditional_Object_Store ) {
			// O_EXCL reserves the destination atomically; never truncate somebody else's upload.
			$handle = @fopen( $absolute, 'x' ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- An existing destination is an expected conflict.
			if ( false === $handle ) { throw new \DomainException( 'local_destination_conflict' ); }
			try { $written = fwrite( $handle, $body ); } finally { fclose( $handle ); }
		} else {
			$written = file_put_contents( $absolute, $body );
		}
		if ( false === $written || strlen( $body ) !== $written ) {
			return $this->error( 'wpchill_folders_onload_failed', __( 'Could not write the local original.', 'wpchill-folders' ) );
		}

		$subdir   = ltrim( str_replace( '\\', '/', (string) $uploads['subdir'] ), '/' );
		$relative = ( '' === $subdir ? '' : $subdir . '/' ) . $basename;
		if ( function_exists( 'update_post_meta' ) ) {
			update_post_meta( (int) $attachment_id, '_wp_attached_file', $relative );
		}

		$mime = function_exists( 'get_post_mime_type' ) ? get_post_mime_type( (int) $attachment_id ) : '';
		if ( is_string( $mime ) && 0 === strpos( $mime, 'image/' ) ) {
			$this->ensure_image_admin();
			if ( function_exists( 'wp_generate_attachment_metadata' ) && function_exists( 'wp_update_attachment_metadata' ) ) {
				$metadata = wp_generate_attachment_metadata( (int) $attachment_id, $absolute );
				if ( is_array( $metadata ) ) {
					wp_update_attachment_metadata( (int) $attachment_id, $metadata );
				}
			}
		}

		return array(
			'relative' => $relative,
			'absolute' => $absolute,
		);
	}

	/**
	 * Original key plus generated size sibling keys.
	 *
	 * @param int    $attachment_id Attachment id.
	 * @param string $original_key  Remote original key.
	 * @return string[]
	 */
	private function remote_member_keys( $attachment_id, $original_key ) {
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
	 * @param int    $attachment_id Attachment id.
	 * @param string $file          Working original path.
	 * @param string $key           Remote original key.
	 * @param array  $connection    Connection fields.
	 * @return void
	 */
	private function generate_and_push_sizes( $attachment_id, $file, $key, array $connection ) {
		try {
			$this->ensure_image_admin();
			if ( ! function_exists( 'wp_generate_attachment_metadata' ) ) {
				return;
			}

			$metadata = wp_generate_attachment_metadata( (int) $attachment_id, $file );
			if ( ! is_array( $metadata ) ) {
				$this->restore_attached_file( $attachment_id, $key );
				return;
			}

			$metadata['file'] = $key;
			$dir              = dirname( $file );
			$kept_sizes       = array();

			if ( isset( $metadata['sizes'] ) && is_array( $metadata['sizes'] ) ) {
				foreach ( $metadata['sizes'] as $name => $size ) {
					if ( ! is_array( $size ) || empty( $size['file'] ) ) {
						continue;
					}
					$size_file = (string) $size['file'];
					$size_path = $dir . '/' . $size_file;
					if ( ! is_readable( $size_path ) ) {
						continue;
					}
					$size_body = file_get_contents( $size_path );
					if ( false === $size_body ) {
						continue;
					}
					$mime = isset( $size['mime-type'] ) ? (string) $size['mime-type'] : 'image/jpeg';
					$put  = $this->store->put( $connection, $this->sibling_key( $key, $size_file ), $size_body, $mime );
					if ( $this->is_error( $put ) ) {
						continue;
					}
					$kept_sizes[ $name ] = $size;
				}
			}

			$metadata['sizes'] = $kept_sizes;
			$this->restore_attached_file( $attachment_id, $key );

			if ( function_exists( 'wp_update_attachment_metadata' ) ) {
				wp_update_attachment_metadata( (int) $attachment_id, $metadata );
			}
		} finally {
			$this->restore_attached_file( $attachment_id, $key );
		}

	}

	/**
	 * Core image.php can retarget _wp_attached_file at the temp original; ingest's remote key stays canonical.
	 *
	 * @param int    $attachment_id Attachment id.
	 * @param string $key           Remote object key.
	 * @return void
	 */
	private function restore_attached_file( $attachment_id, $key ) {
		if ( function_exists( 'update_post_meta' ) ) {
			update_post_meta( (int) $attachment_id, '_wp_attached_file', (string) $key );
		}
	}

	/**
	 * REST does not always load wp-admin image helpers.
	 *
	 * @return void
	 */
	private function ensure_image_admin() {
		if ( function_exists( 'wp_generate_attachment_metadata' ) ) {
			return;
		}
		if ( ! defined( 'ABSPATH' ) || ! is_string( ABSPATH ) ) {
			return;
		}
		$file = ABSPATH . 'wp-admin/includes/image.php';
		if ( is_readable( $file ) ) {
			require_once $file;
		}
	}

	/**
	 * @param mixed $file Uploaded file.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	private function normalize_file( $file ) {
		if ( ! is_array( $file ) ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'A file is required.', 'wpchill-folders' ) );
		}

		$error = isset( $file['error'] ) ? (int) $file['error'] : 0;
		if ( 0 !== $error ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'The file upload failed.', 'wpchill-folders' ) );
		}

		$name = isset( $file['name'] ) ? (string) $file['name'] : '';
		$tmp  = isset( $file['tmp_name'] ) ? (string) $file['tmp_name'] : '';
		if ( '' === $name || '' === $tmp || ! is_readable( $tmp ) ) {
			return $this->error( 'wpchill_folders_transfer_invalid', __( 'A file is required.', 'wpchill-folders' ) );
		}

		$type = isset( $file['type'] ) ? (string) $file['type'] : '';
		if ( '' === $type && function_exists( 'wp_check_filetype' ) ) {
			$ft   = wp_check_filetype( $name );
			$type = ! empty( $ft['type'] ) ? (string) $ft['type'] : '';
		}

		return array(
			'name'     => $name,
			'tmp_name' => $tmp,
			'type'     => $type,
		);
	}

	/**
	 * @param string $parent_key Remote prefix.
	 * @param string $filename   Sanitized filename.
	 * @return string
	 */
	private function object_key( $parent_key, $filename ) {
		$parent_key = ltrim( str_replace( '\\', '/', (string) $parent_key ), '/' );
		if ( '' === $parent_key ) {
			return $filename;
		}
		if ( '/' !== substr( $parent_key, -1 ) ) {
			$parent_key .= '/';
		}
		return $parent_key . $filename;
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
	 * Copy the upload into a working directory under get_temp_dir(), never uploads/.
	 *
	 * @param string $source   Uploaded tmp path.
	 * @param string $filename Sanitized filename.
	 * @return array{dir:string,original:string}|\WP_Error|array{code:string,message:string}
	 */
	private function working_copy( $source, $filename ) {
		$base = function_exists( 'get_temp_dir' ) ? get_temp_dir() : sys_get_temp_dir();
		$dir  = rtrim( (string) $base, '/\\' ) . '/wpchill-transfer-' . ( function_exists( 'wp_generate_uuid4' ) ? wp_generate_uuid4() : uniqid( '', true ) );

		if ( ! mkdir( $dir, 0700 ) && ! is_dir( $dir ) ) {
			return $this->error( 'wpchill_folders_transfer_failed', __( 'Could not create a temporary working directory.', 'wpchill-folders' ) );
		}

		$dest = $dir . '/' . $filename;
		if ( ! copy( $source, $dest ) ) {
			$this->cleanup_dir( $dir );
			return $this->error( 'wpchill_folders_transfer_failed', __( 'Could not stage the uploaded file.', 'wpchill-folders' ) );
		}

		return array(
			'dir'      => $dir,
			'original' => $dest,
		);
	}

	/**
	 * Remove the local original and intermediate sizes after a successful copy.
	 *
	 * @param int    $attachment_id Attachment id.
	 * @param string $original_path Absolute local original.
	 * @return void
	 */
	private function delete_local_files( $attachment_id, $original_path ) {
		$dir  = dirname( (string) $original_path );
		$meta = function_exists( 'wp_get_attachment_metadata' )
			? wp_get_attachment_metadata( (int) $attachment_id )
			: false;

		if ( is_array( $meta ) && isset( $meta['sizes'] ) && is_array( $meta['sizes'] ) ) {
			foreach ( $meta['sizes'] as $size ) {
				if ( ! is_array( $size ) || empty( $size['file'] ) ) {
					continue;
				}
				$this->delete_file( $dir . '/' . (string) $size['file'] );
			}
		}

		$this->delete_file( (string) $original_path );
	}

	/**
	 * @param string $path Absolute path.
	 * @return void
	 */
	private function delete_file( $path ) {
		if ( '' === $path ) {
			return;
		}
		if ( function_exists( 'wp_delete_file' ) ) {
			wp_delete_file( $path );
			return;
		}
		if ( is_file( $path ) ) {
			unlink( $path );
		}
	}

	/**
	 * @param string $dir Directory.
	 * @return void
	 */
	private function cleanup_dir( $dir ) {
		if ( '' === $dir || ! is_dir( $dir ) ) {
			return;
		}

		$items = scandir( $dir );
		if ( ! is_array( $items ) ) {
			return;
		}

		foreach ( $items as $item ) {
			if ( '.' === $item || '..' === $item ) {
				continue;
			}
			$path = $dir . '/' . $item;
			if ( is_dir( $path ) ) {
				$this->cleanup_dir( $path );
			} elseif ( is_file( $path ) ) {
				unlink( $path );
			}
		}

		rmdir( $dir );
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
