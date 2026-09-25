<?php
/**
 * In-memory collection repository (tests / no $wpdb).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Collections;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Collection_Repository
 */
final class In_Memory_Collection_Repository implements Collection_Repository {

	/**
	 * @var array<int, array>
	 */
	private $rows = array();

	/**
	 * @var array<int, array>
	 */
	private $labels = array();

	/**
	 * @var int
	 */
	private $next_id = 1;

	/**
	 * @var int
	 */
	private $next_label_id = 1;

	/**
	 * {@inheritdoc}
	 */
	public function insert( array $row ) {
		$id                  = $this->next_id++;
		$row['id']           = $id;
		$row['menu_order']   = isset( $row['menu_order'] ) ? (int) $row['menu_order'] : 0;
		$row['color']        = isset( $row['color'] ) ? (string) $row['color'] : '';
		$this->rows[ $id ]   = $row;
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
	public function all() {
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
		$this->clear_labels( $id );
		return true;
	}

	/**
	 * {@inheritdoc}
	 */
	public function add_label( $collection_id, $object_id, $object_type = 'attachment' ) {
		$collection_id = (int) $collection_id;
		$object_id     = (int) $object_id;
		$object_type   = (string) $object_type;
		foreach ( $this->labels as $label ) {
			if ( (int) $label['collection_id'] === $collection_id
				&& (int) $label['object_id'] === $object_id
				&& $label['object_type'] === $object_type ) {
				return $label;
			}
		}

		$id = $this->next_label_id++;
		$this->labels[ $id ] = array(
			'id'            => $id,
			'collection_id' => $collection_id,
			'object_id'     => $object_id,
			'object_type'   => $object_type,
		);
		return $this->labels[ $id ];
	}

	/**
	 * {@inheritdoc}
	 */
	public function remove_label( $collection_id, $object_id, $object_type = 'attachment' ) {
		$collection_id = (int) $collection_id;
		$object_id     = (int) $object_id;
		$object_type   = (string) $object_type;
		$removed       = 0;
		foreach ( $this->labels as $id => $label ) {
			if ( (int) $label['collection_id'] === $collection_id
				&& (int) $label['object_id'] === $object_id
				&& $label['object_type'] === $object_type ) {
				unset( $this->labels[ $id ] );
				++$removed;
			}
		}
		return $removed;
	}

	/**
	 * {@inheritdoc}
	 */
	public function clear_labels( $collection_id ) {
		$collection_id = (int) $collection_id;
		$removed       = 0;
		foreach ( $this->labels as $id => $label ) {
			if ( (int) $label['collection_id'] === $collection_id ) {
				unset( $this->labels[ $id ] );
				++$removed;
			}
		}
		return $removed;
	}

	/**
	 * {@inheritdoc}
	 */
	public function object_ids( $collection_id, $object_type = 'attachment' ) {
		$collection_id = (int) $collection_id;
		$object_type   = (string) $object_type;
		$ids           = array();
		foreach ( $this->labels as $label ) {
			if ( (int) $label['collection_id'] === $collection_id && $label['object_type'] === $object_type ) {
				$ids[] = (int) $label['object_id'];
			}
		}
		$ids = array_values( array_unique( $ids ) );
		sort( $ids );
		return $ids;
	}

	/**
	 * {@inheritdoc}
	 */
	public function collection_ids_for_object( $object_id, $object_type = 'attachment' ) {
		$object_id   = (int) $object_id;
		$object_type = (string) $object_type;
		$ids         = array();
		foreach ( $this->labels as $label ) {
			if ( (int) $label['object_id'] === $object_id && $label['object_type'] === $object_type ) {
				if ( ! isset( $this->rows[ (int) $label['collection_id'] ] ) ) {
					continue;
				}
				$ids[] = (int) $label['collection_id'];
			}
		}
		$ids = array_values( array_unique( $ids ) );
		sort( $ids );
		return $ids;
	}
}
