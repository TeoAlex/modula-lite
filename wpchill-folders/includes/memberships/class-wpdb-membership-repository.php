<?php
/**
 * $wpdb-backed membership repository.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Memberships;

defined( 'ABSPATH' ) || exit;

/**
 * Class Wpdb_Membership_Repository
 */
final class Wpdb_Membership_Repository implements Membership_Repository {

	/**
	 * @return string
	 */
	private function table() {
		global $wpdb;
		return $wpdb->prefix . 'wpchill_folder_memberships';
	}

	/**
	 * {@inheritdoc}
	 */
	public function assign( $folder_id, $object_id, $object_type = 'attachment' ) {
		global $wpdb;

		$this->clear_for_object( $object_id, $object_type );

		$wpdb->insert(
			$this->table(),
			array(
				'folder_id'   => (int) $folder_id,
				'object_id'   => (int) $object_id,
				'object_type' => (string) $object_type,
			),
			array( '%d', '%d', '%s' )
		);

		$id = (int) $wpdb->insert_id;
		return array(
			'id'          => $id,
			'folder_id'   => (int) $folder_id,
			'object_id'   => (int) $object_id,
			'object_type' => (string) $object_type,
		);
	}

	/**
	 * {@inheritdoc}
	 */
	public function clear_for_object( $object_id, $object_type = 'attachment' ) {
		global $wpdb;
		$result = $wpdb->delete(
			$this->table(),
			array(
				'object_id'   => (int) $object_id,
				'object_type' => (string) $object_type,
			),
			array( '%d', '%s' )
		);
		return false === $result ? 0 : (int) $result;
	}

	/**
	 * {@inheritdoc}
	 */
	public function clear_for_folder( $folder_id ) {
		global $wpdb;
		$result = $wpdb->delete(
			$this->table(),
			array( 'folder_id' => (int) $folder_id ),
			array( '%d' )
		);
		return false === $result ? 0 : (int) $result;
	}

	/**
	 * {@inheritdoc}
	 */
	public function folder_for_object( $object_id, $object_type = 'attachment' ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name is fixed prefix + constant.
		$folder_id = $wpdb->get_var(
			$wpdb->prepare(
				'SELECT folder_id FROM ' . $this->table() . ' WHERE object_id = %d AND object_type = %s LIMIT 1',
				(int) $object_id,
				(string) $object_type
			)
		);
		return null === $folder_id ? null : (int) $folder_id;
	}

	/**
	 * {@inheritdoc}
	 */
	public function object_ids_in_folder( $folder_id, $object_type = 'attachment' ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_col(
			$wpdb->prepare(
				'SELECT object_id FROM ' . $this->table() . ' WHERE folder_id = %d AND object_type = %s ORDER BY object_id ASC',
				(int) $folder_id,
				(string) $object_type
			)
		);
		if ( ! is_array( $rows ) ) {
			return array();
		}
		return array_map( 'intval', $rows );
	}

	/**
	 * {@inheritdoc}
	 */
	public function folder_map_for_type( $object_type = 'attachment' ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT object_id, folder_id FROM ' . $this->table() . ' WHERE object_type = %s',
				(string) $object_type
			),
			ARRAY_A
		);
		if ( ! is_array( $rows ) ) {
			return array();
		}
		$map = array();
		foreach ( $rows as $row ) {
			$map[ (int) $row['object_id'] ] = (int) $row['folder_id'];
		}
		return $map;
	}

	/**
	 * {@inheritdoc}
	 */
	public function counts_by_folder( $object_type = 'attachment' ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT folder_id, COUNT(*) AS object_count FROM ' . $this->table() . ' WHERE object_type = %s GROUP BY folder_id',
				(string) $object_type
			),
			ARRAY_A
		);
		if ( ! is_array( $rows ) ) {
			return array();
		}
		$counts = array();
		foreach ( $rows as $row ) {
			$counts[ (int) $row['folder_id'] ] = (int) $row['object_count'];
		}
		return $counts;
	}
}
