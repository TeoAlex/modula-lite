<?php
/**
 * Folder transfer: queued folder offload / onload / entire-library.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Mutation_Lock;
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
	 * @var callable|null
	 */
	private $list_adapter_factory;

	/**
	 * @param Folder_Service          $folders               Folders.
	 * @param Membership_Service      $memberships           Memberships.
	 * @param Connection_Service      $connections           Connections.
	 * @param Provider_Map_Repository $maps                  Provider maps.
	 * @param Folder_Transfer_Copier  $copier                Member copier.
	 * @param Folder_Transfer_State   $state                 Persisted transfer.
	 * @param callable|null           $scheduler             Optional AS enqueue (hook, args).
	 * @param callable|null           $list_adapter_factory  Optional (connection_id) => list adapter.
	 */
	public function __construct(
		Folder_Service $folders,
		Membership_Service $memberships,
		Connection_Service $connections,
		Provider_Map_Repository $maps,
		Folder_Transfer_Copier $copier,
		Folder_Transfer_State $state,
		$scheduler = null,
		$list_adapter_factory = null
	) {
		$this->folders              = $folders;
		$this->memberships          = $memberships;
		$this->connections          = $connections;
		$this->maps                 = $maps;
		$this->copier               = $copier;
		$this->state                = $state;
		$this->scheduler            = is_callable( $scheduler ) ? $scheduler : null;
		$this->list_adapter_factory = is_callable( $list_adapter_factory ) ? $list_adapter_factory : null;
	}

	/**
	 * Enqueue a folder offload for a local media folder and its descendants.
	 *
	 * @param int    $folder_id     Local media folder id.
	 * @param string $connection_id Destination storage connection.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function enqueue_folder_offload( $folder_id, $connection_id, array $context = array() ) {
		return Mutation_Lock::run( 'storage', function () use ( $folder_id, $connection_id, $context ) { return $this->enqueue_folder_offload_locked( $folder_id, $connection_id, $context ); } );
	}

	private function enqueue_folder_offload_locked( $folder_id, $connection_id, array $context = array() ) {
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

		$nodes = $this->plan_offload_nodes( $folder_id, $prefix );
		if ( $retry ) {
			foreach ( $nodes as $index => $node ) {
				$existing = isset( $node['folder']['remote_prefix'] ) ? (string) $node['folder']['remote_prefix'] : '';
				if ( '' !== $existing ) {
					$nodes[ $index ]['prefix'] = $existing;
				}
			}
		}

		if ( ! $retry ) {
			$collision = $this->destination_collision( $connection_id, $nodes );
			if ( null !== $collision ) {
				return $collision;
			}
		}

		$members = array();
		$locked  = array();
		foreach ( $nodes as $node ) {
			$locked[] = (int) $node['id'];
			$members  = array_merge( $members, $this->build_offload_members( (int) $node['id'], (string) $node['prefix'] ) );
		}

		$residences = array();
		if ( ! $retry ) {
			foreach ( $nodes as $node ) {
				$payload = array(
					'connection_id' => $connection_id,
					'remote_prefix' => (string) $node['prefix'],
				);
				if ( ! empty( $node['is_root'] ) ) {
					$payload['parent_id'] = null;
				}
				$residences[ (int) $node['id'] ] = $payload;
			}
		}

		foreach ( $members as &$member ) { $member['source_fingerprint'] = $this->member_fingerprint( (int) $member['attachment_id'] ); }
		unset( $member );
		$total  = count( $members );
		$status = 0 === $total ? 'done' : 'running';
		$row    = array(
			'id'                => $context['id'] ?? $this->new_id(),
			'actor_id'          => function_exists( 'get_current_user_id' ) ? get_current_user_id() : 0,
			'results'           => array(),
			'type'              => self::TYPE_FOLDER_OFFLOAD,
			'connection_id'     => $connection_id,
			'connection_fingerprint' => hash( 'sha256', serialize( $this->connections->find( $connection_id ) ) ),
			'folder_id'         => $folder_id,
			'locked_folder_ids' => $locked,
			'members'           => $members,
			'cursor'            => 0,
			'processed'         => 0,
			'failed'            => 0,
			'skipped'           => 0,
			'total'             => $total,
			'status'            => $status,
		);

		return $this->admit( $row, $residences ?? array() );
	}

	/**
	 * Enqueue a folder onload for a storage-residence media folder (and descendants).
	 *
	 * @param int $folder_id Storage-residence media folder id.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function enqueue_folder_onload( $folder_id, array $context = array() ) {
		return Mutation_Lock::run( 'storage', function () use ( $folder_id, $context ) { return $this->enqueue_folder_onload_locked( $folder_id, $context ); } );
	}

	private function enqueue_folder_onload_locked( $folder_id, array $context = array() ) {
		$folder_id = (int) $folder_id;

		if ( $this->state->has_active() ) {
			return $this->error(
				'wpchill_folders_transfer_busy',
				$this->translate( 'A folder transfer is already running on this site.' ),
				409
			);
		}

		if ( $folder_id <= 0 ) {
			return $this->error(
				'wpchill_folders_transfer_invalid',
				$this->translate( 'A media folder is required.' )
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

		$retry = false;
		if ( ! $this->folders->has_storage_residence( $folder ) ) {
			$probe_subtree = $this->collect_subtree_ids( $folder_id );
			$probe_members = $this->build_onload_members( $probe_subtree );
			if ( array() === $probe_members ) {
				return $this->error(
					'wpchill_folders_transfer_invalid',
					$this->translate( 'That media folder is not on a storage connection.' )
				);
			}
			$retry = true;
		}

		$connection_id = $retry
			? $this->connection_id_from_members( $folder_id )
			: (string) $folder['connection_id'];
		if ( '' === $connection_id && ! $retry ) {
			return $this->error(
				'wpchill_folders_transfer_invalid',
				$this->translate( 'That media folder is not on a storage connection.' )
			);
		}

		$subtree = $this->collect_subtree_ids( $folder_id );
		$target_parent = $this->onload_target_parent( $folder, $subtree );

		$residences = array();
		if ( ! $retry ) {
			$collision = $this->local_name_collision( (string) $folder['name'], $target_parent, $subtree );
			if ( null !== $collision ) {
				return $collision;
			}

			foreach ( $subtree as $id ) {
				$row = $this->folders->find( (int) $id );
				if ( null === $row ) {
					continue;
				}
				$new_parent = $this->onload_target_parent( $row, $subtree );
				$residences[ (int) $id ] = array( 'connection_id' => null, 'remote_prefix' => null, 'parent_id' => $new_parent );
			}
		}

		$members = $this->build_onload_members( $subtree );
		if ( '' === $connection_id && ! empty( $members ) ) {
			$connection_id = isset( $members[0]['connection_id'] ) ? (string) $members[0]['connection_id'] : '';
		}

		foreach ( $members as &$member ) { $member['source_fingerprint'] = $this->member_fingerprint( (int) $member['attachment_id'] ); }
		unset( $member );
		$total  = count( $members );
		$status = 0 === $total ? 'done' : 'running';
		$row    = array(
			'id'                => $context['id'] ?? $this->new_id(),
			'actor_id'          => function_exists( 'get_current_user_id' ) ? get_current_user_id() : 0,
			'results'           => array(),
			'type'              => self::TYPE_FOLDER_ONLOAD,
			'connection_id'     => $connection_id,
			'connection_fingerprint' => hash( 'sha256', serialize( $this->connections->find( $connection_id ) ) ),
			'folder_id'         => $folder_id,
			'locked_folder_ids' => $subtree,
			'members'           => $members,
			'cursor'            => 0,
			'processed'         => 0,
			'failed'            => 0,
			'skipped'           => 0,
			'total'             => $total,
			'status'            => $status,
		);

		return $this->admit( $row, $residences ?? array() );
	}

	/**
	 * Enqueue entire-library offload as a folder transfer (bytes only; folders stay local).
	 *
	 * @param string $connection_id Destination storage connection.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function enqueue_library( $connection_id, array $context = array() ) {
		return Mutation_Lock::run( 'storage', function () use ( $connection_id, $context ) { return $this->enqueue_library_locked( $connection_id, $context ); } );
	}

	private function enqueue_library_locked( $connection_id, array $context = array() ) {
		$connection_id = (string) $connection_id;

		if ( $this->state->has_active() ) {
			return $this->error(
				'wpchill_folders_transfer_busy',
				$this->translate( 'A folder transfer is already running on this site.' ),
				409
			);
		}

		if ( '' === $connection_id ) {
			return $this->error(
				'wpchill_folders_transfer_invalid',
				$this->translate( 'A storage connection is required.' )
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

		$members = $this->build_library_members();
		$total   = count( $members );
		$status  = 0 === $total ? 'done' : 'running';
		$row     = array(
			'id'                => $context['id'] ?? $this->new_id(),
			'actor_id'          => function_exists( 'get_current_user_id' ) ? get_current_user_id() : 0,
			'results'           => array(),
			'type'              => self::TYPE_LIBRARY,
			'connection_id'     => $connection_id,
			'connection_fingerprint' => hash( 'sha256', serialize( $this->connections->find( $connection_id ) ) ),
			'folder_id'         => null,
			'locked_folder_ids' => array(),
			'members'           => $members,
			'cursor'            => 0,
			'processed'         => 0,
			'failed'            => 0,
			'skipped'           => 0,
			'total'             => $total,
			'status'            => $status,
		);

		return $this->admit( $row, $residences ?? array() );
	}

	/**
	 * Process the next batch of the active transfer.
	 *
	 * @param int $limit Batch size.
	 * @return array|null Present status, or null when idle.
	 */
	public function process_next_batch( $limit = 0 ) {
		return Mutation_Lock::run( 'storage', function () use ( $limit ) { return $this->process_next_batch_locked( $limit ); } );
	}

	private function process_next_batch_locked( $limit = 0 ) {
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
			$attachment_id = (int) ( $member['attachment_id'] ?? 0 );
			// A persisted in-flight item is uncertain after process death; never copy it again.
			if ( isset( $row['in_flight'] ) ) {
				$this->record_interrupted_item( $row );
				$row['status'] = 'uncertain';
				return $this->present( $this->state->complete( $row ) );
			}
			$result = Mutation_Lock::run( 'attachment:' . $attachment_id, function () use ( &$row, $member, $attachment_id, $conn, $type, $i ) {
				$actor = (int) ( $row['actor_id'] ?? 0 );
				if ( $actor && ( ! user_can( $actor, \WPChill\Folders\Plugin::instance()->config()->capability() ) || ! user_can( $actor, 'upload_files' ) || ! user_can( $actor, 'edit_post', $attachment_id ) || ! user_can( $actor, 'read_post', $attachment_id ) || ( self::TYPE_FOLDER_ONLOAD === $type && ! user_can( $actor, 'delete_post', $attachment_id ) ) || ! \WPChill\Folders\Plugin::instance()->config()->storage() ) ) {
					return array( 'status' => 'failed', 'code' => 'current_permission_denied' );
				}
				if ( function_exists( 'clean_post_cache' ) ) { clean_post_cache( $attachment_id ); wp_cache_delete( 'wpchill_folders_storage_maps', 'options' ); wp_cache_delete( 'wpchill_folders_storage_connections', 'options' ); }
				$map = $this->maps->find_by_attachment( $attachment_id );
				if ( isset( $member['source_fingerprint'] ) && $member['source_fingerprint'] !== $this->member_fingerprint( $attachment_id ) ) {
					return array( 'status' => 'failed', 'code' => 'source_changed' );
				}
				if ( isset( $row['connection_fingerprint'] ) && $row['connection_fingerprint'] !== hash( 'sha256', serialize( $this->connections->find( $conn ) ) ) ) {
					return array( 'status' => 'failed', 'code' => 'connection_changed' );
				}
				if ( ( self::TYPE_FOLDER_ONLOAD === $type && null === $map ) || ( self::TYPE_FOLDER_ONLOAD !== $type && null !== $map ) ) {
					return array( 'status' => 'skipped', 'code' => 'already_mapped_or_local' );
				}
				$key = (string) ( $member['destination_key'] ?? ( $map['key'] ?? '' ) );
				if ( ! $attachment_id || '' === $key ) { return array( 'status' => 'failed', 'code' => 'invalid_member' ); }
				$row['in_flight'] = $i;
				$this->state->save( $row );
				try {
					$copied = method_exists( $this->copier, 'copy_guarded' ) ? $this->copier->copy_guarded( $type, $conn, $attachment_id, $key, $member['remote_snapshot'] ?? array() ) : ( self::TYPE_FOLDER_ONLOAD === $type ? $this->copier->copy_onload( $conn, $attachment_id, $key ) : $this->copier->copy_offload( $conn, $attachment_id, $key ) );
					return $this->is_error( $copied ) ? array( 'status' => 'failed', 'code' => 'copy_failed_inspect_effects' ) : array( 'status' => 'succeeded', 'code' => '' );
				} catch ( \Throwable $error ) {
					return array( 'status' => 'uncertain', 'code' => $error instanceof \DomainException ? ( 'local_destination_conflict' === $error->getMessage() ? 'local_destination_conflict' : 'remote_revision_conflict_inspect_effects' ) : 'copy_interrupted' );
				}
			} );
			if ( $this->is_error( $result ) ) { $result = array( 'status' => 'failed', 'code' => 'member_busy' ); }
			$row['results'][] = array( 'attachment_id' => $attachment_id ) + $result;
			unset( $row['in_flight'] );
			$row['cursor'] = $i + 1;
			$counter = 'succeeded' === $result['status'] ? 'processed' : ( 'skipped' === $result['status'] ? 'skipped' : 'failed' );
			++$row[ $counter ];
			if ( 'uncertain' === $result['status'] ) {
				$row['status'] = 'uncertain';
				return $this->present( $this->state->complete( $row ) );
			}
			$this->state->save( $row );
		}

		$row['cursor'] = $end;
		if ( $end >= count( $members ) ) {
			$row['status'] = 'done';
			$row = $this->state->complete( $row );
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
	public function cancel( $id = '' ) {
		return Mutation_Lock::run( 'storage', function () use ( $id ) { return $this->cancel_locked( $id ); } );
	}

	private function cancel_locked( $id = '' ) {
		$row = $this->state->get();
		if ( ! is_array( $row ) || ! isset( $row['status'] ) || ! in_array( $row['status'], array( 'running', 'initializing' ), true ) ) {
			return $this->error(
				'wpchill_folders_transfer_idle',
				$this->translate( 'No folder transfer is running.' )
			);
		}

		if ( '' !== $id && $id !== $row['id'] ) { return $this->error( 'wpchill_folders_transfer_mismatch', 'The active transfer has a different identity.' ); }
		$this->record_interrupted_item( $row );
		if ( 'initializing' === $row['status'] ) { $row['code'] = 'initialization_interrupted_residence_uncertain'; }
		$row['status'] = 'cancelled';
		$row = $this->state->complete( $row );

		return $this->present( $row );
	}

	/**
	 * @return array|null Present status, or null when idle.
	 */
	public function status() {
		$row = $this->state->get();
		return is_array( $row ) ? $this->present( $row ) : null;
	}

	/** Persist identity before the first residence effect; interrupted setup cannot run bytes. */
	private function admit( array $row, array $residences ) {
		$actor = (int) ( $row['actor_id'] ?? 0 );
		foreach ( $row['members'] as $member ) {
			$id = (int) $member['attachment_id'];
			if ( $actor && ( ! user_can( $actor, \WPChill\Folders\Plugin::instance()->config()->capability() ) || ! user_can( $actor, 'upload_files' ) || ! user_can( $actor, 'edit_post', $id ) || ! user_can( $actor, 'read_post', $id ) || ( self::TYPE_FOLDER_ONLOAD === $row['type'] && ! user_can( $actor, 'delete_post', $id ) ) ) ) {
				return $this->error( 'wpchill_folders_transfer_forbidden', 'Current permissions for all transfer members are required.', 403 );
			}
			if ( self::TYPE_FOLDER_ONLOAD === $row['type'] && ( $member['connection_id'] ?? '' ) !== $row['connection_id'] ) {
				return $this->error( 'wpchill_folders_transfer_mixed_sources', 'Onload members must use the source connection.' );
			}
		}
		if ( method_exists( $this->copier, 'remote_snapshot' ) ) {
			foreach ( $row['members'] as &$member ) {
				$member['remote_snapshot'] = $this->copier->remote_snapshot( $row['type'], $row['connection_id'], $member['attachment_id'], $member['destination_key'] );
				if ( $this->is_error( $member['remote_snapshot'] ) ) { return $member['remote_snapshot']; }
			}
			unset( $member );
		}
		$destination_status = $row['status'];
		$row['status'] = 'initializing';
		$this->state->save( $row );
		try {
			foreach ( $residences as $id => $payload ) {
				if ( $this->is_error( $this->folders->set_residence( $id, $payload, $row['id'] ) ) ) {
					throw new \RuntimeException( 'Residence update unconfirmed.' );
				}
			}
			$row['status'] = $destination_status;
			if ( 'done' === $destination_status ) { return $this->present( $this->state->complete( $row ) ); }
			$this->state->save( $row );
			$this->schedule_next();
			return $this->present( $row );
		} catch ( \Throwable $error ) {
			$row['status'] = 'uncertain';
			return $this->present( $this->state->complete( $row ) );
		}
	}

	private function record_interrupted_item( array &$row ) {
		if ( ! isset( $row['in_flight'] ) ) { return; }
		$index = (int) $row['in_flight'];
		$row['results'][] = array( 'attachment_id' => (int) ( $row['members'][$index]['attachment_id'] ?? 0 ), 'status' => 'uncertain', 'code' => 'interrupted_effect' );
		$row['cursor'] = max( (int) $row['cursor'], $index + 1 );
		++$row['failed'];
		unset( $row['in_flight'] );
	}

	public function retained_status( $id ) {
		return Mutation_Lock::run( 'storage', function () use ( $id ) {
			$row = $this->state->retained( $id );
			if ( ! is_array( $row ) ) { return null; }
			// Holding the worker mutex proves an in-flight checkpoint was abandoned.
			if ( isset( $row['in_flight'] ) ) { $this->record_interrupted_item( $row ); $row['status'] = 'uncertain'; }
			return $this->present( $row );
		} );
	}

	private function member_fingerprint( $id ) {
		$file = function_exists( 'get_attached_file' ) ? get_attached_file( $id, true ) : '';
		$locations = $this->memberships->folder_for_object( $id );
		return hash( 'sha256', serialize( array( get_post_meta( $id, '_wp_attached_file', true ), $file && is_file( $file ) ? hash_file( 'sha256', $file ) : '', $this->maps->find_by_attachment( $id ), $locations ) ) );
	}

	/**
	 * @param int $folder_id Media folder id.
	 * @return bool
	 */
	public function is_folder_locked( $folder_id ) {
		return $this->state->is_folder_locked( $folder_id );
	}

	/**
	 * Plan the offload root plus descendants with nested prefixes matching the tree.
	 * The transfer root always sits at the connection root (no phantom parent prefix).
	 *
	 * @param int    $root_id     Transfer root folder id.
	 * @param string $root_prefix Destination prefix for the root (ending with /).
	 * @return array<int, array{id:int,prefix:string,is_root:bool,folder:array}>
	 */
	private function plan_offload_nodes( $root_id, $root_prefix ) {
		$root_id     = (int) $root_id;
		$root_prefix = (string) $root_prefix;
		if ( '' !== $root_prefix && '/' !== substr( $root_prefix, -1 ) ) {
			$root_prefix .= '/';
		}

		$by_parent = array();
		$by_id     = array();
		foreach ( $this->folders->list_flat() as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$id           = isset( $row['id'] ) ? (int) $row['id'] : 0;
			$by_id[ $id ] = $row;
			$parent       = isset( $row['parent_id'] ) && null !== $row['parent_id'] && '' !== $row['parent_id']
				? (int) $row['parent_id']
				: 0;
			if ( ! isset( $by_parent[ $parent ] ) ) {
				$by_parent[ $parent ] = array();
			}
			$by_parent[ $parent ][] = $id;
		}

		$nodes = array();
		$queue = array(
			array(
				'id'      => $root_id,
				'prefix'  => $root_prefix,
				'is_root' => true,
			),
		);

		while ( ! empty( $queue ) ) {
			$current = array_shift( $queue );
			$id      = (int) $current['id'];
			if ( ! isset( $by_id[ $id ] ) ) {
				continue;
			}
			$nodes[]  = array(
				'id'      => $id,
				'prefix'  => (string) $current['prefix'],
				'is_root' => ! empty( $current['is_root'] ),
				'folder'  => $by_id[ $id ],
			);
			$children = isset( $by_parent[ $id ] ) ? $by_parent[ $id ] : array();
			foreach ( $children as $child_id ) {
				$child_id = (int) $child_id;
				if ( ! isset( $by_id[ $child_id ] ) ) {
					continue;
				}
				$slug         = isset( $by_id[ $child_id ]['slug'] ) ? (string) $by_id[ $child_id ]['slug'] : '';
				$child_prefix = (string) $current['prefix'] . ( '' !== $slug ? $slug . '/' : 'folder/' );
				$queue[]      = array(
					'id'      => $child_id,
					'prefix'  => $child_prefix,
					'is_root' => false,
				);
			}
		}

		return $nodes;
	}

	/**
	 * Refuse when a planned destination prefix is unmanaged or owned by another folder.
	 *
	 * @param string $connection_id Storage connection id.
	 * @param array  $nodes         Planned offload nodes.
	 * @return \WP_Error|array{code:string,message:string}|null
	 */
	private function destination_collision( $connection_id, array $nodes ) {
		$offload_ids = array();
		foreach ( $nodes as $node ) {
			$offload_ids[ (int) $node['id'] ] = true;
		}

		foreach ( $nodes as $node ) {
			$prefix = isset( $node['prefix'] ) ? (string) $node['prefix'] : '';
			if ( '' === $prefix ) {
				continue;
			}
			foreach ( $this->folders->list_for_connection( $connection_id ) as $row ) {
				if ( ! is_array( $row ) ) {
					continue;
				}
				if ( isset( $offload_ids[ (int) $row['id'] ] ) ) {
					continue;
				}
				if ( $prefix === (string) $row['remote_prefix'] ) {
					return $this->prefix_exists_error();
				}
			}
		}

		$adapter = $this->list_adapter_for( $connection_id );
		if ( null === $adapter ) {
			return null;
		}

		foreach ( $nodes as $node ) {
			$prefix = isset( $node['prefix'] ) ? (string) $node['prefix'] : '';
			if ( '' === $prefix ) {
				continue;
			}
			if ( method_exists( $adapter, 'list_page' ) && ( null !== $this->list_adapter_factory || function_exists( 'wp_remote_request' ) ) ) {
				$page = $adapter->list_page( $prefix, '', 1 );
				if ( $this->is_error( $page ) ) { return $this->error( 'wpchill_folders_transfer_destination_unconfirmed', 'Destination prefix could not be inspected.' ); }
				if ( ! empty( $page['entries'] ) ) { return $this->prefix_exists_error(); }
				continue;
			}
			$children = $adapter->list_children( $this->parent_prefix( $prefix ) );
			if ( ! is_array( $children ) ) {
				continue;
			}
			foreach ( $children as $child ) {
				if ( ! is_array( $child ) ) {
					continue;
				}
				$kind = isset( $child['kind'] ) ? (string) $child['kind'] : '';
				$key  = isset( $child['key'] ) ? (string) $child['key'] : '';
				if ( 'prefix' === $kind && $prefix === $key ) {
					return $this->prefix_exists_error();
				}
			}
		}

		return null;
	}

	/**
	 * @param string $connection_id Storage connection id.
	 * @return Source_Group_List_Adapter|null
	 */
	private function list_adapter_for( $connection_id ) {
		if ( is_callable( $this->list_adapter_factory ) ) {
			$adapter = call_user_func( $this->list_adapter_factory, $connection_id );
			return $adapter instanceof Source_Group_List_Adapter ? $adapter : null;
		}

		$connection = $this->connections->find( $connection_id );
		if ( ! is_array( $connection ) ) {
			return null;
		}

		return new S3_Compatible_Source_Group_List_Adapter( $connection );
	}

	/**
	 * @param string $prefix Remote prefix ending with /.
	 * @return string Parent prefix, or empty at the connection root.
	 */
	private function parent_prefix( $prefix ) {
		$trimmed = trim( str_replace( '\\', '/', (string) $prefix ), '/' );
		if ( '' === $trimmed || false === strpos( $trimmed, '/' ) ) {
			return '';
		}
		$parts = explode( '/', $trimmed );
		array_pop( $parts );
		if ( array() === $parts ) {
			return '';
		}
		return implode( '/', $parts ) . '/';
	}

	/**
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private function prefix_exists_error() {
		return $this->error(
			'wpchill_folders_prefix_exists',
			$this->translate( 'That remote prefix already exists on this storage connection.' ),
			409
		);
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
	 * Root folder id plus descendant folder ids.
	 *
	 * @param int $folder_id Media folder id.
	 * @return int[]
	 */
	private function collect_subtree_ids( $folder_id ) {
		$folder_id = (int) $folder_id;
		$by_parent = array();
		foreach ( $this->folders->list_flat() as $row ) {
			if ( ! is_array( $row ) || ! isset( $row['id'] ) ) {
				continue;
			}
			$parent_key = null === $row['parent_id'] ? 0 : (int) $row['parent_id'];
			if ( ! isset( $by_parent[ $parent_key ] ) ) {
				$by_parent[ $parent_key ] = array();
			}
			$by_parent[ $parent_key ][] = (int) $row['id'];
		}

		$out   = array( $folder_id );
		$stack = isset( $by_parent[ $folder_id ] ) ? $by_parent[ $folder_id ] : array();
		while ( ! empty( $stack ) ) {
			$current = (int) array_pop( $stack );
			$out[]   = $current;
			if ( isset( $by_parent[ $current ] ) ) {
				foreach ( $by_parent[ $current ] as $child_id ) {
					$stack[] = (int) $child_id;
				}
			}
		}

		return $out;
	}

	/**
	 * Local parent after onload: keep parent when it is also onloaded or already local; else local root.
	 *
	 * @param array $folder  Presented folder row.
	 * @param int[] $subtree Folder ids included in this onload.
	 * @return int|null
	 */
	private function onload_target_parent( array $folder, array $subtree ) {
		$parent_id = isset( $folder['parent_id'] ) && null !== $folder['parent_id']
			? (int) $folder['parent_id']
			: null;
		if ( null === $parent_id || $parent_id <= 0 ) {
			return null;
		}
		if ( in_array( $parent_id, $subtree, true ) ) {
			return $parent_id;
		}
		$parent = $this->folders->find( $parent_id );
		if ( null === $parent ) {
			return null;
		}
		if ( $this->folders->has_storage_residence( $parent ) ) {
			return null;
		}
		return $parent_id;
	}

	/**
	 * @param string   $name          Folder name.
	 * @param int|null $target_parent Destination local parent id (null = root).
	 * @param int[]    $subtree       Folders being onloaded (excluded from collision).
	 * @return \WP_Error|array{code:string,message:string}|null
	 */
	private function local_name_collision( $name, $target_parent, array $subtree ) {
		$name = (string) $name;
		foreach ( $this->folders->list_flat() as $row ) {
			if ( ! is_array( $row ) || ! isset( $row['id'], $row['name'] ) ) {
				continue;
			}
			$id = (int) $row['id'];
			if ( in_array( $id, $subtree, true ) ) {
				continue;
			}
			if ( $this->folders->has_storage_residence( $row ) ) {
				continue;
			}
			$row_parent = isset( $row['parent_id'] ) && null !== $row['parent_id']
				? (int) $row['parent_id']
				: null;
			if ( $row_parent !== $target_parent ) {
				continue;
			}
			if ( (string) $row['name'] === $name ) {
				return $this->error(
					'wpchill_folders_transfer_name_collision',
					$this->translate( 'A local media folder with that name already exists.' ),
					409
				);
			}
		}
		return null;
	}

	/**
	 * @param int[] $subtree Folder ids.
	 * @return array<int, array{attachment_id:int,destination_key:string,connection_id?:string}>
	 */
	private function build_onload_members( array $subtree ) {
		$out = array();
		$seen = array();
		foreach ( $subtree as $folder_id ) {
			$rows = $this->memberships->list_objects( (int) $folder_id );
			if ( ! is_array( $rows ) ) {
				continue;
			}
			foreach ( $rows as $row ) {
				if ( ! is_array( $row ) ) {
					continue;
				}
				$id = isset( $row['object_id'] ) ? (int) $row['object_id'] : 0;
				if ( $id <= 0 || isset( $seen[ $id ] ) ) {
					continue;
				}
				$map = $this->maps->find_by_attachment( $id );
				if ( null === $map ) {
					continue;
				}
				$seen[ $id ] = true;
				$out[]       = array(
					'attachment_id'   => $id,
					'destination_key' => (string) $map['key'],
					'connection_id'   => (string) $map['connection_id'],
				);
			}
		}
		return $out;
	}

	/**
	 * @param int $folder_id Root folder id.
	 * @return string
	 */
	private function connection_id_from_members( $folder_id ) {
		$members = $this->build_onload_members( $this->collect_subtree_ids( (int) $folder_id ) );
		if ( empty( $members ) ) {
			return '';
		}
		return isset( $members[0]['connection_id'] ) ? (string) $members[0]['connection_id'] : '';
	}

	/**
	 * Entire Media Library: destination keys stay the uploads-relative attached file path.
	 *
	 * @return array<int, array{attachment_id:int,destination_key:string}>
	 */
	private function build_library_members() {
		$rows = $this->memberships->list_objects( 'all' );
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
			$relative = '';
			if ( function_exists( 'get_post_meta' ) ) {
				$raw      = get_post_meta( $id, '_wp_attached_file', true );
				$relative = ltrim( str_replace( '\\', '/', (string) $raw ), '/' );
			}
			if ( '' === $relative || '/' === substr( $relative, -1 ) ) {
				continue;
			}
			$out[] = array(
				'attachment_id'   => $id,
				'destination_key' => $relative,
				'source_fingerprint' => $this->member_fingerprint( $id ),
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
		$folder_id = array_key_exists( 'folder_id', $row ) && null !== $row['folder_id']
			? (int) $row['folder_id']
			: null;
		if ( null !== $folder_id && $folder_id <= 0 ) {
			$folder_id = null;
		}

		return array(
			'id'            => isset( $row['id'] ) ? (string) $row['id'] : '',
			'type'          => isset( $row['type'] ) ? (string) $row['type'] : '',
			'connection_id' => isset( $row['connection_id'] ) ? (string) $row['connection_id'] : '',
			'folder_id'     => $folder_id,
			'processed'     => isset( $row['processed'] ) ? (int) $row['processed'] : 0,
			'failed'        => isset( $row['failed'] ) ? (int) $row['failed'] : 0,
			'skipped'       => isset( $row['skipped'] ) ? (int) $row['skipped'] : 0,
			'total'         => isset( $row['total'] ) ? (int) $row['total'] : 0,
			'status'        => isset( $row['status'] ) ? (string) $row['status'] : '',
			'code'          => $row['code'] ?? '',
			'results'       => $row['results'] ?? array(),
			'remaining'     => max( 0, (int) ( $row['total'] ?? 0 ) - (int) ( $row['cursor'] ?? 0 ) ),
			'expires_at'    => (int) ( $row['expires_at'] ?? 0 ),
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
