<?php
/**
 * Host wiring: register the media-folder row action and handle create / Lite upsell.
 *
 * @package Modula
 */

namespace Modula\Bound_Gallery;

defined( 'ABSPATH' ) || exit;

/**
 * Class Host
 */
final class Host {

	/**
	 * @return void
	 */
	public static function init() {
		if ( function_exists( 'add_action' ) ) {
			add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
			add_action( 'wp_enqueue_media', array( __CLASS__, 'enqueue_media_assets' ) );
			add_action( 'wp_ajax_modula_bound_gallery_create_from_media_folder', array( __CLASS__, 'ajax_create_from_media_folder' ) );
		}

		if ( function_exists( 'did_action' ) && did_action( 'plugins_loaded' ) ) {
			self::register_row_action();
			return;
		}

		if ( function_exists( 'add_action' ) ) {
			add_action( 'plugins_loaded', array( __CLASS__, 'register_row_action' ), 20 );
			return;
		}

		self::register_row_action();
	}

	/**
	 * Register Create bound gallery on the media_folder action slot.
	 *
	 * @return bool
	 */
	public static function register_row_action() {
		if ( ! function_exists( 'wpchill_folders_register_row_action' ) ) {
			return false;
		}

		return wpchill_folders_register_row_action(
			'media_folder',
			array(
				'id'    => Bound_Gallery::ACTION_ID,
				'label' => __( 'Create bound gallery', 'modula-best-grid-gallery' ),
			)
		);
	}

	/**
	 * @param string $hook Admin page hook.
	 * @return void
	 */
	public static function enqueue( $hook ) {
		if ( 'upload.php' !== $hook ) {
			return;
		}

		self::enqueue_assets();
	}

	/**
	 * Media modal pickers also show the organizer tree.
	 *
	 * @return void
	 */
	public static function enqueue_media_assets() {
		if ( function_exists( 'is_admin' ) && ! is_admin() ) {
			return;
		}

		self::enqueue_assets();
	}

	/**
	 * @return void
	 */
	private static function enqueue_assets() {
		if ( ! current_user_can( 'upload_files' ) ) {
			return;
		}

		$script_rel = 'assets/js/admin/bound-gallery-media-folder.js';
		$script_abs = MODULA_PATH . $script_rel;
		if ( ! is_readable( $script_abs ) ) {
			return;
		}

		$handle = 'modula-bound-gallery-media-folder';
		wp_enqueue_script(
			$handle,
			MODULA_URL . $script_rel,
			array( 'jquery' ),
			defined( 'MODULA_LITE_VERSION' ) ? MODULA_LITE_VERSION : '1.0.0',
			true
		);

		wp_localize_script(
			$handle,
			'modulaBoundGallery',
			array(
				'actionId' => Bound_Gallery::ACTION_ID,
				'isPro'    => Bound_Gallery::is_entitled(),
				'ajaxUrl'  => admin_url( 'admin-ajax.php' ),
				'nonce'    => wp_create_nonce( 'modula_bound_gallery_create' ),
			)
		);
	}

	/**
	 * AJAX: Pro creates the gallery and returns the editor URL.
	 *
	 * @return void
	 */
	public static function ajax_create_from_media_folder() {
		check_ajax_referer( 'modula_bound_gallery_create', 'nonce' );

		if ( ! Bound_Gallery::is_entitled() ) {
			wp_send_json_error(
				array(
					'code'    => 'modula_bound_gallery_pro_required',
					'message' => __( 'Creating a bound gallery requires Modula Pro.', 'modula-best-grid-gallery' ),
					'upsell'  => true,
				),
				403
			);
		}

		$folder_id = isset( $_POST['folder_id'] ) ? absint( wp_unslash( $_POST['folder_id'] ) ) : 0;
		$result    = Bound_Gallery::create_from_media_folder( $folder_id );
		if ( is_wp_error( $result ) ) {
			$data   = $result->get_error_data();
			$status = ( is_array( $data ) && isset( $data['status'] ) ) ? (int) $data['status'] : 500;
			if ( $status < 400 ) {
				$status = 500;
			}
			wp_send_json_error(
				array(
					'code'    => $result->get_error_code(),
					'message' => $result->get_error_message(),
				),
				$status
			);
		}

		$edit_url = get_edit_post_link( (int) $result, 'raw' );
		wp_send_json_success(
			array(
				'id'      => (int) $result,
				'editUrl' => $edit_url ? $edit_url : '',
			)
		);
	}
}
