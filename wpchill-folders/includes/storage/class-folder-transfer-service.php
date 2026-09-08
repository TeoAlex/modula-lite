<?php
/**
 * Folder transfer: queued folder offload / onload / entire-library.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Memberships\Membership_Service;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folder_Transfer_Service
 */
final class Folder_Transfer_Service {

	const TYPE_FOLDER_OFFLOAD = 'folder_offload';
	const TYPE_FOLDER_ONLOAD  = 'folder_onload';
	const TYPE_LIBRARY        = 'library';

	const HOOK_PROCESS = 'wpchill_folders_process_folder_transfer';

	const DEFAULT_LIMIT = 25;

	/**
	 * @var Folder_Service
	 */
	private $folders;

	/**
	 * @var Membership_Service
	 */
	private $memberships;

	/**
	 * @var Connection_Service
	 */
	private $connections;

	/**
	 * @var Provider_Map_Repository
	 */
	private $maps;

	/**
	 * @var Folder_Transfer_Copier
	 */
	private $copier;

	/**
	 * @var Folder_Transfer_State
	 */
	private $state;

	/**
	 * @var callable|null
	 */
	private $scheduler;

	/**
	 * @param Folder_Service          $folders     Folders.
	 * @param Membership_Service      $memberships Memberships.
	 * @param Connection_Service      $connections Connections.
	 * @param Provider_Map_Repository $maps        Provider maps.
	 * @param Folder_Transfer_Copier  $copier      Member copier.
	 * @param Folder_Transfer_State   $state       Persisted transfer.
	 * @param callable|null           $scheduler   Optional AS enqueue (hook, args).
	 */
	public function __construct(
		Folder_Service $folders,
		Membership_Service $memberships,
		Connection_Service $connections,
		Provider_Map_Repository $maps,
		Folder_Transfer_Copier $copier,
		Folder_Transfer_State $state,
		$scheduler = null
	) {
		$this->folders     = $folders;
		$this->memberships = $memberships;
		$this->connections = $connections;
		$this->maps        = $maps;
		$this->copier      = $copier;
		$this->state       = $state;
		$this->scheduler   = is_callable( $scheduler ) ? $scheduler : null;
	}

	/**
	 * Enqueue a folder offload for a local media folder (happy path: this folder only).
	 *
	 * @param int    $folder_id     Local media folder id.
	 * @param string $connection_id Destination storage connection.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function enqueue_folder_offload( $folder_id, $connection_id ) {
		$folder_id     = (int) $folder_id;
		$connection_id = (string) $connection_id;

		if ( $this->state->has_active() ) {
			return $this->error(
				'wpchill_folders_transfer_busy',
				$this->translate( 'A folder transfer is already running on this site.' ),
				409
			);
		}

		if ( $folder_id <= 0 || '' === $connection_id ) {
			return $this->error(
				'wpchill_folders_transfer_invalid',
				$this->translate( 'A media folder and storage connection are required.' )
			);
		}

		$connection = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error(
				'wpchill_folders_connection_not_found',
				$this->translate( 'Storage connection not found.' ),
				404
			);
		}

		$folder = $this->folders->find( $folder_id );
		if ( null === $folder ) {
			return $this->error(
				'wpchill_folders_not_found',
				$this->translate( 'Media folder not found.' ),
				404
			);
		}

		$slug   = isset( $folder['slug'] ) ? (string) $folder['slug'] : '';
		$prefix = '' !== $slug ? $slug . '/' : 'folder/';
		$retry  = false;

		if ( $this->folders->has_storage_residence( $folder ) ) {
			$existing_conn = (string) $folder['connection_id'];
			$existing_pref = (string) $folder['remote_prefix'];
			if ( $connection_id !== $existing_conn || $prefix !== $existing_pref ) {
				return $this->error(
					'wpchill_folders_transfer_invalid',
					$this->translate( 'That media folder is already on a storage connection.' )
				);
			}
			$retry  = true;
			$prefix = $existing_pref;
		}

		$members = $this->build_offload_members( $folder_id, $prefix );
		if ( ! $retry ) {
			$flipped = $this->folders->set_residence(
				$folder_id,
				array(
					'connection_id' => $connection_id,
					'remote_prefix' => $prefix,
					'parent_id'     => null,
				)
			);
			if ( $this->is_error( $flipped ) ) {
				return $flipped;
			}
		}

		$total  = count( $members );
		$status = 0 === $total ? 'done' : 'running';
		$row    = array(
			'id'                 => $this->new_id(),
			'type'               => self::TYPE_FOLDER_OFFLOAD,
			'connection_id'      => $connection_id,
			'folder_id'          => $folder_id,
			'locked_folder_ids'  => array( $folder_id ),
			'members'            => $members,
			'cursor'             => 0,
			'processed'          => 0,
			'failed'             => 0,
			'skipped'            => 0,
			'total'              => $total,
			'status'             => $status,
		);

		if ( 'done' === $status ) {
			$this->state->clear();
			return $this->present( $row );
		}

		$this->state->save( $row );
		$this->schedule_next();

		return $this->present( $row );
	}

	/**
	 * Process the next batch of the active transfer.
	 *
	 * @param int $limit Batch size.
	 * @return array|null Present status, or null when idle.
	 */
	public function process_next_batch( $limit = 0 ) {
		$limit = (int) $limit;
		if ( $limit <= 0 ) {
			$limit = self::DEFAULT_LIMIT;
		}

		$row = $this->state->get();
		if ( ! is_array( $row ) || ! isset( $row['status'] ) || 'running' !== $row['status'] ) {
			return is_array( $row ) ? $this->present( $row ) : null;
		}

		$members = isset( $row['members'] ) && is_array( $row['members'] ) ? $row['members'] : array();
		$cursor  = isset( $row['cursor'] ) ? (int) $row['cursor'] : 0;
		$type    = isset( $row['type'] ) ? (string) $row['type'] : '';
		$conn    = isset( $row['connection_id'] ) ? (string) $row['connection_id'] : '';
		$end     = min( count( $members ), $cursor + $limit );

		for ( $i = $cursor; $i < $end; $i++ ) {
			$member = $members[ $i ];
			if ( ! is_array( $member ) ) {
				continue;
			}
			$attachment_id = isset( $member['attachment_id'] ) ? (int) $member['attachment_id'] : 0;
			$dest_key      = isset( $member['destination_key'] ) ? (string) $member['destination_key'] : '';

			if ( $attachment_id <= 0 || '' === $dest_key ) {
				$row['failed'] = isset( $row['failed'] ) ? (int) $row['failed'] + 1 : 1;
				continue;
			}

			if ( self::TYPE_FOLDER_OFFLOAD === $type && null !== $this->maps->find_by_attachment( $attachment_id ) ) {
				$row['skipped'] = isset( $row['skipped'] ) ? (int) $row['skipped'] + 1 : 1;
				continue;
			}

			$result = $this->copier->copy_offload( $conn, $attachment_id, $dest_key );
			if ( $this->is_error( $result ) ) {
				$row['failed'] = isset( $row['failed'] ) ? (int) $row['failed'] + 1 : 1;
				continue;
			}

			$row['processed'] = isset( $row['processed'] ) ? (int) $row['processed'] + 1 : 1;
		}

		$row['cursor'] = $end;
		if ( $end >= count( $members ) ) {
			$row['status'] = 'done';
			$this->state->clear();
			return $this->present( $row );
		}

		$this->state->save( $row );
		$this->schedule_next();

		return $this->present( $row );
	}

	/**
	 * Cancel the active transfer: stop remaining members, no rollback, lift lock.
	 *
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function cancel() {
		$row = $this->state->get();
		if ( ! is_array( $row ) || ! isset( $row['status'] ) || 'running' !== $row['status'] ) {
			return $this->error(
				'wpchill_folders_transfer_idle',
				$this->translate( 'No folder transfer is running.' )
			);
		}

		$row['status'] = 'cancelled';
		$this->state->clear();

		return $this->present( $row );
	}

	/**
	 * @return array|null Present status, or null when idle.
	 */
	public function status() {
		$row = $this->state->get();
		return is_array( $row ) ? $this->present( $row ) : null;
	}

	/**
	 * @param int $folder_id Media folder id.
	 * @return bool
	 */
	public function is_folder_locked( $folder_id ) {
		return $this->state->is_folder_locked( $folder_id );
	}

	/**
	 * @param int    $folder_id Media folder id.
	 * @param string $prefix    Remote prefix ending with /.
	 * @return array<int, array{attachment_id:int,destination_key:string}>
	 */
	private function build_offload_members( $folder_id, $prefix ) {
		$prefix = (string) $prefix;
		if ( '' !== $prefix && '/' !== substr( $prefix, -1 ) ) {
			$prefix .= '/';
		}

		$rows = $this->memberships->list_objects( $folder_id );
		$out  = array();
		if ( ! is_array( $rows ) ) {
			return $out;
		}

		foreach ( $rows as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$id = isset( $row['object_id'] ) ? (int) $row['object_id'] : 0;
			if ( $id <= 0 ) {
				continue;
			}
			$basename = $this->attachment_basename( $id );
			if ( '' === $basename ) {
				continue;
			}
			$out[] = array(
				'attachment_id'   => $id,
				'destination_key' => $prefix . $basename,
			);
		}

		return $out;
	}

	/**
	 * @param int $attachment_id Attachment id.
	 * @return string
	 */
	private function attachment_basename( $attachment_id ) {
		$relative = '';
		if ( function_exists( 'get_post_meta' ) ) {
			$raw      = get_post_meta( (int) $attachment_id, '_wp_attached_file', true );
			$relative = ltrim( str_replace( '\\', '/', (string) $raw ), '/' );
		}
		if ( '' === $relative ) {
			return '';
		}
		$base = basename( $relative );
		return function_exists( 'sanitize_file_name' ) ? sanitize_file_name( $base ) : $base;
	}

	/**
	 * @return void
	 */
	private function schedule_next() {
		if ( null !== $this->scheduler ) {
			call_user_func( $this->scheduler, self::HOOK_PROCESS, array() );
			return;
		}
		if ( function_exists( 'as_enqueue_async_action' ) ) {
			as_enqueue_async_action( self::HOOK_PROCESS, array(), 'wpchill-folders' );
		}
	}

	/**
	 * @return string
	 */
	private function new_id() {
		if ( function_exists( 'wp_generate_uuid4' ) ) {
			return (string) wp_generate_uuid4();
		}
		return uniqid( 'xfer-', true );
	}

	/**
	 * @param array $row Internal row.
	 * @return array
	 */
	private function present( array $row ) {
		return array(
			'id'            => isset( $row['id'] ) ? (string) $row['id'] : '',
			'type'          => isset( $row['type'] ) ? (string) $row['type'] : '',
			'connection_id' => isset( $row['connection_id'] ) ? (string) $row['connection_id'] : '',
			'folder_id'     => isset( $row['folder_id'] ) ? (int) $row['folder_id'] : null,
			'processed'     => isset( $row['processed'] ) ? (int) $row['processed'] : 0,
			'failed'        => isset( $row['failed'] ) ? (int) $row['failed'] : 0,
			'skipped'       => isset( $row['skipped'] ) ? (int) $row['skipped'] : 0,
			'total'         => isset( $row['total'] ) ? (int) $row['total'] : 0,
			'status'        => isset( $row['status'] ) ? (string) $row['status'] : '',
			'locked'        => 'running' === ( isset( $row['status'] ) ? (string) $row['status'] : '' ),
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
			'data'    => array( 'status' => $status ),
		);
	}

	/**
	 * @param string $text Text.
	 * @return string
	 */
	private function translate( $text ) {
		return function_exists( '__' ) ? __( $text, 'wpchill-folders' ) : $text;
	}
}
