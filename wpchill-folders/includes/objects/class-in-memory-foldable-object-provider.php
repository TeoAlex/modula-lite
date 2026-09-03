<?php
/**
 * In-memory foldable object provider (CLI tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Objects;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Foldable_Object_Provider
 */
final class In_Memory_Foldable_Object_Provider implements Foldable_Object_Provider {

	/**
	 * @var array[]
	 */
	private $objects;

	/**
	 * @param array[] $objects Rows with object_id and object_type.
	 */
	public function __construct( array $objects ) {
		$this->objects = $objects;
	}

	/**
	 * {@inheritdoc}
	 */
	public function list_objects( $object_type = 'attachment' ) {
		$out = array();
		foreach ( $this->objects as $row ) {
			if ( (string) $row['object_type'] !== (string) $object_type ) {
				continue;
			}
			$out[] = array(
				'object_id'   => (int) $row['object_id'],
				'object_type' => (string) $row['object_type'],
			);
		}
		usort(
			$out,
			static function ( $a, $b ) {
				return ( (int) $a['object_id'] ) <=> ( (int) $b['object_id'] );
			}
		);
		return $out;
	}
}
