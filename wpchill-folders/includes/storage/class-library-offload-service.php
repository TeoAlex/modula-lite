<?php
/**
 * Library offload: copy existing Media Library attachments onto a storage connection.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

use WPChill\Folders\Memberships\Membership_Service;

defined( 'ABSPATH' ) || exit;

/**
 * Class Library_Offload_Service
 */
final class Library_Offload_Service {

	const SCOPE_SELECTION = 'selection';
	const SCOPE_VIEW      = 'view';
	const SCOPE_LIBRARY   = 'library';

	const DEFAULT_LIMIT = 25;

	/**
	 * @var Offload_Transfer_Service
	 */
	private $transfer;

	/**
	 * @var Provider_Map_Repository
	 */
	private $maps;

	/**
	 * @var Membership_Service
	 */
	private $memberships;

	/**
	 * @var Connection_Service
	 */
	private $connections;

	/**
	 * @param Offload_Transfer_Service $transfer    Offload transfer (put, ingest, sizes).
	 * @param Provider_Map_Repository  $maps        Provider maps.
	 * @param Membership_Service       $memberships Folder membership listing.
	 * @param Connection_Service       $connections Connections.
	 */
	public function __construct(
		Offload_Transfer_Service $transfer,
		Provider_Map_Repository $maps,
		Membership_Service $memberships,
		Connection_Service $connections
	) {
		$this->transfer    = $transfer;
		$this->maps        = $maps;
		$this->memberships = $memberships;
		$this->connections = $connections;
	}

	/**
	 * Offload a selection, the current All / media-folder view, or the entire library.
	 *
	 * @param string $connection_id Storage connection id.
	 * @param string $scope         selection|view|library.
	 * @param array  $args          attachment_ids, folder, after, limit.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function offload( $connection_id, $scope, array $args = array() ) {
		$connection_id = (string) $connection_id;
		$scope         = (string) $scope;

		if ( '' === $connection_id ) {
			return $this->error( 'wpchill_folders_offload_invalid', __( 'Storage connection is required.', 'wpchill-folders' ) );
		}

		$connection = $this->connections->find( $connection_id );
		if ( null === $connection ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ), 404 );
		}

		$ids = $this->resolve_ids( $scope, $args );
		if ( $this->is_error( $ids ) ) {
			return $ids;
		}

		$after = isset( $args['after'] ) ? (int) $args['after'] : 0;
		$limit = isset( $args['limit'] ) ? (int) $args['limit'] : 0;
		if ( $limit <= 0 ) {
			$limit = self::SCOPE_SELECTION === $scope ? count( $ids ) : self::DEFAULT_LIMIT;
		}
		if ( $limit <= 0 ) {
			$limit = self::DEFAULT_LIMIT;
		}

		sort( $ids, SORT_NUMERIC );

		$batch = array();
		foreach ( $ids as $id ) {
			if ( $id <= $after ) {
				continue;
			}
			$batch[] = $id;
			if ( count( $batch ) >= $limit ) {
				break;
			}
		}

		$offloaded = array();
		$skipped   = array();
		$errors    = array();
		$last      = $after;

		foreach ( $batch as $id ) {
			$last = $id;
			if ( null !== $this->maps->find_by_attachment( $id ) ) {
				$skipped[] = $id;
				continue;
			}

			$result = $this->transfer->offload_existing( $connection_id, $id );
			if ( $this->is_error( $result ) ) {
				$errors[] = array(
					'attachment_id' => $id,
					'code'          => $this->error_code( $result ),
					'message'       => $this->error_message( $result ),
				);
				continue;
			}

			$offloaded[] = $id;
		}

		$remaining = 0;
		foreach ( $ids as $id ) {
			if ( $id > $last ) {
				++$remaining;
			}
		}

		return array(
			'offloaded' => $offloaded,
			'skipped'   => $skipped,
			'errors'    => $errors,
			'after'     => $last,
			'remaining' => $remaining,
			'done'      => 0 === $remaining,
		);
	}

	/**
	 * @param string $scope selection|view|library.
	 * @param array  $args  Request args.
	 * @return int[]|\WP_Error|array{code:string,message:string}
	 */
	private function resolve_ids( $scope, array $args ) {
		if ( self::SCOPE_SELECTION === $scope ) {
			$raw = isset( $args['attachment_ids'] ) && is_array( $args['attachment_ids'] )
				? $args['attachment_ids']
				: array();
			$ids = array();
			foreach ( $raw as $id ) {
				$id = (int) $id;
				if ( $id > 0 ) {
					$ids[ $id ] = $id;
				}
			}
			$ids = array_values( $ids );
			if ( array() === $ids ) {
				return $this->error(
					'wpchill_folders_offload_empty_selection',
					__( 'Select attachments to offload.', 'wpchill-folders' )
				);
			}
			return $ids;
		}

		if ( self::SCOPE_VIEW === $scope ) {
			if ( ! array_key_exists( 'folder', $args ) || null === $args['folder'] || '' === $args['folder'] ) {
				return $this->error(
					'wpchill_folders_offload_invalid',
					__( 'A media-folder or All view is required.', 'wpchill-folders' )
				);
			}
			return $this->ids_from_folder( $args['folder'] );
		}

		if ( self::SCOPE_LIBRARY === $scope ) {
			return $this->ids_from_folder( 'all' );
		}

		return $this->error(
			'wpchill_folders_offload_invalid',
			__( 'Unknown library offload scope.', 'wpchill-folders' )
		);
	}

	/**
	 * @param string|int $folder all|uncategorized|folder id.
	 * @return int[]
	 */
	private function ids_from_folder( $folder ) {
		$rows = $this->memberships->list_objects( $folder );
		$ids  = array();
		if ( ! is_array( $rows ) ) {
			return $ids;
		}
		foreach ( $rows as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$id = isset( $row['object_id'] ) ? (int) $row['object_id'] : 0;
			if ( $id > 0 ) {
				$ids[] = $id;
			}
		}
		return $ids;
	}

	/**
	 * @param mixed $value Error value.
	 * @return string
	 */
	private function error_code( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return (string) $value->get_error_code();
		}
		return isset( $value['code'] ) ? (string) $value['code'] : 'wpchill_folders_offload_failed';
	}

	/**
	 * @param mixed $value Error value.
	 * @return string
	 */
	private function error_message( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return (string) $value->get_error_message();
		}
		return isset( $value['message'] ) ? (string) $value['message'] : '';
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
