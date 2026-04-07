<?php
/**
 * Modula v2 settings adapter.
 * Converts between flat modula-settings (legacy) and grouped modula-settings-v2 schema.
 * Uses {@see Field_Registry} for flat ↔ grouped mapping. Legacy alias: Modula_Settings_Adapter.
 *
 * @package Modula
 */

namespace Modula\V2\Settings;

defined( 'ABSPATH' ) || exit;

/**
 * Class Adapter
 */
class Adapter {

	/** @var array<string, string>|null */
	private static $grouped_to_flat = null;

	private static function get_grouped_to_flat() {
		if ( null !== self::$grouped_to_flat ) {
			return self::$grouped_to_flat;
		}
		self::$grouped_to_flat = array();
		foreach ( Field_Registry::get_flat_to_grouped_mapping() as $flat => $entry ) {
			self::$grouped_to_flat[ $entry['group'] . '.' . $entry['key'] ] = $flat;
		}
		return self::$grouped_to_flat;
	}

	/**
	 * Flat keys that are numeric and must preserve 0 (never converted to boolean false).
	 *
	 * @var array<string>
	 */
	private static $numeric_flat_keys = array(
		'gutter',
		'tablet_gutter',
		'mobile_gutter',
		'grid_row_height',
	);

	/**
	 * Uniform grid custom ratio: both parts must stay in 1–20 (schema + UI).
	 *
	 * @param array<string, int> $wh
	 * @return array{width: int, height: int}
	 */
	public static function clamp_uniform_tile_aspect_custom( array $wh ) {
		$w = isset( $wh['width'] ) ? absint( $wh['width'] ) : 0;
		$h = isset( $wh['height'] ) ? absint( $wh['height'] ) : 0;
		$w = min( 20, max( 1, $w ) );
		$h = min( 20, max( 1, $h ) );
		return array(
			'width'  => $w,
			'height' => $h,
		);
	}

	/**
	 * Canonical shape for v2 width/height settings: associative array with integer width and height.
	 * Accepts legacy `0`, `[ w, h ]`, or `{ width, height }` from flat/meta or REST.
	 *
	 * @param mixed $value Raw value.
	 * @return array{width: int, height: int}
	 */
	public static function normalize_width_height_object( $value ) {
		if ( is_array( $value ) && isset( $value['width'], $value['height'] ) ) {
			return array(
				'width'  => absint( $value['width'] ),
				'height' => absint( $value['height'] ),
			);
		}
		if ( is_array( $value ) && array_key_exists( 0, $value ) && array_key_exists( 1, $value ) && ! isset( $value['width'] ) ) {
			return array(
				'width'  => absint( $value[0] ),
				'height' => absint( $value[1] ),
			);
		}
		if ( is_object( $value ) ) {
			$arr = (array) $value;
			if ( isset( $arr['width'], $arr['height'] ) ) {
				return array(
					'width'  => absint( $arr['width'] ),
					'height' => absint( $arr['height'] ),
				);
			}
		}
		return array(
			'width'  => 0,
			'height' => 0,
		);
	}

	private static function normalize_for_grouped( $value, $flat_key ) {
		if ( '' === $value || null === $value ) {
			return $value;
		}
		if ( is_array( $value ) ) {
			return array_map(
				function ( $v ) use ( $flat_key ) {
					return self::normalize_for_grouped( $v, $flat_key );
				},
				$value
			);
		}
		if ( is_object( $value ) ) {
			return $value;
		}
		$str = is_string( $value ) ? $value : (string) $value;
		// Preserve 0 for numeric settings (gutter, etc.) so backend sends 0, not false.
		if ( in_array( $flat_key, self::$numeric_flat_keys, true ) && ( 0 === $value || '0' === $str ) ) {
			return 0;
		}
		if ( '0' === $str || '1' === $str || true === $value || false === $value ) {
			return (bool) ( true === $value || '1' === $value || '1' === $str );
		}
		if ( is_numeric( $str ) && false === strpos( $str, '.' ) ) {
			return (int) $str;
		}
		return $value;
	}

	/**
	 * Map legacy "grid + columns auto" to v2 "justified-grid".
	 * Old settings: Gallery type masonry with columns auto → v2 Gallery type justified grid.
	 *
	 * @param array<string, array<string, mixed>> $grouped Grouped settings (modified in place).
	 */
	private static function apply_legacy_type_mapping( array &$grouped ) {
		$type      = isset( $grouped['general']['type'] ) ? $grouped['general']['type'] : null;
		$grid_type = isset( $grouped['layout']['gridType'] ) ? $grouped['layout']['gridType'] : null;
		if ( 'grid' === $type && 'automatic' === $grid_type ) {
			$grouped['general']['type'] = 'justified-grid';
			// Column count is not used for justified layout; normalize stale "automatic".
			$grouped['layout']['gridType'] = '3';
		}
		// Legacy saves may still have automatic after type was already justified-grid.
		if ( 'justified-grid' === $type && 'automatic' === $grid_type ) {
			$grouped['layout']['gridType'] = '3';
		}
	}

	/** @param array<string, mixed> $flat */
	public static function to_grouped( array $flat ) {
		$grouped   = array();
		$flat_map  = Field_Registry::get_flat_to_grouped_mapping();
		foreach ( $flat as $flat_key => $value ) {
			if ( ! isset( $flat_map[ $flat_key ] ) ) {
				continue;
			}
			$entry = $flat_map[ $flat_key ];
			$g     = $entry['group'];
			$k     = $entry['key'];
			if ( ! isset( $grouped[ $g ] ) ) {
				$grouped[ $g ] = array();
			}
			if ( in_array( $flat_key, array( 'slider_image_dimensions', 'slider_syncing_nav_image_dimensions', 'grid_image_dimensions', 'uniform_grid_tile_aspect_custom' ), true ) ) {
				$grouped[ $g ][ $k ] = self::normalize_width_height_object( $value );
				if ( 'uniform_grid_tile_aspect_custom' === $flat_key ) {
					$grouped[ $g ][ $k ] = self::clamp_uniform_tile_aspect_custom( $grouped[ $g ][ $k ] );
				}
			} else {
				$grouped[ $g ][ $k ] = self::normalize_for_grouped( $value, $flat_key );
			}
		}
		self::apply_legacy_type_mapping( $grouped );
		return $grouped;
	}

	/** @param array<string, array<string, mixed>> $grouped */
	public static function to_flat( array $grouped ) {
		$reverse = self::get_grouped_to_flat();
		$flat    = array();
		foreach ( $grouped as $group => $keys ) {
			if ( ! is_array( $keys ) ) {
				continue;
			}
			foreach ( $keys as $key => $value ) {
				$composite = $group . '.' . $key;
				if ( isset( $reverse[ $composite ] ) ) {
					$flat[ $reverse[ $composite ] ] = $value;
				}
			}
		}
		return $flat;
	}

	/** @return array<string, array{group: string, key: string}> */
	public static function get_flat_to_grouped_mapping() {
		return Field_Registry::get_flat_to_grouped_mapping();
	}
}
