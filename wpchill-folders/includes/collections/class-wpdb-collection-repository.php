<?php
/**
 * $wpdb-backed collection repository.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Collections;

defined( 'ABSPATH' ) || exit;

/**
 * Class Wpdb_Collection_Repository
 */
final class Wpdb_Collection_Repository implements Collection_Repository {

	/**
	 * @return string
	 */
	private function table() {
		global $wpdb;
		return $wpdb->prefix . 'wpchill_collections';
	}

	/**
	 * @return string
	 */
	private function labels_table() {
		global $wpdb;
		return $wpdb->prefix . 'wpchill_collection_labels';
	}

	/**
	 * {@inheritdoc}
	 */
	public function insert( array $row ) {
		global $wpdb;

		$wpdb->insert(
			$this->table(),
			array(
				'name'       => $row['name'],
				'slug'       => $row['slug'],
				'color'      => isset( $row['color'] ) ? (string) $row['color'] : '',
				'menu_order' => isset( $row['menu_order'] ) ? (int) $row['menu_order'] : 0,
			),
			array( '%s', '%s', '%s', '%d' )
		);

		return $this->find( (int) $wpdb->insert_id );
	}

	/**
	 * {@inheritdoc}
	 */
	public function find( $id ) {
		global $wpdb;
		$id = (int) $id;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name is fixed prefix + constant.
		$row = $wpdb->get_row( $wpdb->prepare( 'SELECT * FROM ' . $this->table() . ' WHERE id = %d', $id ), ARRAY_A );
		return is_array( $row ) ? $this->normalize( $row ) : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function all() {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_results( 'SELECT * FROM ' . $this->table() . ' ORDER BY menu_order ASC, id ASC', ARRAY_A );
		if ( ! is_array( $rows ) ) {
			return array();
		}
		return array_map( array( $this, 'normalize' ), $rows );
	}

	/**
	 * {@inheritdoc}
	 */
	public function update( $id, array $data ) {
		global $wpdb;
		$id     = (int) $id;
		$fields = array();
		$formats = array();

		if ( array_key_exists( 'name', $data ) ) {
			$fields['name'] = $data['name'];
			$formats[]      = '%s';
		}
		if ( array_key_exists( 'slug', $data ) ) {
			$fields['slug'] = $data['slug'];
			$formats[]      = '%s';
		}
		if ( array_key_exists( 'color', $data ) ) {
			$fields['color'] = (string) $data['color'];
			$formats[]       = '%s';
		}
		if ( array_key_exists( 'menu_order', $data ) ) {
			$fields['menu_order'] = (int) $data['menu_order'];
			$formats[]            = '%d';
		}

		if ( ! empty( $fields ) ) {
			$wpdb->update( $this->table(), $fields, array( 'id' => $id ), $formats, array( '%d' ) );
		}

		return $this->find( $id );
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( $id ) {
		global $wpdb;
		$id = (int) $id;
		$this->clear_labels( $id );
		$result = $wpdb->delete( $this->table(), array( 'id' => $id ), array( '%d' ) );
		return false !== $result && $result > 0;
	}

	/**
	 * {@inheritdoc}
	 */
	public function add_label( $collection_id, $object_id, $object_type = 'attachment' ) {
		global $wpdb;

		$collection_id = (int) $collection_id;
		$object_id     = (int) $object_id;
		$object_type   = (string) $object_type;
		$existing      = $this->find_label( $collection_id, $object_id, $object_type );
		if ( null !== $existing ) {
			return $existing;
		}

		$wpdb->insert(
			$this->labels_table(),
			array(
				'collection_id' => $collection_id,
				'object_id'     => $object_id,
				'object_type'   => $object_type,
			),
			array( '%d', '%d', '%s' )
		);

		$found = $this->find_label( $collection_id, $object_id, $object_type );
		if ( null !== $found ) {
			return $found;
		}

		return array(
			'id'            => (int) $wpdb->insert_id,
			'collection_id' => $collection_id,
			'object_id'     => $object_id,
			'object_type'   => $object_type,
		);
	}

	/**
	 * {@inheritdoc}
	 */
	public function remove_label( $collection_id, $object_id, $object_type = 'attachment' ) {
		global $wpdb;
		$result = $wpdb->delete(
			$this->labels_table(),
			array(
				'collection_id' => (int) $collection_id,
				'object_id'     => (int) $object_id,
				'object_type'   => (string) $object_type,
			),
			array( '%d', '%d', '%s' )
		);
		return false === $result ? 0 : (int) $result;
	}

	/**
	 * {@inheritdoc}
	 */
	public function clear_labels( $collection_id ) {
		global $wpdb;
		$result = $wpdb->delete(
			$this->labels_table(),
			array( 'collection_id' => (int) $collection_id ),
			array( '%d' )
		);
		return false === $result ? 0 : (int) $result;
	}

	/**
	 * {@inheritdoc}
	 */
	public function object_ids( $collection_id, $object_type = 'attachment' ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_col(
			$wpdb->prepare(
				'SELECT object_id FROM ' . $this->labels_table() . ' WHERE collection_id = %d AND object_type = %s ORDER BY object_id ASC',
				(int) $collection_id,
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
	public function collection_ids_for_object( $object_id, $object_type = 'attachment' ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$rows = $wpdb->get_col(
			$wpdb->prepare(
				'SELECT collection_id FROM ' . $this->labels_table() . ' WHERE object_id = %d AND object_type = %s ORDER BY collection_id ASC',
				(int) $object_id,
				(string) $object_type
			)
		);
		if ( ! is_array( $rows ) ) {
			return array();
		}
		return array_map( 'intval', $rows );
	}

	/**
	 * @param int    $collection_id Collection id.
	 * @param int    $object_id     Object id.
	 * @param string $object_type   Object type.
	 * @return array|null
	 */
	private function find_label( $collection_id, $object_id, $object_type ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$row = $wpdb->get_row(
			$wpdb->prepare(
				'SELECT * FROM ' . $this->labels_table() . ' WHERE collection_id = %d AND object_id = %d AND object_type = %s LIMIT 1',
				(int) $collection_id,
				(int) $object_id,
				(string) $object_type
			),
			ARRAY_A
		);
		if ( ! is_array( $row ) ) {
			return null;
		}
		return array(
			'id'            => (int) $row['id'],
			'collection_id' => (int) $row['collection_id'],
			'object_id'     => (int) $row['object_id'],
			'object_type'   => (string) $row['object_type'],
		);
	}

	/**
	 * @param array $row DB row.
	 * @return array
	 */
	private function normalize( array $row ) {
		return array(
			'id'         => (int) $row['id'],
			'name'       => (string) $row['name'],
			'slug'       => (string) $row['slug'],
			'color'      => (string) $row['color'],
			'menu_order' => (int) $row['menu_order'],
		);
	}
}
