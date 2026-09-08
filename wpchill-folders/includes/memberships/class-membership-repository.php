<?php
/**
 * Membership repository contract.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Memberships;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Membership_Repository
 */
interface Membership_Repository {

	/**
	 * Assign object to folder (single-folder UX: clears prior memberships for object).
	 *
	 * @param int    $folder_id   Folder id.
	 * @param int    $object_id   Object id.
	 * @param string $object_type Object type.
	 * @return array Membership row.
	 */
	public function assign( $folder_id, $object_id, $object_type = 'attachment' );

	/**
	 * Remove all memberships for an object.
	 *
	 * @param int    $object_id   Object id.
	 * @param string $object_type Object type.
	 * @return int Rows removed.
	 */
	public function clear_for_object( $object_id, $object_type = 'attachment' );

	/**
	 * Remove all memberships for a folder.
	 *
	 * @param int $folder_id Folder id.
	 * @return int Rows removed.
	 */
	public function clear_for_folder( $folder_id );

	/**
	 * Folder id for object, or null when uncategorized.
	 *
	 * @param int    $object_id   Object id.
	 * @param string $object_type Object type.
	 * @return int|null
	 */
	public function folder_for_object( $object_id, $object_type = 'attachment' );

	/**
	 * Object ids assigned to a folder.
	 *
	 * @param int    $folder_id   Folder id.
	 * @param string $object_type Object type.
	 * @return int[]
	 */
	public function object_ids_in_folder( $folder_id, $object_type = 'attachment' );

	/**
	 * All memberships for an object type keyed by object id.
	 *
	 * @param string $object_type Object type.
	 * @return array<int,int> object_id => folder_id
	 */
	public function folder_map_for_type( $object_type = 'attachment' );

	/**
	 * Direct membership counts keyed by media folder id.
	 *
	 * @param string $object_type Object type.
	 * @return array<int,int> folder_id => object_count
	 */
	public function counts_by_folder( $object_type = 'attachment' );
}
