<?php
/**
 * $wpdb-backed folder repository.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Folders;

defined( 'ABSPATH' ) || exit;

/**
 * Class Wpdb_Folder_Repository
 */
final class Wpdb_Folder_Repository implements Folder_Repository {

	/**
	 * @return string
	 */
	private function table() {
		global $wpdb;
		return $wpdb->prefix . 'wpchill_folders';
	}

	/**
	 * {@inheritdoc}
	 */
	public function insert( array $row ) {
		global $wpdb;

		$data = array(
			'name'       => $row['name'],
			'slug'       => $row['slug'],
			'menu_order' => isset( $row['menu_order'] ) ? (int) $row['menu_order'] : 0,
		);
		$formats = array( '%s', '%s', '%d' );

		if ( array_key_exists( 'parent_id', $row ) && null !== $row['parent_id'] ) {
			$data['parent_id'] = (int) $row['parent_id'];
			$formats[]         = '%d';
		}

		if ( array_key_exists( 'owner_user_id', $row ) && null !== $row['owner_user_id'] ) {
			$data['owner_user_id'] = (int) $row['owner_user_id'];
			$formats[]             = '%d';
		}

		if ( array_key_exists( 'connection_id', $row ) && null !== $row['connection_id'] && '' !== (string) $row['connection_id'] ) {
			$data['connection_id'] = (string) $row['connection_id'];
			$formats[]             = '%s';
		}

		if ( array_key_exists( 'remote_prefix', $row ) && null !== $row['remote_prefix'] && '' !== (string) $row['remote_prefix'] ) {
			$data['remote_prefix'] = (string) $row['remote_prefix'];
			$formats[]             = '%s';
		}

		if ( array_key_exists( 'color', $row ) && null !== $row['color'] && '' !== (string) $row['color'] ) {
			$data['color'] = (string) $row['color'];
			$formats[]     = '%s';
		}

		$wpdb->insert( $this->table(), $data, $formats );

		$id = (int) $wpdb->insert_id;
		return $this->find( $id );
	}

	/**
	 * {@inheritdoc}
	 */
	public function find( $id ) {
		global $wpdb;
		$id = (int) $id;
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name is fixed prefix + constant.
		$row = $wpdb->get_row( $wpdb->prepare( 'SELECT * FROM ' . $this->table() . ' WHERE id = %d', $id ), ARRAY_A );
		return $row ? $this->normalize( $row ) : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function all_flat() {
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
		$id = (int) $id;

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
		if ( array_key_exists( 'parent_id', $data ) ) {
			if ( null === $data['parent_id'] ) {
				$fields['parent_id'] = null;
				$formats[]           = null;
			} else {
				$fields['parent_id'] = (int) $data['parent_id'];
				$formats[]           = '%d';
			}
		}
		if ( array_key_exists( 'menu_order', $data ) ) {
			$fields['menu_order'] = (int) $data['menu_order'];
			$formats[]            = '%d';
		}
		if ( array_key_exists( 'owner_user_id', $data ) ) {
			$fields['owner_user_id'] = $data['owner_user_id'];
			$formats[]               = '%d';
		}
		if ( array_key_exists( 'connection_id', $data ) ) {
			$fields['connection_id'] = $data['connection_id'];
			$formats[]               = '%s';
		}
		if ( array_key_exists( 'remote_prefix', $data ) ) {
			$fields['remote_prefix'] = $data['remote_prefix'];
			$formats[]               = '%s';
		}
		if ( array_key_exists( 'color', $data ) ) {
			if ( null === $data['color'] || '' === (string) $data['color'] ) {
				$fields['color'] = null;
				$formats[]       = null;
			} else {
				$fields['color'] = (string) $data['color'];
				$formats[]       = '%s';
			}
		}

		if ( empty( $fields ) ) {
			return $this->find( $id );
		}

		$wpdb->update( $this->table(), $fields, array( 'id' => $id ), $formats, array( '%d' ) );
		return $this->find( $id );
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( $id ) {
		global $wpdb;
		$id     = (int) $id;
		$result = $wpdb->delete( $this->table(), array( 'id' => $id ), array( '%d' ) );
		return false !== $result && $result > 0;
	}

	/**
	 * @param array $row DB row.
	 * @return array
	 */
	private function normalize( array $row ) {
		return array(
			'id'            => (int) $row['id'],
			'name'          => (string) $row['name'],
			'slug'          => (string) $row['slug'],
			'parent_id'     => null === $row['parent_id'] ? null : (int) $row['parent_id'],
			'menu_order'    => (int) $row['menu_order'],
			'owner_user_id' => null === $row['owner_user_id'] ? null : (int) $row['owner_user_id'],
			'connection_id' => empty( $row['connection_id'] ) ? null : (string) $row['connection_id'],
			'remote_prefix' => empty( $row['remote_prefix'] ) ? null : (string) $row['remote_prefix'],
			'color'         => empty( $row['color'] ) ? null : (string) $row['color'],
		);
	}
}
