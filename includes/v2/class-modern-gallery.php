<?php
/**
 * Single source of truth for “modern v2 stack” detection and server-catalog rules.
 *
 * @package Modula
 */

namespace Modula\V2;

defined( 'ABSPATH' ) || exit;

/**
 * Modern gallery output: shortcode v2 + React modula-gallery (see docs/modula-images-v2-layer.md §12).
 */
final class Modern_Gallery {

	public const OUTPUT_SCHEMA_VERSION = 2;

	/**
	 * Same hook as {@see Loader::register_shortcode()}: when false, legacy [modula] owns output.
	 */
	public static function is_modern_stack_enabled(): bool {
		return (bool) apply_filters( 'modula_use_modern_shortcode', false );
	}

	/**
	 * Minimum row count to persist images as manifest + chunk metas (filter to override).
	 *
	 * @param int $post_id Gallery post ID.
	 */
	public static function chunked_storage_threshold( int $post_id ): int {
		$t = (int) apply_filters( 'modula_v2_chunked_images_threshold', 200, $post_id );

		return max( 0, $t );
	}

	/**
	 * Whether sync should write chunked storage instead of a single modula_images_v2 blob.
	 */
	public static function should_use_chunked_storage( int $post_id, int $row_count ): bool {
		if ( ! self::is_modern_stack_enabled() ) {
			return false;
		}
		if ( true !== apply_filters( 'modula_v2_use_chunked_image_storage', true, $post_id, $row_count ) ) {
			return false;
		}
		$threshold = self::chunked_storage_threshold( $post_id );

		return $threshold > 0 && $row_count >= $threshold;
	}

	/**
	 * Numeric gallery ID from flat settings gallery_id (modula-123).
	 */
	public static function gallery_post_id_from_flat( array $flat ): int {
		$gid = isset( $flat['gallery_id'] ) ? (string) $flat['gallery_id'] : '';
		if ( preg_match( '/modula-(\d+)/', $gid, $m ) ) {
			return absint( $m[1] );
		}
		return 0;
	}

	/**
	 * Pagination max for current device (flat modula-settings shape).
	 */
	public static function resolve_per_page_from_flat( array $flat ): int {
		if ( wp_is_mobile() && ! empty( $flat['maxImagesCount_mobile'] ) && absint( $flat['maxImagesCount_mobile'] ) > 0 ) {
			return absint( $flat['maxImagesCount_mobile'] );
		}
		if ( ! empty( $flat['maxImagesCount'] ) && absint( $flat['maxImagesCount'] ) > 0 ) {
			return absint( $flat['maxImagesCount'] );
		}
		return 0;
	}

	/**
	 * Numbered pagination, infinite scroll, or load-more only (flat modula-settings shape).
	 * Does not treat maxImagesCount alone as enabled — matches React bootstrap / visitor UX.
	 */
	public static function is_pagination_mode_enabled( array $flat ): bool {
		foreach ( array( 'enable_pagination', 'enable_infinite_scroll', 'enable_load_more' ) as $k ) {
			if ( ! empty( $flat[ $k ] ) && (int) $flat[ $k ] !== 0 && '0' !== $flat[ $k ] && false !== $flat[ $k ] ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Any Pro/UI pagination mode that limits the grid.
	 * Max-images-per-page alone counts: Pro slices on maxImagesCount even when numbered pagination is off.
	 */
	public static function is_any_pagination_enabled( array $flat ): bool {
		if ( self::resolve_per_page_from_flat( $flat ) > 0 ) {
			return true;
		}
		return self::is_pagination_mode_enabled( $flat );
	}

	/**
	 * Full image list must reach React/REST for filtering + server pagination (skip Pro grid slice).
	 *
	 * @param int   $post_id     Gallery post ID.
	 * @param int   $image_count Image count after load, before maxImagesCount slice.
	 * @param array $flat        Flat gallery settings.
	 */
	public static function gallery_needs_server_item_catalog( int $post_id, int $image_count, array $flat ): bool {
		if ( ! self::is_modern_stack_enabled() || $image_count < 1 ) {
			return false;
		}
		if ( Images\Chunked_Storage::has_manifest( $post_id ) ) {
			return true;
		}
		if ( ! self::is_pagination_mode_enabled( $flat ) ) {
			return false;
		}
		$per = self::resolve_per_page_from_flat( $flat );
		if ( $per <= 0 ) {
			return false;
		}
		return $image_count > $per;
	}

	/**
	 * Let Pro / extensions skip slicing the grid to maxImagesCount when modern catalog handles pages.
	 *
	 * @param bool  $skip      Incoming (unused).
	 * @param array $images    Images list.
	 * @param array $settings  Flat settings.
	 */
	public static function filter_skip_pro_max_slice( $skip, $images, $settings ): bool {
		if ( ! is_array( $images ) || ! is_array( $settings ) ) {
			return (bool) $skip;
		}
		if ( ! self::is_modern_stack_enabled() ) {
			return (bool) $skip;
		}
		$post_id = self::gallery_post_id_from_flat( $settings );
		if ( ! $post_id ) {
			return (bool) $skip;
		}
		if ( ! self::is_pagination_mode_enabled( $settings ) ) {
			return true;
		}
		if ( self::gallery_needs_server_item_catalog( $post_id, count( $images ), $settings ) ) {
			return true;
		}
		return (bool) $skip;
	}

	/**
	 * Register hooks that cooperate with Pro (Phase §12.6).
	 */
	public static function init(): void {
		add_filter( 'modula_v2_skip_frontend_max_images_slice', array( __CLASS__, 'filter_skip_pro_max_slice' ), 5, 3 );
	}
}
