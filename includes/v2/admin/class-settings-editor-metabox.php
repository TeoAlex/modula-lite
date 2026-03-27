<?php
/**
 * Experimental React settings editor: dedicated metabox and assets.
 *
 * Gated by {@see 'modula_enable_modern_settings_editor'}. Kept under v2 for straightforward removal later.
 *
 * @package Modula
 */

namespace Modula\V2\Admin;

defined( 'ABSPATH' ) || exit;

/**
 * Class Settings_Editor_Metabox
 */
class Settings_Editor_Metabox {

	public const META_BOX_ID = 'modula-settings-editor-v2';

	/**
	 * Hook admin UI for the settings editor.
	 *
	 * @return void
	 */
	public static function init() {
		if ( ! is_admin() ) {
			return;
		}

		// After core Modula metaboxes (Gallery, Settings) so this sits below classic Settings.
		add_action( 'add_meta_boxes_modula-gallery', array( __CLASS__, 'register_metabox' ), 12 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_scripts' ), 20 );
	}

	/**
	 * @return void
	 */
	public static function register_metabox() {
		if ( ! apply_filters( 'modula_enable_modern_settings_editor', false ) ) {
			return;
		}

		if ( Gallery_Takeover_Admin::should_use_takeover() ) {
			return;
		}

		add_meta_box(
			self::META_BOX_ID,
			__( 'Gallery settings (v2 preview)', 'modula-best-grid-gallery' ),
			array( __CLASS__, 'render_metabox' ),
			'modula-gallery',
			'normal',
			'high'
		);
	}

	/**
	 * @param \WP_Post $_post Post object (metabox API).
	 * @return void
	 */
	public static function render_metabox( $_post ) {
		echo '<div id="modula-settings-editor-root" class="modula-settings-editor-mount"></div>';
	}

	/**
	 * @param string $hook_suffix Current admin page filename.
	 * @return void
	 */
	public static function enqueue_scripts( $hook_suffix = '' ) {
		if ( ! apply_filters( 'modula_enable_modern_settings_editor', false ) ) {
			return;
		}

		if ( 'post.php' !== $hook_suffix && 'post-new.php' !== $hook_suffix ) {
			return;
		}

		$screen = get_current_screen();
		if ( ! $screen || 'post' !== $screen->base || 'modula-gallery' !== $screen->post_type ) {
			return;
		}

		global $post;
		$post_id = isset( $post->ID ) ? (int) $post->ID : 0;

		$scripts = \Modula\Scripts::get_instance();

		$scripts->load_js_asset(
			'modula-gallery-settings-editor',
			'assets/js/admin/settings-editor',
			array( 'wp-components' )
		);

		$scripts->load_css_asset(
			'modula-gallery-settings-editor',
			'assets/js/admin/settings-editor',
			array( 'wp-components' )
		);

		if ( Gallery_Takeover_Admin::should_use_takeover() ) {
			Gallery_Takeover_Admin::enqueue_takeover_styles( $scripts );
		}

		$grid_image_labels = array_merge(
			array(
				'default' => esc_html__( 'Default', 'modula-best-grid-gallery' ),
			),
			\Modula_Helper::get_image_sizes( true )
		);

		// Slider: same WP sizes as grid + Custom (matches Pro `slider_image_size` === 'custom' + dimensions/crop).
		$slider_image_size_labels = array_merge(
			$grid_image_labels,
			array(
				'custom' => esc_html__( 'Custom dimensions', 'modula-best-grid-gallery' ),
			)
		);

		// Thumbnail strip: Auto + WP sizes + Custom (Pro: `slider_syncing_nav_size` === 'custom' uses nav dimensions/crop).
		$slider_syncing_nav_size_labels = array_merge(
			array(
				'auto' => esc_html__( 'Auto', 'modula-best-grid-gallery' ),
			),
			\Modula_Helper::get_image_sizes( true ),
			array(
				'custom' => esc_html__( 'Custom dimensions', 'modula-best-grid-gallery' ),
			)
		);

		$takeover = Gallery_Takeover_Admin::should_use_takeover();

		$post_status      = $post_id ? get_post_status( $post_id ) : '';
		$status_object    = $post_status ? get_post_status_object( $post_status ) : null;
		$post_type_object = get_post_type_object( 'modula-gallery' );

		wp_localize_script(
			'modula-gallery-settings-editor',
			'modulaSettingsEditor',
			array(
				'galleryId'             => $post_id,
				'nonce'                 => wp_create_nonce( 'wp_rest' ),
				'isPro'                 => defined( 'MODULA_PRO_VERSION' ),
				'upgradeUrl'            => defined( 'MODULA_PRO_STORE_UPGRADE_URL' ) ? MODULA_PRO_STORE_UPGRADE_URL : 'https://wp-modula.com/pricing',
				'gridImageSizes'        => $grid_image_labels,
				'sliderImageSizes'      => $slider_image_size_labels,
				'sliderSyncingNavSizes' => $slider_syncing_nav_size_labels,
				'hoverEffects'          => \Modula_Helper::get_hover_effects_catalog_for_editor(),
				'takeover'              => $takeover,
				'listUrl'               => admin_url( 'edit.php?post_type=modula-gallery' ),
				'adminUrl'              => admin_url( 'index.php' ),
				'postTitle'             => $post_id ? get_the_title( $post_id ) : '',
				'postStatus'            => $post_status,
				'postStatusLabel'       => ( $status_object && ! empty( $status_object->label ) ) ? $status_object->label : $post_status,
				'postTypeSingular'      => ( $post_type_object && ! empty( $post_type_object->labels->singular_name ) ) ? $post_type_object->labels->singular_name : __( 'Gallery', 'modula-best-grid-gallery' ),
				'modulaDocsBaseUrl'     => 'https://wp-modula.com/docs/',
				'pluginVersion'         => MODULA_LITE_VERSION,
			)
		);
	}
}
