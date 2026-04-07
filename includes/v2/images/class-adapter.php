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

	/**
	 * v2: embedded rows (content_block, shortcode) may exist only in modula_images_v2; v1 stays attachment-only.
	 */
	public const STORAGE_VERSION = 2;

	/** Implicit default when itemKind is absent (legacy rows). */
	public const ITEM_KIND_IMAGE = 'image';

	public const ITEM_KIND_CONTENT_BLOCK = 'content_block';

	public const ITEM_KIND_SHORTCODE = 'shortcode';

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
	 * Item kind for a stored row (image is default).
	 *
	 * @param array<string, mixed> $row Row.
	 */
	public static function get_item_kind( array $row ): string {
		if ( ! isset( $row['itemKind'] ) || ! is_string( $row['itemKind'] ) ) {
			return self::ITEM_KIND_IMAGE;
		}
		$k = $row['itemKind'];
		if ( self::ITEM_KIND_CONTENT_BLOCK === $k || self::ITEM_KIND_SHORTCODE === $k ) {
			return $k;
		}
		return self::ITEM_KIND_IMAGE;
	}

	/**
	 * Rows that exist only in v2 JSON (not written to modula-images).
	 *
	 * @param array<string, mixed> $row Row.
	 */
	public static function is_embedded_gallery_item( array $row ): bool {
		$k = self::get_item_kind( $row );
		return self::ITEM_KIND_IMAGE !== $k;
	}

	/**
	 * Remove keys that must not appear on modula-images rows when deriving v1 from a merged list.
	 *
	 * @param array<string, mixed> $row Row.
	 * @return array<string, mixed>
	 */
	public static function strip_embedded_only_keys( array $row ): array {
		$strip = array(
			'itemKind',
			'embeddedId',
			'afterAttachmentId',
			'afterOrdinal',
			'blockBackgroundColor',
			'blockTextColor',
			'blockPaddingPreset',
			'blockFontPreset',
			'blockBodyHtml',
			'shortcodeRaw',
		);
		foreach ( $strip as $key ) {
			unset( $row[ $key ] );
		}
		return $row;
	}

	/**
	 * Normalize a content_block or shortcode row for v2 storage.
	 *
	 * @param array<string, mixed> $row Row.
	 * @return array<string, mixed>
	 */
	public static function normalize_embedded_row( array $row ): array {
		$kind = self::get_item_kind( $row );
		if ( self::ITEM_KIND_IMAGE === $kind ) {
			return self::normalize_item_row( $row );
		}
		$id = isset( $row['embeddedId'] ) ? sanitize_text_field( (string) $row['embeddedId'] ) : '';
		if ( '' === $id ) {
			$id = wp_generate_uuid4();
		}
		$out = array(
			'itemKind'           => $kind,
			'embeddedId'         => $id,
			'afterAttachmentId'  => isset( $row['afterAttachmentId'] ) ? absint( $row['afterAttachmentId'] ) : 0,
			'afterOrdinal'       => isset( $row['afterOrdinal'] ) ? absint( $row['afterOrdinal'] ) : 0,
		);
		if ( self::ITEM_KIND_CONTENT_BLOCK === $kind ) {
			$bg = isset( $row['blockBackgroundColor'] ) ? (string) $row['blockBackgroundColor'] : '';
			$bg = sanitize_hex_color( $bg );
			if ( ! $bg ) {
				$bg = '#ffd43b';
			}
			$out['blockBackgroundColor'] = $bg;
			$fg = isset( $row['blockTextColor'] ) ? sanitize_hex_color( (string) $row['blockTextColor'] ) : '';
			if ( $fg ) {
				$out['blockTextColor'] = $fg;
			}
			$pad_presets = array( 'tight', 'default', 'medium', 'generous' );
			$pp          = isset( $row['blockPaddingPreset'] ) ? sanitize_key( (string) $row['blockPaddingPreset'] ) : 'default';
			$out['blockPaddingPreset'] = in_array( $pp, $pad_presets, true ) ? $pp : 'default';
			$font_presets = class_exists( 'Modula_Frontend_Adapter' )
				? \Modula_Frontend_Adapter::content_block_font_preset_keys()
				: array( 'default', 'serif', 'mono', 'display' );
			$fp           = isset( $row['blockFontPreset'] ) ? sanitize_key( (string) $row['blockFontPreset'] ) : 'default';
			$out['blockFontPreset'] = in_array( $fp, $font_presets, true ) ? $fp : 'default';
			$html = isset( $row['blockBodyHtml'] ) ? (string) $row['blockBodyHtml'] : '';
			$out['blockBodyHtml']      = wp_kses_post( $html );
			$out['title']              = isset( $row['title'] ) ? sanitize_text_field( (string) $row['title'] ) : '';
			$out['description']        = isset( $row['description'] ) ? sanitize_textarea_field( (string) $row['description'] ) : '';
			$out['width']              = isset( $row['width'] ) ? max( 1, absint( $row['width'] ) ) : 2;
			$out['height']             = isset( $row['height'] ) ? max( 1, absint( $row['height'] ) ) : 2;
		} elseif ( self::ITEM_KIND_SHORTCODE === $kind ) {
			$raw = isset( $row['shortcodeRaw'] ) ? (string) $row['shortcodeRaw'] : '';
			$out['shortcodeRaw'] = sanitize_textarea_field( $raw );
			$out['width']        = isset( $row['width'] ) ? max( 1, absint( $row['width'] ) ) : 2;
			$out['height']       = isset( $row['height'] ) ? max( 1, absint( $row['height'] ) ) : 2;
		}
		return $out;
	}

	/**
	 * Normalize a heterogeneous list (images + embedded) for persisting modula_images_v2.
	 *
	 * @param array<int, array<string, mixed>|mixed> $items Rows.
	 * @return array<int, array<string, mixed>>
	 */
	public static function normalize_mixed_items_for_v2_storage( array $items ): array {
		$out = array();
		foreach ( $items as $i => $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			/**
			 * Filter one row before mixed normalization (images + embedded).
			 *
			 * @param array<string, mixed> $row Row.
			 * @param int                    $i   Index.
			 */
			$row = apply_filters( 'modula_v2_normalize_mixed_item_row_before', $row, (int) $i );
			if ( ! is_array( $row ) ) {
				continue;
			}
			if ( self::is_embedded_gallery_item( $row ) ) {
				$out[] = self::normalize_embedded_row( $row );
			} else {
				$out[] = self::normalize_item_row( $row );
			}
		}
		return apply_filters( 'modula_v2_normalize_mixed_items_list', $out, $items );
	}

	/**
	 * Image rows only (for modula-images meta), in order, from a merged v2 list.
	 *
	 * @param array<int, array<string, mixed>> $items Mixed rows.
	 * @return array<int, array<string, mixed>>
	 */
	public static function extract_v1_image_rows_from_mixed( array $items ): array {
		$out = array();
		foreach ( $items as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			if ( self::is_embedded_gallery_item( $row ) ) {
				continue;
			}
			$id = isset( $row['id'] ) ? absint( $row['id'] ) : 0;
			if ( $id <= 0 ) {
				continue;
			}
			$clean = self::strip_embedded_only_keys( $row );
			unset( $clean['itemKind'] );
			$out[] = self::normalize_item_row( $clean );
		}
		return $out;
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
