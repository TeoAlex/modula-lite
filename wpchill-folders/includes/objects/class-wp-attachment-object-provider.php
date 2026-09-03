<?php
/**
 * WordPress attachment foldable object provider.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Objects;

defined( 'ABSPATH' ) || exit;

/**
 * Class Wp_Attachment_Object_Provider
 */
final class Wp_Attachment_Object_Provider implements Foldable_Object_Provider {

	/**
	 * {@inheritdoc}
	 */
	public function list_objects( $object_type = 'attachment' ) {
		if ( 'attachment' !== $object_type ) {
			return array();
		}

		if ( ! function_exists( 'get_posts' ) ) {
			return array();
		}

		$ids = get_posts(
			array(
				'post_type'      => 'attachment',
				'post_status'    => 'inherit',
				'posts_per_page' => -1,
				'fields'         => 'ids',
				'orderby'        => 'ID',
				'order'          => 'ASC',
			)
		);

		if ( ! is_array( $ids ) ) {
			return array();
		}

		$out = array();
		foreach ( $ids as $id ) {
			$out[] = array(
				'object_id'   => (int) $id,
				'object_type' => 'attachment',
			);
		}
		return $out;
	}
}
