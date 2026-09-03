<?php
/**
 * Foldable object listing contract (host-backed or in-memory for tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Objects;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Foldable_Object_Provider
 */
interface Foldable_Object_Provider {

	/**
	 * List foldable objects for a type.
	 *
	 * @param string $object_type Object type.
	 * @return array[] Rows with object_id and object_type.
	 */
	public function list_objects( $object_type = 'attachment' );
}
