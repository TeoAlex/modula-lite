<?php
/**
 * Modula v2 settings sanitizer.
 * Sanitizes grouped settings array using schema types. Extensions can hook per-group.
 *
 * @package Modula
 */

namespace Modula\V2\Settings;

defined( 'ABSPATH' ) || exit;

/**
 * Class Sanitizer
 */
class Sanitizer {

	/**
	 * Sanitize a full grouped settings array (schema v2).
	 *
	 * @param array<string, array<string, mixed>> $grouped Raw grouped settings.
	 * @return array<string, array<string, mixed>> Sanitized grouped settings.
	 */
	public static function sanitize_grouped( array $grouped ) {
		$schema = Registry::get_schema();
		$out    = array();
		foreach ( $grouped as $group => $keys ) {
			if ( ! is_array( $keys ) ) {
				continue;
			}
			/**
			 * Filter: custom sanitization for one group. Return sanitized array for that group.
			 * If not used, default sanitization by schema type is applied.
			 *
			 * @param array<string, mixed>|null $sanitized Sanitized group data, or null to use default.
			 * @param array<string, mixed>      $keys      Raw group data.
			 * @param string                    $group     Group name.
			 */
			$custom = apply_filters( 'modula_v2_sanitize_group_' . $group, null, $keys, $group );
			if ( is_array( $custom ) ) {
				$out[ $group ] = $custom;
				continue;
			}
			$group_def    = isset( $schema[ $group ] ) && is_array( $schema[ $group ] ) ? $schema[ $group ] : array();
			$out[ $group ] = self::sanitize_group( $keys, $group_def, $group );
		}
		return $out;
	}

	/**
	 * Sanitize one group's keys using schema definitions.
	 *
	 * @param array<string, mixed> $keys      Raw key => value.
	 * @param array                $group_def Schema segment for this group (key => def).
	 * @param string               $group    Group name (for filter).
	 * @return array<string, mixed>
	 */
	private static function sanitize_group( array $keys, array $group_def, $group ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- $group for filter context
		if ( 'lightbox' === $group ) {
			$keys = self::migrate_lightbox_legacy_keys( $keys );
		}
		if ( 'slider' === $group ) {
			foreach ( array( 'imageDimensions', 'syncingNavImageDimensions' ) as $dim_key ) {
				if ( array_key_exists( $dim_key, $keys ) ) {
					$keys[ $dim_key ] = Adapter::normalize_width_height_object( $keys[ $dim_key ] );
				}
			}
		}
		if ( 'layout' === $group && array_key_exists( 'gridImageDimensions', $keys ) ) {
			$keys['gridImageDimensions'] = Adapter::normalize_width_height_object( $keys['gridImageDimensions'] );
		}
		$result = array();
		foreach ( $keys as $key => $value ) {
			$def            = isset( $group_def[ $key ] ) && is_array( $group_def[ $key ] ) ? $group_def[ $key ] : array();
			$type           = isset( $def['type'] ) ? $def['type'] : 'string';
			$result[ $key ] = self::sanitize_value( $value, $type, isset( $def['enum'] ) ? $def['enum'] : null, isset( $def['default'] ) ? $def['default'] : null, $def );
		}
		return $result;
	}

	/**
	 * Map renamed / legacy lightbox keys before schema validation.
	 *
	 * @param array<string, mixed> $keys Raw lightbox group.
	 * @return array<string, mixed>
	 */
	private static function migrate_lightbox_legacy_keys( array $keys ) {
		if ( isset( $keys['thumbsAutoStart'] ) && ! array_key_exists( 'showThumbnails', $keys ) ) {
			$keys['showThumbnails'] = $keys['thumbsAutoStart'];
		}
		unset( $keys['thumbsAutoStart'] );
		return $keys;
	}

	/**
	 * Sanitize a single value by type.
	 *
	 * @param mixed      $value          Raw value.
	 * @param string     $type           One of: string, integer, boolean, array, object.
	 * @param array|null $allowed_values Allowed values (for string).
	 * @param mixed      $fallback       Default if invalid.
	 * @param array      $def            Full definition (minimum, maximum, etc.).
	 * @return mixed
	 */
	private static function sanitize_value( $value, $type, $allowed_values = null, $fallback = null, array $def = array() ) {
		switch ( $type ) {
			case 'boolean':
				$out = rest_sanitize_boolean( $value );
				return $out;
			case 'integer':
			case 'number':
				$out = is_numeric( $value ) ? absint( $value ) : ( is_scalar( $fallback ) ? absint( $fallback ) : 0 );
				if ( isset( $def['minimum'] ) && $out < $def['minimum'] ) {
					$out = (int) $def['minimum'];
				}
				if ( isset( $def['maximum'] ) && $out > $def['maximum'] ) {
					$out = (int) $def['maximum'];
				}
				return $out;
			case 'array':
				if ( ! is_array( $value ) ) {
					return is_array( $fallback ) ? $fallback : array();
				}
				$item_type = isset( $def['items']['type'] ) ? $def['items']['type'] : 'integer';
				return array_map(
					function ( $v ) use ( $item_type ) {
						return self::sanitize_value( $v, $item_type, null, null, array() );
					},
					$value
				);
			case 'object':
				if ( ! is_array( $value ) && ! is_object( $value ) ) {
					return is_array( $fallback ) ? $fallback : array();
				}
				$arr = (array) $value;
				$out = array();
				foreach ( $arr as $k => $v ) {
					$out[ sanitize_key( $k ) ] = is_numeric( $v ) ? absint( $v ) : sanitize_text_field( (string) $v );
				}
				return $out;
			case 'string':
			default:
				$out = is_scalar( $value ) ? sanitize_text_field( (string) $value ) : ( is_scalar( $fallback ) ? (string) $fallback : '' );
				if ( null !== $allowed_values && is_array( $allowed_values ) && ! in_array( $out, $allowed_values, true ) ) {
					$out = is_scalar( $fallback ) ? (string) $fallback : ( count( $allowed_values ) > 0 ? (string) $allowed_values[0] : '' );
				}
				return $out;
		}
	}

	/**
	 * Sanitize color string (rgba/hex). Use when schema says "string" but value is a color.
	 *
	 * @param mixed $value Raw value.
	 * @return string
	 */
	public static function sanitize_color( $value ) {
		if ( class_exists( 'Modula_Helper' ) && method_exists( 'Modula_Helper', 'sanitize_rgba_colour' ) ) {
			return \Modula_Helper::sanitize_rgba_colour( wp_unslash( $value ) );
		}
		return sanitize_text_field( wp_unslash( $value ) );
	}
}
