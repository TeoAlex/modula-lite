<?php
/**
 * In-memory storage connection repository (tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Connection_Repository
 */
final class In_Memory_Connection_Repository implements Connection_Repository {

	/**
	 * @var array<string, array>
	 */
	private $rows = array();

	/**
	 * {@inheritdoc}
	 */
	public function insert( array $row ) {
		$id                = isset( $row['id'] ) ? (string) $row['id'] : wp_generate_uuid4();
		$row['id']         = $id;
		$this->rows[ $id ] = $row;
		return $this->rows[ $id ];
	}

	/**
	 * {@inheritdoc}
	 */
	public function find( $id ) {
		$id = (string) $id;
		return isset( $this->rows[ $id ] ) ? $this->rows[ $id ] : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function all() {
		return array_values( $this->rows );
	}

	/**
	 * {@inheritdoc}
	 */
	public function update( $id, array $data ) {
		$id = (string) $id;
		if ( ! isset( $this->rows[ $id ] ) ) {
			return null;
		}
		unset( $data['id'] );
		$this->rows[ $id ] = array_merge( $this->rows[ $id ], $data );
		return $this->rows[ $id ];
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( $id ) {
		$id = (string) $id;
		if ( ! isset( $this->rows[ $id ] ) ) {
			return false;
		}
		unset( $this->rows[ $id ] );
		return true;
	}
}
