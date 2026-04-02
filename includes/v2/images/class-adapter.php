<?php
/**
 * Modula gallery images — v2 storage adapter.
 * Normalizes rows from modula-images before persisting modula_images_v2 (JSON envelope).
 * v1 meta (modula-images) stays authoritative for legacy flows; v2 is derived on save.
 *
 * @package Modula
 */

namespace Modula\V2\Images;

defined( 'ABSPATH' ) || exit;

/**
 * Class Adapter
 */
class Adapter {

	public const STORAGE_FORMAT = 'modula-gallery-items-v2';

	public const STORAGE_VERSION = 1;

	public const MANIFEST_FORMAT = 'modula-gallery-items-manifest';

	public const MANIFEST_VERSION = 1;

	/**
	 * Integer fields on item rows (legacy + schema `items` in settings-v2-document).
	 *
	 * @var string[]
	 */
	private static $int_keys = array(
		'id',
		'target',
		'width',
		'height',
		'togglelightbox',
		'hide_title',
	);

	/**
	 * Wrap normalized item list for post meta JSON (extensible envelope for pagination manifest later).
	 *
	 * @param array<int, array<string, mixed>> $items Item rows.
	 * @return array{format: string, version: int, items: array<int, array<string, mixed>>}
	 */
	public static function wrap_envelope( array $items ) {
		return array(
			'format'  => self::STORAGE_FORMAT,
			'version' => self::STORAGE_VERSION,
			'items'   => array_values( $items ),
		);
	}

	/**
	 * Decode raw meta value: envelope v2 or legacy flat list of items.
	 *
	 * @param mixed $decoded json_decode result or array from DB.
	 * @return array<int, array<string, mixed>>
	 */
	public static function unwrap_items( $decoded ) {
		if ( ! is_array( $decoded ) ) {
			return array();
		}
		if ( isset( $decoded['format'], $decoded['items'] )
			&& self::STORAGE_FORMAT === $decoded['format']
			&& is_array( $decoded['items'] ) ) {
			return array_values( $decoded['items'] );
		}
		// Legacy: modula_images_v2 stored as JSON array of rows (no envelope).
		if ( self::is_list_of_items( $decoded ) ) {
			return array_values( $decoded );
		}
		return array();
	}

	/**
	 * Decode one chunk meta value: mini-envelope or flat list of rows.
	 *
	 * @param mixed $decoded json_decode of chunk meta.
	 * @return array<int, array<string, mixed>>
	 */
	public static function decode_chunk_items( $decoded ) {
		if ( ! is_array( $decoded ) ) {
			return array();
		}
		if ( isset( $decoded['items'] ) && is_array( $decoded['items'] ) ) {
			return array_values( $decoded['items'] );
		}
		if ( self::is_list_of_items( $decoded ) ) {
			return array_values( $decoded );
		}
		return array();
	}

	/**
	 * @param array<int, array<string, mixed>> $rows        Normalized rows.
	 * @param int                              $chunk_size  Rows per chunk (min 1).
	 * @return array<int, array<int, array<string, mixed>>>
	 */
	public static function split_to_chunks( array $rows, int $chunk_size ): array {
		$chunk_size = max( 1, $chunk_size );
		if ( array() === $rows ) {
			return array();
		}
		return array_chunk( array_values( $rows ), $chunk_size, false );
	}

	/**
	 * Validate decoded manifest JSON shape.
	 *
	 * @param mixed $decoded json_decode result.
	 */
	public static function validate_manifest( $decoded ): bool {
		if ( ! is_array( $decoded ) ) {
			return false;
		}
		if ( ( $decoded['format'] ?? '' ) !== self::MANIFEST_FORMAT ) {
			return false;
		}
		if ( ! isset( $decoded['keys'] ) || ! is_array( $decoded['keys'] ) ) {
			return false;
		}
		foreach ( $decoded['keys'] as $key ) {
			if ( ! is_string( $key ) || '' === $key ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * @param array<mixed> $decoded Decoded meta.
	 * @return bool Whether the array is a 0..n-1 list of item row arrays.
	 */
	private static function is_list_of_items( array $decoded ) {
		if ( array() === $decoded ) {
			return true;
		}
		$i = 0;
		foreach ( $decoded as $k => $row ) {
			if ( (int) $k !== $i || ! is_array( $row ) ) {
				return false;
			}
			++$i;
		}
		return true;
	}

	/**
	 * Normalize v1/v2 rows for storage (deterministic typing; keeps unknown keys for Pro/filters).
	 *
	 * @param array<int, array<string, mixed>|mixed> $images List from modula-images.
	 * @return array<int, array<string, mixed>>
	 */
	public static function normalize_images_for_v2_storage( array $images ) {
		$out = array();
		foreach ( $images as $index => $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			/**
			 * Filter one image row before v2 list normalization.
			 *
			 * @param array<string, mixed> $row   Row from modula-images.
			 * @param int                  $index 0-based index in gallery.
			 */
			$row   = apply_filters( 'modula_v2_normalize_image_row_before', $row, (int) $index );
			$out[] = self::normalize_item_row( $row );
		}
		/**
		 * Filter full normalized item list (before envelope).
		 *
		 * @param array<int, array<string, mixed>> $out     Normalized rows.
		 * @param array<int, array<string, mixed>> $images  Original rows (same shape as modula-images).
		 */
		return apply_filters( 'modula_v2_normalize_images_list', $out, $images );
	}

	/**
	 * @param array<string, mixed> $item One modula-images row.
	 * @return array<string, mixed>
	 */
	public static function normalize_item_row( array $item ) {
		$out = $item;
		foreach ( self::$int_keys as $key ) {
			if ( ! array_key_exists( $key, $out ) ) {
				continue;
			}
			$val = $out[ $key ];
			if ( '' === $val || null === $val ) {
				continue;
			}
			$out[ $key ] = absint( $val );
		}
		if ( isset( $out['halign'] ) && is_string( $out['halign'] ) ) {
			$allowed = array( 'left', 'right', 'center' );
			if ( ! in_array( $out['halign'], $allowed, true ) ) {
				$out['halign'] = 'center';
			}
		}
		if ( isset( $out['valign'] ) && is_string( $out['valign'] ) ) {
			$allowed = array( 'top', 'bottom', 'middle' );
			if ( ! in_array( $out['valign'], $allowed, true ) ) {
				$out['valign'] = 'middle';
			}
		}
		foreach ( array( 'focal_x', 'focal_y', 'focal_crop_x', 'focal_crop_y' ) as $fk ) {
			if ( ! array_key_exists( $fk, $out ) ) {
				continue;
			}
			if ( '' === $out[ $fk ] || null === $out[ $fk ] ) {
				continue;
			}
			$v = floatval( $out[ $fk ] );
			if ( is_finite( $v ) ) {
				$out[ $fk ] = min( 1, max( 0, $v ) );
			} else {
				unset( $out[ $fk ] );
			}
		}
		foreach ( array( 'focal_crop_w', 'focal_crop_h' ) as $fk ) {
			if ( ! array_key_exists( $fk, $out ) ) {
				continue;
			}
			if ( '' === $out[ $fk ] || null === $out[ $fk ] ) {
				continue;
			}
			$v = floatval( $out[ $fk ] );
			if ( is_finite( $v ) && $v > 0 ) {
				$out[ $fk ] = min( 1, max( 1e-6, $v ) );
			} else {
				unset( $out[ $fk ] );
			}
		}
		return $out;
	}
}
