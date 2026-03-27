<?php
/**
 * Modula v2 meta sync.
 * When modula-settings or modula-images are saved, also save v2 format (modula_settings_v2, modula_images_v2).
 *
 * @package Modula
 */

namespace Modula\V2;

defined( 'ABSPATH' ) || exit;

/**
 * Class Meta_Sync
 */
class Meta_Sync {

	/** Meta key for grouped settings (v2). */
	const SETTINGS_V2_META_KEY = 'modula_settings_v2';

	/** Meta key for images v2 (same structure as modula-images for now). */
	const IMAGES_V2_META_KEY = 'modula_images_v2';

	/**
	 * Register hooks: save_post (runs on every gallery save) and updated_post_meta (when meta actually changes).
	 */
	public static function init() {
		add_action( 'save_post_modula-gallery', array( __CLASS__, 'on_save_gallery' ), 20, 2 );
		add_action( 'updated_post_meta', array( __CLASS__, 'on_updated_post_meta' ), 10, 4 );
		add_action( 'load-post.php', array( __CLASS__, 'on_load_post_for_v2_backfill' ) );
	}

	/**
	 * Lazy migration: when opening the gallery edit screen, ensure modula_settings_v2 exists if we only have flat modula-settings.
	 */
	public static function on_load_post_for_v2_backfill() {
		if ( ! is_admin() ) {
			return;
		}
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only screen routing; capability checked below.
		$post_id = isset( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0;
		if ( ! $post_id || 'modula-gallery' !== get_post_type( $post_id ) ) {
			return;
		}
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}
		self::ensure_settings_v2_from_flat( $post_id );
	}

	/**
	 * If modula_settings_v2 is missing or empty but modula-settings (flat) exists, build v2 from flat.
	 *
	 * @param int $post_id Gallery post ID.
	 */
	public static function ensure_settings_v2_from_flat( $post_id ) {
		$post_id = absint( $post_id );
		if ( ! $post_id || 'modula-gallery' !== get_post_type( $post_id ) ) {
			return;
		}
		$v2 = self::get_settings_v2( $post_id );
		if ( ! empty( $v2 ) ) {
			return;
		}
		$flat = get_post_meta( $post_id, 'modula-settings', true );
		if ( ! is_array( $flat ) ) {
			return;
		}
		self::sync_settings_v2( $post_id, $flat );
	}

	/**
	 * On gallery save (after meta boxes). Sync both v2 metas from current modula-settings and modula-images.
	 * This runs every time the gallery is saved, so v2 stays in sync even when WordPress skips updated_post_meta (unchanged value).
	 *
	 * @param int     $post_id Post ID.
	 * @param WP_Post $post    Post object.
	 */
	public static function on_save_gallery( $post_id, $post ) {
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		if ( ! $post || 'modula-gallery' !== $post->post_type ) {
			return;
		}
		$settings = get_post_meta( $post_id, 'modula-settings', true );
		$images   = get_post_meta( $post_id, 'modula-images', true );
		if ( is_array( $settings ) ) {
			self::sync_settings_v2( $post_id, $settings );
		}
		if ( is_array( $images ) ) {
			self::sync_images_v2( $post_id, $images );
		}
	}

	/**
	 * After modula-settings or modula-images is updated, save the v2 counterpart.
	 *
	 * @param int    $meta_id    ID of updated metadata entry.
	 * @param int    $post_id    Post ID.
	 * @param string $meta_key   Meta key.
	 * @param mixed  $meta_value Meta value that was just saved.
	 */
	public static function on_updated_post_meta( $meta_id, $post_id, $meta_key, $meta_value ) {
		if ( get_post_type( $post_id ) !== 'modula-gallery' ) {
			return;
		}

		if ( 'modula-settings' === $meta_key ) {
			self::sync_settings_v2( $post_id, $meta_value );
			// Backfill images v2 if missing (e.g. this was a settings-only save).
			$v2_images = self::get_images_v2( $post_id );
			if ( empty( $v2_images ) ) {
				$images = get_post_meta( $post_id, 'modula-images', true );
				if ( is_array( $images ) ) {
					self::sync_images_v2( $post_id, $images );
				}
			}
			return;
		}

		if ( 'modula-images' === $meta_key ) {
			self::sync_images_v2( $post_id, $meta_value );
			// Backfill settings v2 if missing (e.g. images-only save like reorder).
			$v2_settings = self::get_settings_v2( $post_id );
			if ( empty( $v2_settings ) ) {
				$settings = get_post_meta( $post_id, 'modula-settings', true );
				if ( is_array( $settings ) ) {
					self::sync_settings_v2( $post_id, $settings );
				}
			}
		}
	}

	/**
	 * Build and save modula_settings_v2 from flat modula-settings.
	 *
	 * @param int   $post_id Post ID.
	 * @param mixed $flat    Flat settings (array) as stored in modula-settings.
	 */
	private static function sync_settings_v2( $post_id, $flat ) {
		if ( ! is_array( $flat ) ) {
			$flat = array();
		}

		$grouped   = Settings\Adapter::to_grouped( $flat );
		$sanitized = Settings\Sanitizer::sanitize_grouped( $grouped );

		$json = wp_json_encode( $sanitized, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		update_post_meta( $post_id, self::SETTINGS_V2_META_KEY, false !== $json ? $json : '{}' );
	}

	/**
	 * Save modula_images_v2. Same structure as modula-images for now; filter allows transformation later.
	 *
	 * @param int   $post_id Post ID.
	 * @param mixed $images  Images array as stored in modula-images.
	 */
	private static function sync_images_v2( $post_id, $images ) {
		if ( ! is_array( $images ) ) {
			$images = array();
		}

		/**
		 * Filter: transform images for v2 storage. By default the same array is stored.
		 *
		 * @param array $images Images array (modula-images format).
		 * @param int   $post_id Gallery post ID.
		 */
		$v2_images = apply_filters( 'modula_v2_images_before_save', $images, $post_id );

		$json = wp_json_encode( $v2_images, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		update_post_meta( $post_id, self::IMAGES_V2_META_KEY, false !== $json ? $json : '[]' );
	}

	/**
	 * Get settings v2 as array. Decodes JSON; supports legacy serialized meta.
	 *
	 * @param int $post_id Gallery post ID.
	 * @return array<string, array<string, mixed>>
	 */
	public static function get_settings_v2( $post_id ) {
		$raw = get_post_meta( $post_id, self::SETTINGS_V2_META_KEY, true );
		if ( is_string( $raw ) ) {
			$decoded = json_decode( $raw, true );
			$out     = is_array( $decoded ) ? $decoded : array();
		} else {
			$out = is_array( $raw ) ? $raw : array();
		}
		return self::normalize_settings_v2_read( $out );
	}

	/**
	 * In-memory fixes for legacy keys (e.g. renamed grouped fields) so readers and to_flat() stay consistent.
	 *
	 * @param array<string, array<string, mixed>> $v2 Grouped settings.
	 * @return array<string, array<string, mixed>>
	 */
	private static function normalize_settings_v2_read( array $v2 ) {
		if ( isset( $v2['lightbox'] ) && is_array( $v2['lightbox'] ) ) {
			$lb = &$v2['lightbox'];
			if ( isset( $lb['thumbsAutoStart'] ) && ! array_key_exists( 'showThumbnails', $lb ) ) {
				$lb['showThumbnails'] = $lb['thumbsAutoStart'];
			}
			unset( $lb['thumbsAutoStart'] );
		}
		return $v2;
	}

	/**
	 * Get images v2 as array. Decodes JSON; supports legacy serialized meta.
	 *
	 * @param int $post_id Gallery post ID.
	 * @return array<int, array>
	 */
	public static function get_images_v2( $post_id ) {
		$raw = get_post_meta( $post_id, self::IMAGES_V2_META_KEY, true );
		if ( is_string( $raw ) ) {
			$decoded = json_decode( $raw, true );
			return is_array( $decoded ) ? $decoded : array();
		}
		return is_array( $raw ) ? $raw : array();
	}
}
