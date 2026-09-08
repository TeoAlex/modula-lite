<?php
/**
 * Lists children of a source group (live adapter in later tickets).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Source_Group_List_Adapter
 */
interface Source_Group_List_Adapter {

	/**
	 * List children under a remote prefix (empty string = group root).
	 *
	 * @param string $parent_key Remote prefix key, or empty for the group root.
	 * @return array Rows the host or later tickets interpret.
	 */
	public function list_children( $parent_key = '' );
}
