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

	/**
	 * When true, `updated_post_meta` for modula-images must not re-run sync (editor already persisted v2).
	 *
	 * @var bool
	 */
	private static $internal_modula_images_write = false;

	/** Meta key for grouped settings (v2). */
	const SETTINGS_V2_META_KEY = 'modula_settings_v2';

	/** Meta key for images v: JSON envelope {@see \Modula\V2\Images\Adapter::wrap_envelope()} (legacy: flat array). */
	const IMAGES_V2_META_KEY = 'modula_images_v2';

	/** Reserved for chunked storage + manifest (pagination); not written yet. Documented in docs/modula-images-v2-layer.md */
	const IMAGES_V2_MANIFEST_META_KEY = 'modula_images_v2_manifest';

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
			if ( self::$internal_modula_images_write ) {
				return;
			}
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
	 * Rebuild modula_images_v2 from a modula-images-shaped list (REST patch/import paths).
	 * Guarantees bootstrap/shortcode see fresh rows even if `updated_post_meta` did not run
	 * (e.g. meta “unchanged” edge case, or load order).
	 *
	 * @param int   $post_id Gallery post ID.
	 * @param array $images   Rows (typically already sanitized like stored meta).
	 */
	public static function sync_modula_images_v2_from_list( $post_id, array $images ) {
		$post_id = absint( $post_id );
		if ( ! $post_id || 'modula-gallery' !== get_post_type( $post_id ) ) {
			return;
		}
		self::sync_images_v2( $post_id, $images );
	}

	/**
	 * Persist a full merged item list (images + v2-only embedded rows): updates modula-images (images only)
	 * and modula_images_v2 in one shot. Used by the settings editor / REST.
	 *
	 * @param int                              $post_id Gallery post ID.
	 * @param array<int, array<string, mixed>> $items   Mixed rows (order = display order).
	 * @return true|\WP_Error
	 */
	public static function persist_merged_gallery_items( $post_id, array $items ) {
		$post_id = absint( $post_id );
		if ( ! $post_id || 'modula-gallery' !== get_post_type( $post_id ) ) {
			return new \WP_Error( 'modula_invalid_gallery', __( 'Invalid gallery.', 'modula-best-grid-gallery' ), array( 'status' => 400 ) );
		}

		$normalized = Images\Adapter::normalize_mixed_items_for_v2_storage( $items );
		$v1_rows    = Images\Adapter::extract_v1_image_rows_from_mixed( $normalized );

		if ( class_exists( 'Modula_Gallery_Upload', false ) ) {
			$upload = \Modula_Gallery_Upload::get_instance();
			if ( $upload ) {
				$v1_rows = $upload->sanitize_modula_images_list( $v1_rows );
			}
		}

		self::$internal_modula_images_write = true;
		try {
			update_post_meta( $post_id, 'modula-images', $v1_rows );
		} finally {
			self::$internal_modula_images_write = false;
		}

		self::persist_normalized_v2_rows( $post_id, $normalized );

		return true;
	}

	/**
	 * Write modula_images_v2 chunk or blob from already normalized rows.
	 *
	 * @param int                              $post_id    Gallery post ID.
	 * @param array<int, array<string, mixed>> $normalized Normalized rows (images + optional embedded).
	 */
	public static function persist_normalized_v2_rows( $post_id, array $normalized ): void {
		$post_id = absint( $post_id );
		if ( ! $post_id ) {
			return;
		}
		$row_count  = count( $normalized );
		$chunk_size = (int) apply_filters( 'modula_v2_image_chunk_size', 200, $post_id );
		$chunk_int  = max( 1, $chunk_size );

		if ( Modern_Gallery::should_use_chunked_storage( $post_id, $row_count ) ) {
			Images\Chunked_Storage::persist( $post_id, $normalized, $chunk_int );
			return;
		}

		Images\Chunked_Storage::delete_storage( $post_id );

		$envelope = Images\Adapter::wrap_envelope( $normalized );
		$json     = wp_json_encode( $envelope, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		update_post_meta( $post_id, self::IMAGES_V2_META_KEY, false !== $json ? $json : '{}' );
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
		 * Filter: transform images for v2 storage (modula-images shape, before normalization/envelope).
		 *
		 * @param array $images  Images array as stored in modula-images.
		 * @param int   $post_id Gallery post ID.
		 */
		$images = apply_filters( 'modula_v2_images_before_save', $images, $post_id );
		if ( ! is_array( $images ) ) {
			$images = array();
		}

		$normalized = Images\Adapter::normalize_images_for_v2_storage( $images );
		$previous   = self::get_images_v2( $post_id );
		if ( ! is_array( $previous ) ) {
			$previous = array();
		}
		$merged = Images\Item_Merge::merge_v1_with_preserved_embedded( $normalized, $previous );

		self::persist_normalized_v2_rows( $post_id, $merged );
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
		if ( Images\Chunked_Storage::has_manifest( $post_id ) ) {
			return Images\Chunked_Storage::read_all_rows( $post_id );
		}

		$raw = get_post_meta( $post_id, self::IMAGES_V2_META_KEY, true );
		if ( is_string( $raw ) ) {
			$decoded = json_decode( $raw, true );
			return Images\Adapter::unwrap_items( $decoded );
		}
		if ( is_array( $raw ) ) {
			return Images\Adapter::unwrap_items( $raw );
		}
		return array();
	}
}
