<?php
/**
 * Folder repository contract.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Folders;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Folder_Repository
 */
interface Folder_Repository {

	/**
	 * @param array $row Folder row to insert (name, slug, parent_id, menu_order, owner_user_id, connection_id, remote_prefix).
	 * @return array Created folder row with id.
	 */
	public function insert( array $row );

	/**
	 * @param int $id Folder id.
	 * @return array|null
	 */
	public function find( $id );

	/**
	 * @return array[] Flat list of folder rows.
	 */
	public function all_flat();

	/**
	 * @param int   $id   Folder id.
	 * @param array $data Fields to update.
	 * @return array|null Updated row or null if missing.
	 */
	public function update( $id, array $data );

	/**
	 * @param int $id Folder id.
	 * @return bool True if a row was deleted.
	 */
	public function delete( $id );
}
