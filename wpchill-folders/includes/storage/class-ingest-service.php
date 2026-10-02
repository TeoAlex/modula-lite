<?php
/**
 * Lazy ingest: remote object → attachment + provider map.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

use WPChill\Folders\Memberships\Membership_Service;

defined( 'ABSPATH' ) || exit;

/**
 * Class Ingest_Service
 */
final class Ingest_Service {

	/**
	 * @var Connection_Service
	 */
	private $connections;

	/**
	 * @var Provider_Map_Repository
	 */
	private $maps;

	/**
	 * @var Membership_Service|null
	 */
	private $memberships;

	/**
	 * @param Connection_Service           $connections Connections.
	 * @param Provider_Map_Repository      $maps        Provider maps.
	 * @param Membership_Service|null      $memberships Optional membership assigner.
	 */
	public function __construct(
		Connection_Service $connections,
		Provider_Map_Repository $maps,
		?Membership_Service $memberships = null
	) {
		$this->connections = $connections;
		$this->maps        = $maps;
		$this->memberships = $memberships;
	}

	/**
	 * Create or reuse an attachment for a remote object key.
	 *
	 * @param string   $connection_id Storage connection id.
	 * @param string   $key           Remote object key (not a prefix).
	 * @param int|null $folder_id     Optional media folder to assign.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function ingest( $connection_id, $key, $folder_id = null ) {
		return \WPChill\Folders\Mutation_Lock::run( 'storage', function () use ( $connection_id, $key, $folder_id ) { return $this->ingest_locked( $connection_id, $key, $folder_id ); } );
	}
	private function ingest_locked( $connection_id, $key, $folder_id = null ) {
		$connection_id = (string) $connection_id;
		$key           = (string) $key;

		if ( '' === $connection_id ) {
			return $this->error( 'wpchill_folders_ingest_invalid', __( 'Storage connection is required.', 'wpchill-folders' ) );
		}
		if ( '' === $key || '/' === substr( $key, -1 ) ) {
			return $this->error( 'wpchill_folders_ingest_invalid', __( 'A remote object key is required.', 'wpchill-folders' ) );
		}

		$connection = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		$existing_id = $this->maps->find_attachment_id( $connection_id, $key );
		if ( null !== $existing_id && $existing_id > 0 ) {
			return $this->present( $existing_id, $connection_id, $key, $folder_id );
		}

		if ( ! function_exists( 'wp_insert_attachment' ) ) {
			return $this->error( 'wpchill_folders_ingest_unavailable', __( 'Attachments cannot be created.', 'wpchill-folders' ) );
		}

		$basename = $this->basename( $key );
		$title    = $this->title_from_basename( $basename );
		$mime     = $this->mime_from_basename( $basename );
		$relative = $this->local_looking_path( $key );

		$attachment_id = (int) wp_insert_attachment(
			array(
				'post_mime_type' => $mime,
				'post_title'     => $title,
				'post_content'   => '',
				'post_excerpt'   => '',
				'post_status'    => 'inherit',
			),
			false
		);

		if ( $attachment_id <= 0 ) {
			return $this->error( 'wpchill_folders_ingest_failed', __( 'Could not create the attachment.', 'wpchill-folders' ) );
		}

		if ( function_exists( 'update_post_meta' ) ) {
			update_post_meta( $attachment_id, '_wp_attached_file', $relative );
		}

		$this->maps->save(
			$attachment_id,
			array(
				'connection_id' => $connection_id,
				'bucket'        => isset( $connection['bucket'] ) ? (string) $connection['bucket'] : '',
				'key'           => $key,
				'provider'      => 's3',
			)
		);

		return $this->present( $attachment_id, $connection_id, $key, $folder_id );
	}

	/**
	 * Map an existing Media Library attachment onto a remote object key.
	 *
	 * Does not create a post. Membership is unchanged.
	 *
	 * @param int    $attachment_id Attachment id.
	 * @param string $connection_id Storage connection id.
	 * @param string $key           Remote object key.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function ingest_existing( $attachment_id, $connection_id, $key ) {
		$attachment_id = (int) $attachment_id;
		$connection_id = (string) $connection_id;
		$key           = (string) $key;

		if ( $attachment_id <= 0 ) {
			return $this->error( 'wpchill_folders_ingest_invalid', __( 'An attachment is required.', 'wpchill-folders' ) );
		}
		if ( '' === $connection_id ) {
			return $this->error( 'wpchill_folders_ingest_invalid', __( 'Storage connection is required.', 'wpchill-folders' ) );
		}
		if ( '' === $key || '/' === substr( $key, -1 ) ) {
			return $this->error( 'wpchill_folders_ingest_invalid', __( 'A remote object key is required.', 'wpchill-folders' ) );
		}

		$connection = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		if ( function_exists( 'get_post' ) ) {
			$post = get_post( $attachment_id );
			if ( ! $post || ( isset( $post->post_type ) && 'attachment' !== $post->post_type ) ) {
				return $this->error( 'wpchill_folders_offload_invalid', __( 'Attachment not found.', 'wpchill-folders' ), 404 );
			}
		}

		$existing = $this->maps->find_by_attachment( $attachment_id );
		if ( null !== $existing ) {
			return $this->present(
				$attachment_id,
				(string) $existing['connection_id'],
				(string) $existing['key'],
				null
			);
		}

		$relative = $this->local_looking_path( $key );
		if ( function_exists( 'update_post_meta' ) ) {
			update_post_meta( $attachment_id, '_wp_attached_file', $relative );
		}

		$this->maps->save(
			$attachment_id,
			array(
				'connection_id' => $connection_id,
				'bucket'        => isset( $connection['bucket'] ) ? (string) $connection['bucket'] : '',
				'key'           => $key,
				'provider'      => 's3',
			)
		);

		return $this->present( $attachment_id, $connection_id, $key, null );
	}

	/**
	 * @param int $attachment_id Attachment id.
	 * @return array|null Provider map row.
	 */
	public function find_map( $attachment_id ) {
		return $this->maps->find_by_attachment( (int) $attachment_id );
	}

	/**
	 * Drop the provider map so attachment URLs stop rewriting to storage.
	 *
	 * @param int $attachment_id Attachment id.
	 * @return void
	 */
	public function drop_map( $attachment_id ) {
		$this->maps->delete( (int) $attachment_id );
	}

	/**
	 * @param int      $attachment_id Attachment id.
	 * @param string   $connection_id Connection id.
	 * @param string   $key           Remote key.
	 * @param int|null $folder_id     Optional media folder.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	private function present( $attachment_id, $connection_id, $key, $folder_id ) {
		$payload = array(
			'attachment_id' => (int) $attachment_id,
			'connection_id' => (string) $connection_id,
			'key'           => (string) $key,
			'folder_id'     => null,
		);

		$folder_id = null === $folder_id ? null : (int) $folder_id;
		if ( null === $folder_id || $folder_id <= 0 ) {
			return $payload;
		}

		if ( null === $this->memberships ) {
			$payload['folder_id'] = $folder_id;
			return $payload;
		}

		$assigned = $this->memberships->assign(
			array(
				'folder_id'   => $folder_id,
				'object_id'   => (int) $attachment_id,
				'object_type' => 'attachment',
			)
		);
		if ( $this->is_error( $assigned ) ) {
			return $assigned;
		}

		$payload['folder_id'] = $folder_id;
		return $payload;
	}

	/**
	 * @param string $key Remote key.
	 * @return string
	 */
	private function basename( $key ) {
		$key   = str_replace( '\\', '/', (string) $key );
		$parts = explode( '/', $key );
		$name  = end( $parts );
		return false === $name || '' === $name ? $key : $name;
	}

	/**
	 * @param string $basename Basename.
	 * @return string
	 */
	private function title_from_basename( $basename ) {
		$info = pathinfo( $basename );
		if ( ! empty( $info['filename'] ) ) {
			return (string) $info['filename'];
		}
		return (string) $basename;
	}

	/**
	 * @param string $basename Basename.
	 * @return string
	 */
	private function mime_from_basename( $basename ) {
		if ( function_exists( 'wp_check_filetype' ) ) {
			$ft = wp_check_filetype( $basename );
			if ( ! empty( $ft['type'] ) ) {
				return (string) $ft['type'];
			}
		}
		return 'application/octet-stream';
	}

	/**
	 * Canonical attached file stays a local-looking relative path (ADR 0016 / Offload model).
	 *
	 * @param string $key Remote key.
	 * @return string
	 */
	private function local_looking_path( $key ) {
		$path = ltrim( str_replace( '\\', '/', (string) $key ), '/' );
		return '' === $path ? 'wpchill-storage/object' : $path;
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
