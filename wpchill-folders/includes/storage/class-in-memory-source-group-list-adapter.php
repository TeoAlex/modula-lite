<?php
/**
 * In-memory source-group list adapter (CLI tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Source_Group_List_Adapter
 */
final class In_Memory_Source_Group_List_Adapter implements Source_Group_List_Adapter {

	/**
	 * @var array
	 */
	private $children;

	/**
	 * @param array $children Rows returned by list_children().
	 */
	public function __construct( array $children ) {
		$this->children = $children;
	}

	/**
	 * {@inheritdoc}
	 */
	public function list_children( $parent_key = '' ) {
		unset( $parent_key );
		return $this->children;
	}
}
