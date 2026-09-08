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
