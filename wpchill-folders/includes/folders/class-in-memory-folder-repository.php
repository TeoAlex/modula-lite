<?php
/**
 * In-memory folder repository (tests / no $wpdb).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Folders;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Folder_Repository
 */
final class In_Memory_Folder_Repository implements Folder_Repository {

	/**
	 * @var array<int, array>
	 */
	private $rows = array();

	/**
	 * @var int
	 */
	private $next_id = 1;

	/**
	 * {@inheritdoc}
	 */
	public function insert( array $row ) {
		$id                   = $this->next_id++;
		$row['id']            = $id;
		$row['parent_id']     = array_key_exists( 'parent_id', $row ) ? $row['parent_id'] : null;
		$row['menu_order']    = isset( $row['menu_order'] ) ? (int) $row['menu_order'] : 0;
		$row['owner_user_id'] = array_key_exists( 'owner_user_id', $row ) ? $row['owner_user_id'] : null;
		$row['connection_id'] = array_key_exists( 'connection_id', $row ) && null !== $row['connection_id'] && '' !== (string) $row['connection_id']
			? (string) $row['connection_id']
			: null;
		$row['remote_prefix'] = array_key_exists( 'remote_prefix', $row ) && null !== $row['remote_prefix'] && '' !== (string) $row['remote_prefix']
			? (string) $row['remote_prefix']
			: null;
		$row['color']         = array_key_exists( 'color', $row ) && null !== $row['color'] && '' !== (string) $row['color']
			? (string) $row['color']
			: null;
		$this->rows[ $id ]    = $row;
		return $this->rows[ $id ];
	}

	/**
	 * {@inheritdoc}
	 */
	public function find( $id ) {
		$id = (int) $id;
		return isset( $this->rows[ $id ] ) ? $this->rows[ $id ] : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function all_flat() {
		$rows = array_values( $this->rows );
		usort(
			$rows,
			static function ( $a, $b ) {
				$order = ( (int) $a['menu_order'] ) <=> ( (int) $b['menu_order'] );
				if ( 0 !== $order ) {
					return $order;
				}
				return ( (int) $a['id'] ) <=> ( (int) $b['id'] );
			}
		);
		return $rows;
	}

	/**
	 * {@inheritdoc}
	 */
	public function update( $id, array $data ) {
		$id = (int) $id;
		if ( ! isset( $this->rows[ $id ] ) ) {
			return null;
		}
		$this->rows[ $id ] = array_merge( $this->rows[ $id ], $data );
		return $this->rows[ $id ];
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( $id ) {
		$id = (int) $id;
		if ( ! isset( $this->rows[ $id ] ) ) {
			return false;
		}
		unset( $this->rows[ $id ] );
		return true;
	}
}
