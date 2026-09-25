<?php
/**
 * Collection repository contract.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Collections;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Collection_Repository
 */
interface Collection_Repository {

	/**
	 * @param array $row name, slug, color, menu_order.
	 * @return array
	 */
	public function insert( array $row );

	/**
	 * @param int $id Collection id.
	 * @return array|null
	 */
	public function find( $id );

	/**
	 * @return array[]
	 */
	public function all();

	/**
	 * @param int   $id   Collection id.
	 * @param array $data Fields to update.
	 * @return array|null
	 */
	public function update( $id, array $data );

	/**
	 * @param int $id Collection id.
	 * @return bool
	 */
	public function delete( $id );

	/**
	 * Add a label. Idempotent when the object is already in the collection.
	 *
	 * @param int    $collection_id Collection id.
	 * @param int    $object_id     Object id.
	 * @param string $object_type   Object type.
	 * @return array
	 */
	public function add_label( $collection_id, $object_id, $object_type = 'attachment' );

	/**
	 * @param int    $collection_id Collection id.
	 * @param int    $object_id     Object id.
	 * @param string $object_type   Object type.
	 * @return int Rows removed.
	 */
	public function remove_label( $collection_id, $object_id, $object_type = 'attachment' );

	/**
	 * @param int $collection_id Collection id.
	 * @return int Rows removed.
	 */
	public function clear_labels( $collection_id );

	/**
	 * @param int    $collection_id Collection id.
	 * @param string $object_type   Object type.
	 * @return int[]
	 */
	public function object_ids( $collection_id, $object_type = 'attachment' );

	/**
	 * @param int    $object_id   Object id.
	 * @param string $object_type Object type.
	 * @return int[]
	 */
	public function collection_ids_for_object( $object_id, $object_type = 'attachment' );
}
