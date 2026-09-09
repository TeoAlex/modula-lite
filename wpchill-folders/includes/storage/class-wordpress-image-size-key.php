<?php
/**
 * Detect WordPress intermediate / scaled image size object keys.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class WordPress_Image_Size_Key
 *
 * Heuristic on the basename only: keys ending in -{w}x{h}.{ext} or -scaled.{ext}
 * are treated as size siblings. A true original named logo-150x150.png is hidden too.
 */
final class WordPress_Image_Size_Key {

	/**
	 * @param string $key Remote object key or prefix.
	 * @return bool
	 */
	public static function matches( $key ) {
		$key = str_replace( '\\', '/', (string) $key );
		if ( '' === $key || '/' === substr( $key, -1 ) ) {
			return false;
		}

		$basename = basename( $key );
		if ( '' === $basename ) {
			return false;
		}

		return (bool) preg_match( '/-(?:\d+x\d+|scaled)\.[^.]+$/i', $basename );
	}

	/**
	 * Drop object rows that look like WP size siblings. Prefixes and folders stay.
	 *
	 * @param array[] $children Source-group children rows.
	 * @return array[]
	 */
	public static function omit_from_children( array $children ) {
		$out = array();
		foreach ( $children as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			$kind = isset( $row['kind'] ) ? (string) $row['kind'] : '';
			$key  = isset( $row['key'] ) ? (string) $row['key'] : '';
			if ( 'object' === $kind && self::matches( $key ) ) {
				continue;
			}
			$out[] = $row;
		}
		return $out;
	}
}
