<?php
/**
 * In-memory membership repository (tests / no $wpdb).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Memberships;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Membership_Repository
 */
final class In_Memory_Membership_Repository implements Membership_Repository {

	/**
	 * @var array<string, array>
	 */
	private $by_object = array();

	/**
	 * @var int
	 */
	private $next_id = 1;

	/**
	 * @param int    $object_id   Object id.
	 * @param string $object_type Object type.
	 * @return string
	 */
	private function object_key( $object_id, $object_type ) {
		return $object_type . ':' . (int) $object_id;
	}

	/**
	 * {@inheritdoc}
	 */
	public function assign( $folder_id, $object_id, $object_type = 'attachment' ) {
		$this->clear_for_object( $object_id, $object_type );

		$key = $this->object_key( $object_id, $object_type );
		$row = array(
			'id'          => $this->next_id++,
			'folder_id'   => (int) $folder_id,
			'object_id'   => (int) $object_id,
			'object_type' => (string) $object_type,
		);

		$this->by_object[ $key ] = $row;
		return $row;
	}

	/**
	 * {@inheritdoc}
	 */
	public function clear_for_object( $object_id, $object_type = 'attachment' ) {
		$key = $this->object_key( $object_id, $object_type );
		if ( ! isset( $this->by_object[ $key ] ) ) {
			return 0;
		}
		unset( $this->by_object[ $key ] );
		return 1;
	}

	/**
	 * {@inheritdoc}
	 */
	public function clear_for_folder( $folder_id ) {
		$folder_id = (int) $folder_id;
		$removed   = 0;
		foreach ( $this->by_object as $key => $row ) {
			if ( (int) $row['folder_id'] === $folder_id ) {
				unset( $this->by_object[ $key ] );
				++$removed;
			}
		}
		return $removed;
	}

	/**
	 * {@inheritdoc}
	 */
	public function folder_for_object( $object_id, $object_type = 'attachment' ) {
		$key = $this->object_key( $object_id, $object_type );
		if ( ! isset( $this->by_object[ $key ] ) ) {
			return null;
		}
		return (int) $this->by_object[ $key ]['folder_id'];
	}

	/**
	 * {@inheritdoc}
	 */
	public function object_ids_in_folder( $folder_id, $object_type = 'attachment' ) {
		$folder_id = (int) $folder_id;
		$ids       = array();
		foreach ( $this->by_object as $row ) {
			if ( (int) $row['folder_id'] === $folder_id && $row['object_type'] === $object_type ) {
				$ids[] = (int) $row['object_id'];
			}
		}
		sort( $ids );
		return $ids;
	}

	/**
	 * {@inheritdoc}
	 */
	public function folder_map_for_type( $object_type = 'attachment' ) {
		$map = array();
		foreach ( $this->by_object as $row ) {
			if ( $row['object_type'] !== $object_type ) {
				continue;
			}
			$map[ (int) $row['object_id'] ] = (int) $row['folder_id'];
		}
		return $map;
	}

	/**
	 * {@inheritdoc}
	 */
	public function counts_by_folder( $object_type = 'attachment' ) {
		$counts = array();
		foreach ( $this->by_object as $row ) {
			if ( $row['object_type'] !== $object_type ) {
				continue;
			}
			$folder_id = (int) $row['folder_id'];
			if ( ! isset( $counts[ $folder_id ] ) ) {
				$counts[ $folder_id ] = 0;
			}
			++$counts[ $folder_id ];
		}
		return $counts;
	}
}
