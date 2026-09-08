<?php
/**
 * Bound gallery: Beta gallery whose tiles follow a bind target.
 *
 * @package Modula
 */

namespace Modula\Bound_Gallery;

use Modula\V2\Beta_Settings;
use WPChill\Folders\Folders\Folder_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Rest\Folders_Controller;
use WPChill\Folders\Rest\Memberships_Controller;

defined( 'ABSPATH' ) || exit;

/**
 * Class Bound_Gallery
 */
final class Bound_Gallery {

	/**
	 * Host row action id on the media_folder slot.
	 */
	const ACTION_ID = 'create-bound-gallery';

	/**
	 * Bind target type post meta.
	 */
	const META_TARGET_TYPE = '_modula_bind_target_type';

	/**
	 * Bind target id/prefix post meta.
	 */
	const META_TARGET_ID = '_modula_bind_target_id';

	/**
	 * Media folder bind target type.
	 */
	const TARGET_TYPE_MEDIA_FOLDER = 'media_folder';

	/**
	 * Per-gallery hidden source attachments (bound-gallery exclusions).
	 */
	const META_EXCLUSIONS = '_modula_bound_exclusions';

	/**
	 * @var Folder_Repository|null
	 */
	private static $folder_repository = null;

	/**
	 * @var Membership_Service|null
	 */
	private static $membership_service = null;

	/**
	 * @param Folder_Repository $repository Folder store override (tests).
	 * @return void
	 */
	public static function set_folder_repository( Folder_Repository $repository ) {
		self::$folder_repository = $repository;
	}

	/**
	 * @param Membership_Service $service Membership service override (tests).
	 * @return void
	 */
	public static function set_membership_service( Membership_Service $service ) {
		self::$membership_service = $service;
	}

	/**
	 * Whether Modula Pro is present (bound gallery is Pro-only).
	 *
	 * @return bool
	 */
	public static function is_entitled() {
		return defined( 'MODULA_PRO_VERSION' );
	}

	/**
	 * Create a Beta bound gallery from a media folder's direct attachment members.
	 *
	 * @param int $folder_id Media folder id.
	 * @return int|\WP_Error Gallery post ID on success.
	 */
	public static function create_from_media_folder( $folder_id ) {
		if ( ! self::is_entitled() ) {
			return new \WP_Error(
				'modula_bound_gallery_pro_required',
				__( 'Creating a bound gallery requires Modula Pro.', 'modula-best-grid-gallery' ),
				array( 'status' => 403 )
			);
		}

		if ( ! current_user_can( 'edit_posts' ) ) {
			return new \WP_Error(
				'modula_bound_gallery_forbidden',
				__( 'You are not allowed to create galleries.', 'modula-best-grid-gallery' ),
				array( 'status' => 403 )
			);
		}

		$folder_id = absint( $folder_id );
		if ( $folder_id < 1 ) {
			return new \WP_Error(
				'modula_bound_gallery_invalid_folder',
				__( 'Invalid media folder.', 'modula-best-grid-gallery' ),
				array( 'status' => 400 )
			);
		}

		$folder = self::folder_repository()->find( $folder_id );
		if ( null === $folder ) {
			return new \WP_Error(
				'modula_bound_gallery_folder_not_found',
				__( 'Media folder not found.', 'modula-best-grid-gallery' ),
				array( 'status' => 404 )
			);
		}

		$attachment_ids = self::direct_attachment_ids( $folder_id );
		$title          = isset( $folder['name'] ) ? sanitize_text_field( (string) $folder['name'] ) : '';
		if ( '' === $title ) {
			/* translators: %d: media folder id */
			$title = sprintf( __( 'Bound gallery #%d', 'modula-best-grid-gallery' ), $folder_id );
		}

		$gallery_id = wp_insert_post(
			array(
				'post_type'   => 'modula-gallery',
				'post_status' => 'publish',
				'post_title'  => $title,
			),
			true
		);

		if ( is_wp_error( $gallery_id ) ) {
			return $gallery_id;
		}

		$gallery_id = (int) $gallery_id;
		if ( $gallery_id < 1 ) {
			return new \WP_Error(
				'modula_bound_gallery_create_failed',
				__( 'Could not create the bound gallery.', 'modula-best-grid-gallery' ),
				array( 'status' => 500 )
			);
		}

		Beta_Settings::mark_as_beta_gallery( $gallery_id );
		update_post_meta( $gallery_id, self::META_TARGET_TYPE, self::TARGET_TYPE_MEDIA_FOLDER );
		update_post_meta( $gallery_id, self::META_TARGET_ID, (string) $folder_id );

		$defaults = array();
		if ( class_exists( 'Modula_CPT_Fields_Helper', false ) ) {
			$defaults = \Modula_CPT_Fields_Helper::get_defaults();
			if ( ! is_array( $defaults ) ) {
				$defaults = array();
			}
		}
		update_post_meta( $gallery_id, 'modula-settings', $defaults );
		$image_rows = self::build_image_rows( $attachment_ids );
		update_post_meta( $gallery_id, 'modula-images', $image_rows );

		if ( class_exists( '\Modula\V2\Meta_Sync', false ) ) {
			\Modula\V2\Meta_Sync::ensure_default_settings( $gallery_id );
			\Modula\V2\Meta_Sync::sync_modula_images_v2_from_list( $gallery_id, $image_rows );
		}

		return $gallery_id;
	}

	/**
	 * Whether this post is a bound gallery (Beta + bind target meta).
	 *
	 * @param int $gallery_id Gallery post ID.
	 * @return bool
	 */
	public static function is_bound( $gallery_id ) {
		$gallery_id = absint( $gallery_id );
		if ( $gallery_id < 1 ) {
			return false;
		}

		if ( ! Beta_Settings::is_beta_gallery( $gallery_id ) ) {
			return false;
		}

		$type = (string) get_post_meta( $gallery_id, self::META_TARGET_TYPE, true );
		$id   = (string) get_post_meta( $gallery_id, self::META_TARGET_ID, true );

		return '' !== $type && '' !== $id;
	}

	/**
	 * Whether the bind target is a media folder. Remote-prefix catalog is not derived here.
	 *
	 * @param int $gallery_id Gallery post ID.
	 * @return bool
	 */
	public static function is_media_folder_bound( $gallery_id ) {
		if ( ! self::is_bound( $gallery_id ) ) {
			return false;
		}

		$type = (string) get_post_meta( $gallery_id, self::META_TARGET_TYPE, true );
		$id   = absint( get_post_meta( $gallery_id, self::META_TARGET_ID, true ) );

		return self::TARGET_TYPE_MEDIA_FOLDER === $type && $id > 0;
	}

	/**
	 * Bound-gallery exclusions for this gallery (attachment ids).
	 *
	 * @param int $gallery_id Gallery post ID.
	 * @return int[]
	 */
	public static function get_exclusions( $gallery_id ) {
		$gallery_id = absint( $gallery_id );
		if ( $gallery_id < 1 ) {
			return array();
		}

		$raw = get_post_meta( $gallery_id, self::META_EXCLUSIONS, true );
		if ( ! is_array( $raw ) ) {
			return array();
		}

		$ids = array();
		foreach ( $raw as $id ) {
			$id = absint( $id );
			if ( $id > 0 ) {
				$ids[ $id ] = $id;
			}
		}

		return array_values( $ids );
	}

	/**
	 * Hide a source attachment in this gallery only. Does not unassign the media folder or delete the file.
	 *
	 * @param int $gallery_id    Gallery post ID.
	 * @param int $attachment_id Attachment ID.
	 * @return bool
	 */
	public static function exclude_attachment( $gallery_id, $attachment_id ) {
		$gallery_id    = absint( $gallery_id );
		$attachment_id = absint( $attachment_id );
		if ( $gallery_id < 1 || $attachment_id < 1 || ! self::is_bound( $gallery_id ) ) {
			return false;
		}

		$exclusions = self::get_exclusions( $gallery_id );
		if ( ! in_array( $attachment_id, $exclusions, true ) ) {
			$exclusions[] = $attachment_id;
			update_post_meta( $gallery_id, self::META_EXCLUSIONS, $exclusions );
		}

		return true;
	}

	/**
	 * Derive the bound catalog: source ids − exclusions + gallery-local chrome, overlay attachment text.
	 * Unbound / classic galleries and remote-prefix binds are returned unchanged.
	 *
	 * @param int   $gallery_id  Gallery post ID.
	 * @param array $stored_rows Stored gallery items (modula-images and/or v2 mixed rows).
	 * @return array
	 */
	public static function apply_derived_catalog( $gallery_id, $stored_rows ) {
		if ( ! is_array( $stored_rows ) ) {
			$stored_rows = array();
		}

		$gallery_id = absint( $gallery_id );
		if ( ! self::is_media_folder_bound( $gallery_id ) ) {
			return $stored_rows;
		}

		$folder_id  = absint( get_post_meta( $gallery_id, self::META_TARGET_ID, true ) );
		$source_ids = self::direct_attachment_ids( $folder_id );
		$derived    = self::merge_source_with_gallery_rows(
			$stored_rows,
			$source_ids,
			self::get_exclusions( $gallery_id )
		);

		return self::overlay_attachment_text( $derived );
	}

	/**
	 * Stored `modula-images` after bound-catalog derive (writes and canonical indexes).
	 *
	 * @param int $gallery_id Gallery post ID.
	 * @return array[]
	 */
	public static function get_image_rows( $gallery_id ) {
		$raw = get_post_meta( absint( $gallery_id ), 'modula-images', true );
		if ( ! is_array( $raw ) ) {
			$raw = array();
		}

		return self::apply_derived_catalog( $gallery_id, $raw );
	}

	/**
	 * Direct attachment members of a media folder (no nested children).
	 *
	 * @param int $folder_id Media folder id.
	 * @return int[]
	 */
	public static function direct_attachment_ids( $folder_id ) {
		$folder_id = absint( $folder_id );
		if ( $folder_id < 1 ) {
			return array();
		}

		$objects = self::membership_service()->list_objects( $folder_id, 'attachment' );
		$ids     = array();
		foreach ( $objects as $row ) {
			if ( ! is_array( $row ) || ! isset( $row['object_id'] ) ) {
				continue;
			}
			$id = absint( $row['object_id'] );
			if ( $id > 0 ) {
				$ids[] = $id;
			}
		}

		return $ids;
	}

	/**
	 * @param int[] $attachment_ids Attachment ids in append order.
	 * @return array[]
	 */
	private static function build_image_rows( array $attachment_ids ) {
		$rows = array();
		foreach ( $attachment_ids as $attachment_id ) {
			$attachment_id = absint( $attachment_id );
			$attachment    = get_post( $attachment_id );
			if ( ! $attachment ) {
				continue;
			}

			$rows[] = array(
				'id'          => $attachment_id,
				'alt'         => sanitize_text_field( get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) ),
				'title'       => sanitize_text_field( $attachment->post_title ),
				'description' => function_exists( 'wp_filter_post_kses' )
					? wp_filter_post_kses( $attachment->post_content )
					: (string) $attachment->post_content,
				'halign'      => 'center',
				'valign'      => 'middle',
				'link'        => '',
				'target'      => '',
				'width'       => 2,
				'height'      => 2,
				'filters'     => '',
				'url'         => function_exists( 'wp_get_attachment_image_url' )
					? (string) wp_get_attachment_image_url( $attachment_id, 'full' )
					: '',
			);
		}

		return $rows;
	}

	/**
	 * Keep gallery-local chrome in stored order, drop excluded / departed members, append never-seen source ids.
	 *
	 * @param array $stored_rows Stored gallery items.
	 * @param int[] $source_ids  Direct bind-target attachment ids.
	 * @param int[] $exclusions  Bound-gallery exclusions.
	 * @return array
	 */
	private static function merge_source_with_gallery_rows( array $stored_rows, array $source_ids, array $exclusions ) {
		$excluded = array();
		foreach ( $exclusions as $id ) {
			$id = absint( $id );
			if ( $id > 0 ) {
				$excluded[ $id ] = true;
			}
		}

		$visible = array();
		foreach ( $source_ids as $id ) {
			$id = absint( $id );
			if ( $id > 0 && ! isset( $excluded[ $id ] ) ) {
				$visible[ $id ] = true;
			}
		}

		$result = array();
		$seen   = array();
		foreach ( $stored_rows as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			if ( self::is_gallery_local_row( $row ) ) {
				$result[] = $row;
				continue;
			}

			$id = isset( $row['id'] ) ? absint( $row['id'] ) : 0;
			if ( $id < 1 || ! isset( $visible[ $id ] ) ) {
				continue;
			}

			$result[]    = $row;
			$seen[ $id ] = true;
		}

		foreach ( $source_ids as $id ) {
			$id = absint( $id );
			if ( $id < 1 || ! isset( $visible[ $id ] ) || isset( $seen[ $id ] ) ) {
				continue;
			}
			foreach ( self::build_image_rows( array( $id ) ) as $new_row ) {
				$result[]    = $new_row;
				$seen[ $id ] = true;
			}
		}

		return $result;
	}

	/**
	 * Title / alt / caption live on the attachment, not the modula-images cache.
	 *
	 * @param array $rows Catalog rows.
	 * @return array
	 */
	private static function overlay_attachment_text( array $rows ) {
		foreach ( $rows as $i => $row ) {
			if ( ! is_array( $row ) || self::is_gallery_local_row( $row ) ) {
				continue;
			}

			$id = isset( $row['id'] ) ? absint( $row['id'] ) : 0;
			if ( $id < 1 ) {
				continue;
			}

			$attachment = get_post( $id );
			if ( ! $attachment || ( isset( $attachment->post_type ) && 'attachment' !== $attachment->post_type ) ) {
				continue;
			}

			$row['title']       = sanitize_text_field( $attachment->post_title );
			$row['alt']         = sanitize_text_field( get_post_meta( $id, '_wp_attachment_image_alt', true ) );
			$row['description'] = function_exists( 'wp_filter_post_kses' )
				? wp_filter_post_kses( $attachment->post_content )
				: (string) $attachment->post_content;
			if ( isset( $attachment->post_excerpt ) ) {
				$row['caption'] = $attachment->post_excerpt;
			}

			$rows[ $i ] = $row;
		}

		return $rows;
	}

	/**
	 * Content blocks, shortcodes, and video templates stay on the gallery; they are not bind-target members.
	 *
	 * @param array $row Catalog row.
	 * @return bool
	 */
	private static function is_gallery_local_row( array $row ) {
		if ( class_exists( '\Modula\V2\Images\Adapter', false ) ) {
			if ( \Modula\V2\Images\Adapter::is_embedded_gallery_item( $row ) || \Modula\V2\Images\Adapter::is_video_template_row( $row ) ) {
				return true;
			}
		}

		$kind = isset( $row['itemKind'] ) ? (string) $row['itemKind'] : '';
		if ( 'content_block' === $kind || 'shortcode' === $kind ) {
			return true;
		}

		if ( ! empty( $row['video_template'] ) ) {
			return true;
		}

		if ( isset( $row['id'] ) && is_string( $row['id'] ) && 0 === strpos( $row['id'], 'video_template_' ) ) {
			return true;
		}

		return false;
	}

	/**
	 * @return Folder_Repository
	 */
	private static function folder_repository() {
		if ( null !== self::$folder_repository ) {
			return self::$folder_repository;
		}

		return Folders_Controller::folder_repository();
	}

	/**
	 * @return Membership_Service
	 */
	private static function membership_service() {
		if ( null !== self::$membership_service ) {
			return self::$membership_service;
		}

		return Memberships_Controller::service();
	}
}
