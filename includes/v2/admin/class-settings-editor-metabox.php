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
	 * Extension slug => [ 'available' => bool, 'enabled' => bool ] for Pro plan vs toggle state (Extensions::get_extensions).
	 *
	 * @return array<string, array<string, bool>>
	 */
	private static function get_extension_entitlements_for_editor() {
		$instance = class_exists( '\Modula_Pro\Extensions\Extensions' )
			? \Modula_Pro\Extensions\Extensions::get_instance()
			: \Modula_Extensions_Base::get_instance();
		if ( ! is_object( $instance ) || ! method_exists( $instance, 'get_extensions' ) ) {
			return array();
		}
		$extensions = $instance->get_extensions();
		if ( ! is_array( $extensions ) ) {
			return array();
		}
		$out = array();
		foreach ( $extensions as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}
			if ( ! empty( $row['is_divider'] ) ) {
				continue;
			}
			$slug = isset( $row['slug'] ) ? (string) $row['slug'] : '';
			if ( '' === $slug || 0 === strpos( $slug, 'divider-' ) ) {
				continue;
			}
			$out[ $slug ] = array(
				'available' => ! empty( $row['available'] ),
				'enabled'   => ! empty( $row['enabled'] ),
			);
		}
		/**
		 * Filter extension plan/toggle flags exposed to the v2 settings editor (e.g. gallery type gates).
		 *
		 * @param array<string, array<string, bool>> $out Slug => [ available, enabled ].
		 */
		return apply_filters( 'modula_settings_editor_extension_entitlements', $out );
	}

	/**
	 * Shortcode rows for the gallery takeover sidebar (embed + Pro extras via filter).
	 *
	 * @param int $post_id Gallery post ID.
	 * @return list<array{id:string,label:string,code:string,description:string}>
	 */
	private static function get_gallery_shortcode_rows_for_editor( $post_id ) {
		$post_id = (int) $post_id;
		if ( $post_id <= 0 ) {
			return array();
		}
		$post = get_post( $post_id );
		if ( ! $post || 'modula-gallery' !== $post->post_type ) {
			return array();
		}
		if ( 'auto-draft' === $post->post_status ) {
			return array();
		}

		$main_description = sprintf(
			// translators: %1$s and %2$s: HTML underline wrappers around “post or a page”.
			__( 'You can use this to display your newly created gallery inside a %1$s post or a page %2$s.', 'modula-best-grid-gallery' ),
			'<u>',
			'</u>'
		);

		$rows   = array();
		$rows[] = array(
			'id'          => 'modula',
			'label'       => __( 'Embed gallery', 'modula-best-grid-gallery' ),
			'code'        => '[modula id="' . $post_id . '"]',
			'description' => wp_kses_post( $main_description ),
		);

		$extra = apply_filters( 'modula_admin_aditional_shortcodes_dropdown', array(), $post );
		if ( is_array( $extra ) ) {
			foreach ( $extra as $key => $item ) {
				if ( ! is_array( $item ) || empty( $item['code'] ) ) {
					continue;
				}
				$desc = isset( $item['description'] ) ? (string) $item['description'] : '';
				$rows[] = array(
					'id'          => (string) $key,
					'label'       => self::shortcode_row_label_for_key( (string) $key ),
					'code'        => (string) $item['code'],
					'description' => wp_kses_post( $desc ),
				);
			}
		}

		return $rows;
	}

	/**
	 * @param string $key Filter array key (e.g. modula_link).
	 */
	private static function shortcode_row_label_for_key( $key ) {
		switch ( $key ) {
			case 'modula_link':
				return __( 'Link or image trigger', 'modula-best-grid-gallery' );
			case 'modula_download':
				return __( 'Download button', 'modula-best-grid-gallery' );
			case 'standalone_permalink':
				return __( 'Permalink', 'modula-best-grid-gallery' );
			default:
				$clean = str_replace( array( '_', '-' ), ' ', $key );
				return ucwords( trim( $clean ) );
		}
	}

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

		wp_enqueue_media(
			array(
				'post' => $post_id > 0 ? get_post( $post_id ) : null,
			)
		);

		// Image metadata modal: caption uses `wp.oldEditor` (TinyMCE + Quicktags), same as Pro bulk editor.
		wp_enqueue_editor();

		$scripts->load_js_asset(
			'modula-gallery-settings-editor',
			'assets/js/admin/settings-editor',
			array( 'wp-components', 'media-upload', 'jquery', 'backbone', 'editor' )
		);

		wp_set_script_translations(
			'modula-gallery-settings-editor',
			'modula-best-grid-gallery',
			MODULA_PATH . 'languages'
		);

		// Use the same version hash as the JS bundle (index.asset.php) so CSS cache
		// busts on every webpack build; MODULA_LITE_VERSION alone stays stale until release.
		$settings_editor_asset_path = MODULA_PATH . 'assets/js/admin/settings-editor/index.asset.php';
		$settings_editor_style_ver  = MODULA_LITE_VERSION;
		if ( file_exists( $settings_editor_asset_path ) ) {
			$settings_editor_asset = require $settings_editor_asset_path;
			if ( is_array( $settings_editor_asset ) && ! empty( $settings_editor_asset['version'] ) ) {
				$settings_editor_style_ver = $settings_editor_asset['version'];
			}
		}

		wp_enqueue_style(
			'modula-gallery-settings-editor',
			MODULA_URL . 'assets/js/admin/settings-editor/index.css',
			array( 'wp-components' ),
			$settings_editor_style_ver
		);

		$cb_gf_url = \Modula_Frontend_Adapter::content_block_google_fonts_stylesheet_url_for_presets(
			array_keys( \Modula_Frontend_Adapter::content_block_google_font_registry() )
		);
		if ( is_string( $cb_gf_url ) && '' !== $cb_gf_url ) {
			$cb_gf_handle = 'modula-cb-google-fonts-settings-preview';
			if ( ! wp_style_is( $cb_gf_handle, 'registered' ) ) {
				wp_register_style( $cb_gf_handle, $cb_gf_url, array(), null );
			}
			wp_enqueue_style( $cb_gf_handle );
		}

		if ( Gallery_Takeover_Admin::should_use_takeover() ) {
			Gallery_Takeover_Admin::enqueue_takeover_styles( $scripts );
		}

		$gallery_preview_css = MODULA_PATH . 'assets/css/front/modula-gallery.css';
		if ( file_exists( $gallery_preview_css ) ) {
			wp_enqueue_style(
				'modula-gallery-preview-front',
				MODULA_URL . 'assets/css/front/modula-gallery.css',
				array(),
				MODULA_LITE_VERSION
			);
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

		$form_ui       = \Modula\V2\Settings\Settings_Editor_Presenter::get_form_ui_for_localize();
		$group_upsells = \Modula\V2\Settings\Settings_Editor_Presenter::get_group_upsells_for_localize();

		$extensions_instance    = class_exists( '\Modula_Pro\Extensions\Extensions' )
			? \Modula_Pro\Extensions\Extensions::get_instance()
			: \Modula_Extensions_Base::get_instance();
		$active_extension_slugs = array();
		if ( is_object( $extensions_instance ) && method_exists( $extensions_instance, 'get_active_extensions' ) ) {
			$raw_active = $extensions_instance->get_active_extensions();
			if ( is_array( $raw_active ) ) {
				$active_extension_slugs = array_values( $raw_active );
			}
		}
		/**
		 * Filter active Modula extension slugs passed to the v2 settings editor (gated fields, e.g. gallery type).
		 *
		 * @param string[] $active_extension_slugs Slugs from Extensions::get_active_extensions().
		 */
		$active_extension_slugs = apply_filters( 'modula_settings_editor_active_extensions', $active_extension_slugs );

		$extension_entitlements = self::get_extension_entitlements_for_editor();

		$uploads           = wp_upload_dir();
		$folder_browse_src = isset( $uploads['basedir'] ) ? $uploads['basedir'] : '';
		/**
		 * Default server path for the folder-import browser (matches {@see Modula_Gallery_Upload::$default_dir}).
		 *
		 * @param string $folder_browse_src `wp_upload_dir()['basedir']`.
		 */
		$folder_browse_root = (string) apply_filters( 'modula_gallery_upload_default_dir', $folder_browse_src );

		$post_status      = $post_id ? get_post_status( $post_id ) : '';
		$status_object    = $post_status ? get_post_status_object( $post_status ) : null;
		$post_type_object = get_post_type_object( 'modula-gallery' );

		$post_status_choices = array();
		$status_slugs        = array( 'publish', 'draft', 'pending', 'private' );
		foreach ( $status_slugs as $slug ) {
			$obj = get_post_status_object( $slug );
			if ( ! is_object( $obj ) || empty( $obj->label ) ) {
				continue;
			}
			$post_status_choices[] = array(
				'value' => $slug,
				'label' => $obj->label,
			);
		}
		/**
		 * Filter status options shown in the takeover title bar status dropdown.
		 *
		 * @param array<int, array{value: string, label: string}> $post_status_choices Rows for the React editor.
		 * @param int                                             $post_id            Current gallery post ID.
		 */
		$post_status_choices = apply_filters( 'modula_settings_editor_post_status_choices', $post_status_choices, $post_id );

		$show_rest_debug = ( defined( 'WP_DEBUG' ) && WP_DEBUG && current_user_can( 'manage_options' ) );
		/**
		 * Whether the metabox settings editor shows the collapsible raw REST payload block (debug aid).
		 *
		 * @param bool $show_rest_debug Default: true when {@see WP_DEBUG} and user can `manage_options`.
		 */
		$show_rest_debug = (bool) apply_filters( 'modula_settings_editor_show_rest_debug', $show_rest_debug );

		wp_localize_script(
			'modula-gallery-settings-editor',
			'modulaSettingsEditor',
			array(
				'galleryId'             => $post_id,
				'nonce'                 => wp_create_nonce( 'wp_rest' ),
				'isPro'                 => defined( 'MODULA_PRO_VERSION' ),
				'activeExtensionSlugs'  => $active_extension_slugs,
				'extensionEntitlements' => $extension_entitlements,
				'upgradeUrl'            => defined( 'MODULA_PRO_STORE_UPGRADE_URL' ) ? MODULA_PRO_STORE_UPGRADE_URL : 'https://wp-modula.com/pricing',
				'extensionsAdminUrl'    => admin_url( 'edit.php?post_type=modula-gallery&page=modula-addons' ),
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
				'postStatusChoices'     => $post_status_choices,
				'canEditGalleryStatus'  => (bool) ( $post_id && current_user_can( 'edit_post', $post_id ) ),
				'postTypeSingular'      => ( $post_type_object && ! empty( $post_type_object->labels->singular_name ) ) ? $post_type_object->labels->singular_name : __( 'Gallery', 'modula-best-grid-gallery' ),
				'modulaDocsBaseUrl'     => 'https://wp-modula.com/docs/',
				'pluginUrl'             => MODULA_URL,
				'pluginVersion'         => MODULA_LITE_VERSION,
				'formUi'                => $form_ui,
				'groupUpsells'          => $group_upsells,
				'folderBrowseRoot'      => $folder_browse_root,
				'showRestDebug'         => $show_rest_debug,
				'galleryShortcodes'     => array(
					'rows' => self::get_gallery_shortcode_rows_for_editor( $post_id ),
				),
			)
		);
	}
}
