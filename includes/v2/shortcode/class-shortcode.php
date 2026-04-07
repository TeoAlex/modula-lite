<?php
/**
 * Modula v2 Shortcode.
 * Full shortcode implementation: reads from modula_settings_v2 and modula_images_v2 (JSON).
 * Fallback to legacy meta when v2 is empty.
 *
 * @package Modula
 */

namespace Modula\V2\Shortcode;

defined( 'ABSPATH' ) || exit;

/**
 * Class Shortcode
 *
 * Handles [modula] output: minimal HTML + JSON for modern frontend. Data from v2 JSON.
 */
class Shortcode {

	/** @var \Modula_Item_Data_Processor */
	private $item_processor;
	private $social_desktop_collapsed;
	/**
	 * Constructor.
	 *
	 * @param bool $register_shortcode When false, only builds payloads (e.g. REST bootstrap) without registering [modula].
	 */
	public function __construct( $register_shortcode = true ) {
		$this->item_processor = new \Modula_Item_Data_Processor();

		if ( ! $register_shortcode ) {
			return;
		}

		add_shortcode( 'modula', array( $this, 'render' ) );
		add_shortcode( 'Modula', array( $this, 'render' ) );

		add_action( 'modula_shortcode_after_items', 'modula_show_schemaorg', 90 );
		add_action( 'modula_shortcode_after_items', 'modula_edit_gallery', 100 );
	}

	/**
	 * Build the same JSON payload as the shortcode prints in the page (settings + items + metadata).
	 * Used by REST bootstrap so admin / JS can hydrate without inline JSON.
	 *
	 * @param int    $gallery_id Gallery post ID.
	 * @param string $align      Shortcode align attribute (optional).
	 * @param string $context    `public` (default) or `settings_editor` — editor preview: full item list, no filter/pagination UI data.
	 * @return array|null Gallery data array or null if settings are missing.
	 */
	public function get_bootstrap_payload( $gallery_id, $align = '', $context = 'public' ) {
		$settings = $this->get_gallery_settings( $gallery_id, $align );
		if ( empty( $settings ) ) {
			return null;
		}

		$images = $this->get_gallery_images( $gallery_id, $settings['flat'], $context );
		if ( ! is_array( $images ) ) {
			$images = array();
		}

		return $this->build_gallery_data( $gallery_id, $settings, $images, $context );
	}

	/**
	 * Render gallery shortcode.
	 *
	 * @param array $atts Shortcode attributes.
	 * @return string Gallery HTML.
	 */
	public function render( $atts ) {
		$atts = $this->parse_attributes( $atts );

		$gallery_id = $this->validate_gallery_id( $atts['id'] );
		if ( ! $gallery_id ) {
			return esc_html__( 'Gallery not found.', 'modula-best-grid-gallery' );
		}

		$gallery = $this->get_gallery_post( $gallery_id );
		if ( ! $gallery ) {
			return esc_html__( 'Gallery not found.', 'modula-best-grid-gallery' );
		}

		$settings = $this->get_gallery_settings( $gallery_id, $atts['align'] );
		if ( empty( $settings ) ) {
			return esc_html__( 'Gallery not found.', 'modula-best-grid-gallery' );
		}

		$pre_output = $this->check_pre_output_filter( $settings['flat'], $gallery );
		if ( false !== $pre_output ) {
			return $pre_output;
		}

		$images = $this->get_gallery_images( $gallery_id, $settings['flat'] );
		if ( empty( $images ) ) {
			return esc_html__( 'Gallery not found.', 'modula-best-grid-gallery' );
		}

		$this->enqueue_assets( $settings['flat'] );
		$this->enqueue_content_block_google_fonts_for_images( $images );

		$gallery_data    = $this->build_gallery_data( $gallery_id, $settings, $images, 'public' );
		$images_for_html = $images;
		$flat              = $settings['flat'];
		if (
			! empty( $gallery_data['metadata']['catalogPaged'] )
			&& \Modula\V2\Modern_Gallery::is_pagination_mode_enabled( $flat )
		) {
			$per = isset( $gallery_data['pagination']['perPage'] ) ? (int) $gallery_data['pagination']['perPage'] : 12;
			if ( $per < 1 ) {
				$per = 12;
			}
			$images_for_html = array_slice( $images, 0, $per );
		}

		return $this->render_output( $gallery_id, $settings, $gallery_data, $images_for_html );
	}

	private function parse_attributes( $atts ) {
		return wp_parse_args(
			$atts,
			array(
				'id'    => false,
				'align' => '',
			)
		);
	}

	private function validate_gallery_id( $gallery_id ) {
		if ( ! $gallery_id ) {
			return false;
		}
		return absint( $gallery_id );
	}

	private function get_gallery_post( $gallery_id ) {
		$gallery = get_post( $gallery_id );

		if ( ! $gallery ) {
			return null;
		}

		if ( 'private' === $gallery->post_status && ! is_user_logged_in() ) {
			return null;
		}

		if ( 'modula-gallery' !== get_post_type( $gallery ) ) {
			$gallery_posts = get_posts(
				array(
					'post_type'      => 'modula-gallery',
					'post_status'    => 'publish',
					'meta_query'     => array(
						array(
							'key'     => 'modula-id',
							'value'   => $gallery_id,
							'compare' => '=',
						),
					),
					'fields'         => 'ids',
					'posts_per_page' => 1,
				)
			);

			if ( empty( $gallery_posts ) ) {
				return null;
			}

			return get_post( $gallery_posts[0] );
		}

		return $gallery;
	}

	/**
	 * Get gallery settings from v2 JSON (modula_settings_v2), with legacy fallback.
	 * Returns a bag: grouped (for frontend JSON), flat (for PHP item processor/filters), type, align, gallery_id.
	 *
	 * @param int    $gallery_id Gallery ID.
	 * @param string $align      Alignment attribute.
	 * @return array{grouped: array, flat: array, type: string, align: string, gallery_id: string}
	 */
	private function get_gallery_settings( $gallery_id, $align ) {
		$grouped = \Modula\V2\Meta_Sync::get_settings_v2( $gallery_id );

		if ( ! empty( $grouped ) && is_array( $grouped ) ) {
			$flat = \Modula\V2\Settings\Adapter::to_flat( $grouped );
			$flat = $this->normalize_flat( $flat, $gallery_id, $align );
			$type = $flat['type'] ?? 'creative-gallery';
			return array(
				'grouped'    => $grouped,
				'flat'       => $flat,
				'type'       => $type,
				'align'      => $align,
				'gallery_id' => $flat['gallery_id'],
			);
		}

		$raw     = apply_filters(
			'modula_backwards_compatibility_front',
			get_post_meta( $gallery_id, 'modula-settings', true )
		);
		$flat    = $this->normalize_flat( is_array( $raw ) ? $raw : array(), $gallery_id, $align );
		$grouped = \Modula\V2\Settings\Adapter::to_grouped( $flat );

		return array(
			'grouped'    => $grouped,
			'flat'       => $flat,
			'type'       => $flat['type'] ?? 'creative-gallery',
			'align'      => $align,
			'gallery_id' => $flat['gallery_id'],
		);
	}

	/**
	 * Normalize flat array: merge defaults, add gallery_id, type, align.
	 *
	 * @param array  $flat       Flat settings.
	 * @param int    $gallery_id Gallery ID.
	 * @param string $align      Alignment.
	 * @return array
	 */
	private function normalize_flat( array $flat, $gallery_id, $align ) {
		$defaults = \Modula_CPT_Fields_Helper::get_defaults();

		if ( isset( $flat['type'] ) && 'grid' === $flat['type'] && empty( $flat['grid_type'] ) ) {
			unset( $flat['grid_type'] );
		}

		$flat = wp_parse_args( $flat, $defaults );

		$flat['gallery_id'] = 'modula-' . $gallery_id;
		$flat['type']       = $flat['type'] ?? 'creative-gallery';
		$flat['align']      = $align;

		return $flat;
	}

	private function check_pre_output_filter( $settings, $gallery ) {
		$pre_gallery_html = apply_filters( 'modula_pre_output_filter_check', false, $settings, $gallery );

		if ( false !== $pre_gallery_html ) {
			return apply_filters( 'modula_pre_output_filter', '', $settings, $gallery );
		}

		return false;
	}

	/**
	 * Get gallery images from v2 JSON (modula_images_v2), with legacy fallback.
	 *
	 * @param int    $gallery_id Gallery ID.
	 * @param array  $settings   Gallery settings.
	 * @param string $context    `public` (default) or `settings_editor` — editor preview keeps modula-images order (no shuffle).
	 * @return array Gallery images.
	 */
	public function get_gallery_images( $gallery_id, $settings, $context = 'public' ) {
		$images = \Modula\V2\Meta_Sync::get_images_v2( $gallery_id );

		if ( empty( $images ) || ! is_array( $images ) ) {
			$images = get_post_meta( $gallery_id, 'modula-images', true );
		}

		if ( empty( $images ) || ! is_array( $images ) ) {
			return array();
		}

		$images = apply_filters( 'modula_gallery_before_shuffle_images', $images, $settings );

		$type              = $settings['type'] ?? 'creative-gallery';
		$shuffle_permitted = apply_filters(
			'modula_shuffle_grid_types',
			array( 'creative-gallery', 'grid', 'justified-grid', 'parallax-masonry', 'uniform-grid' ),
			$settings
		);

		$shuffle_on     = ! empty( $settings['shuffle'] ) && ( true === $settings['shuffle'] || '1' === $settings['shuffle'] || 1 === $settings['shuffle'] );
		$editor_preview = is_string( $context ) && 'settings_editor' === $context;
		$has_embedded   = $this->list_contains_embedded_items( $images );
		if ( $shuffle_on && in_array( $type, $shuffle_permitted, true ) && ! $editor_preview && ! $has_embedded ) {
			$images = $this->deterministic_shuffle( $images, $gallery_id );
		}

		$images = $this->apply_image_reports( $images );

		return apply_filters( 'modula_gallery_images', $images, $settings );
	}

	private function apply_image_reports( $images ) {
		if ( empty( $images ) ) {
			return $images;
		}

		$image_ids = array();
		foreach ( $images as $im ) {
			if ( ! is_array( $im ) || \Modula\V2\Images\Adapter::is_embedded_gallery_item( $im ) ) {
				continue;
			}
			if ( ! isset( $im['id'] ) ) {
				continue;
			}
			$iid = absint( $im['id'] );
			if ( $iid > 0 ) {
				$image_ids[] = $iid;
			}
		}
		$image_ids = array_values( array_unique( $image_ids ) );
		if ( empty( $image_ids ) ) {
			return $images;
		}

		$alt_texts = $this->get_image_alt_texts( $image_ids );
		$post_data = $this->get_image_post_data( $image_ids );

		foreach ( $images as &$image ) {
			if ( ! isset( $image['id'] ) ) {
				continue;
			}

			$image_id = absint( $image['id'] );

			if ( isset( $alt_texts[ $image_id ] ) ) {
				$image['alt'] = $alt_texts[ $image_id ];
			}

			if ( isset( $post_data[ $image_id ] ) ) {
				$post           = $post_data[ $image_id ];
				$image['title'] = $post->post_title;
				// Match attachment “Description” (post_content) and REST patch / rest_build_single_image_row(); caption stays excerpt.
				$image['description'] = $post->post_content;
				$image['caption']     = $post->post_excerpt;
			}
		}

		return $images;
	}

	private function get_image_alt_texts( $image_ids ) {
		global $wpdb;

		if ( empty( $image_ids ) ) {
			return array();
		}

		$placeholders = implode( ',', array_fill( 0, count( $image_ids ), '%d' ) );

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare
		$results = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT post_id, meta_value 
				FROM {$wpdb->postmeta} 
				WHERE post_id IN ({$placeholders}) 
				AND meta_key = '_wp_attachment_image_alt'",
				$image_ids
			),
			OBJECT_K
		);

		$alt_texts = array();
		foreach ( $results as $post_id => $row ) {
			$alt_texts[ absint( $post_id ) ] = $row->meta_value;
		}

		return $alt_texts;
	}

	private function get_image_post_data( $image_ids ) {
		global $wpdb;

		if ( empty( $image_ids ) ) {
			return array();
		}

		$placeholders = implode( ',', array_fill( 0, count( $image_ids ), '%d' ) );

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare
		$results = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT ID, post_title, post_excerpt, post_content 
				FROM {$wpdb->posts} 
				WHERE ID IN ({$placeholders})",
				$image_ids
			),
			OBJECT_K
		);

		$post_data = array();
		foreach ( $results as $post_id => $post ) {
			$post_data[ absint( $post_id ) ] = $post;
		}

		return $post_data;
	}

	private function enqueue_assets( $settings ) {
		$suffix = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';
		wp_register_script( 'dompurify', MODULA_URL . 'assets/js/front/purify.min.js', array(), MODULA_LITE_VERSION, true );
		wp_register_script( 'modula-fancybox', MODULA_URL . 'assets/js/front/fancybox' . $suffix . '.js', array( 'jquery', 'modulaFancybox' ), MODULA_LITE_VERSION, true );
		wp_register_script( 'modulaFancybox', MODULA_URL . 'assets/js/front/modula-fancybox' . $suffix . '.js', array( 'dompurify' ), MODULA_LITE_VERSION, true );

		$css_handle = 'modula-gallery';
		$css_path   = MODULA_URL . 'assets/css/front/modula-gallery.css';
		$css_file   = MODULA_PATH . 'assets/css/front/modula-gallery.css';

		if ( file_exists( $css_file ) && ! wp_style_is( $css_handle, 'enqueued' ) ) {
			wp_enqueue_style( $css_handle, $css_path, array(), MODULA_LITE_VERSION );
		}

		$script_handle = 'modula-gallery';
		$script_path   = MODULA_URL . 'assets/js/front/modula-gallery.js';
		$script_file   = MODULA_PATH . 'assets/js/front/modula-gallery.js';

		if ( file_exists( $script_file ) && ! wp_script_is( $script_handle, 'enqueued' ) ) {
			wp_enqueue_script( $script_handle, $script_path, array(), MODULA_LITE_VERSION, true );
		}
	}

	/**
	 * Enqueue Google Fonts CSS for content_block rows that use `gf-*` presets (one request per unique combination).
	 *
	 * @param array<int, mixed> $images Gallery rows (attachments + embedded).
	 */
	private function enqueue_content_block_google_fonts_for_images( $images ) {
		if ( ! is_array( $images ) ) {
			return;
		}
		$presets = array();
		foreach ( $images as $row ) {
			if ( ! is_array( $row ) || ! \Modula\V2\Images\Adapter::is_embedded_gallery_item( $row ) ) {
				continue;
			}
			if ( \Modula\V2\Images\Adapter::ITEM_KIND_CONTENT_BLOCK !== \Modula\V2\Images\Adapter::get_item_kind( $row ) ) {
				continue;
			}
			$fp = isset( $row['blockFontPreset'] ) ? sanitize_key( (string) $row['blockFontPreset'] ) : '';
			if ( '' !== $fp && 0 === strpos( $fp, 'gf-' ) ) {
				$presets[] = $fp;
			}
		}
		$url = \Modula_Frontend_Adapter::content_block_google_fonts_stylesheet_url_for_presets( $presets );
		if ( ! is_string( $url ) || '' === $url ) {
			return;
		}
		$handle = 'modula-cb-gf-' . md5( $url );
		if ( ! wp_style_is( $handle, 'registered' ) ) {
			wp_register_style( $handle, $url, array(), null );
		}
		wp_enqueue_style( $handle );
	}

	private function build_gallery_data( $gallery_id, $settings, $images, $context = 'public' ) {
		$context        = is_string( $context ) ? $context : 'public';
		$editor_preview = ( 'settings_editor' === $context );

		$flat         = $settings['flat'];
		$grouped      = $settings['grouped'];
		$type         = $settings['type'];
		$total_images = is_array( $images ) ? count( $images ) : 0;

		$server_catalog = \Modula\V2\Modern_Gallery::gallery_needs_server_item_catalog(
			absint( $gallery_id ),
			$total_images,
			$flat
		);

		$effective_catalog = $server_catalog && ! $editor_preview;

		$pagination_cfg = $this->build_pagination_config( $grouped, $flat, $total_images, $effective_catalog );
		$filtering_cfg  = $this->build_filtering_config( $grouped, $effective_catalog );

		$images_for_items = $images;
		$pagination_mode_on = \Modula\V2\Modern_Gallery::is_pagination_mode_enabled( $flat );
		if ( $effective_catalog && $pagination_mode_on && is_array( $images ) ) {
			$per = (int) ( $pagination_cfg['perPage'] ?? 12 );
			if ( $per < 1 ) {
				$per = 12;
			}
			$images_for_items = array_slice( $images, 0, $per );
		}

		$items = $this->build_converted_items_list( $gallery_id, $flat, $images_for_items, $images );

		$gallery_data = array(
			'settings'   => $grouped,
			'items'      => $items,
			'metadata'   => array(
				'galleryId'        => $gallery_id,
				'outputSchema'     => \Modula\V2\Modern_Gallery::OUTPUT_SCHEMA_VERSION,
				'catalogPaged'     => $effective_catalog,
			),
			'pagination' => $pagination_cfg,
			'filtering'  => $filtering_cfg,
		);

		if ( $effective_catalog ) {
			$gallery_data['catalogApi'] = array(
				'itemsUrl' => rest_url( 'modula/v2/gallery/' . absint( $gallery_id ) . '/items' ),
			);
		}

		$gallery_data = apply_filters( 'modula_modern_shortcode_data', $gallery_data, $flat, $gallery_id );

		if ( $editor_preview ) {
			/*
			 * Bootstrap order may differ from modula-images (e.g. deterministic shuffle). REST
			 * replace/remove/patch use raw modula-images indices — expose canonical row index per item.
			 */
			if ( isset( $gallery_data['items'] ) && is_array( $gallery_data['items'] ) ) {
				$canonical_rows = get_post_meta( $gallery_id, 'modula-images', true );
				if ( is_array( $canonical_rows ) && count( $canonical_rows ) > 0 ) {
					$row_index_by_id = array();
					foreach ( $canonical_rows as $idx => $row ) {
						if ( ! is_array( $row ) || ! isset( $row['id'] ) ) {
							continue;
						}
						$row_index_by_id[ (string) $row['id'] ] = (int) $idx;
					}
					foreach ( $gallery_data['items'] as &$item ) {
						if ( ! is_array( $item ) ) {
							continue;
						}
						if ( ! empty( $item['itemKind'] ) && \Modula\V2\Images\Adapter::ITEM_KIND_IMAGE !== $item['itemKind'] ) {
							continue;
						}
						$id = isset( $item['id'] ) ? (string) $item['id'] : '';
						if ( $id !== '' && ctype_digit( $id ) && isset( $row_index_by_id[ $id ] ) ) {
							$item['modulaRowIndex'] = $row_index_by_id[ $id ];
						}
					}
					unset( $item );
				}
			}

			$item_count = isset( $gallery_data['items'] ) && is_array( $gallery_data['items'] )
				? count( $gallery_data['items'] )
				: 0;

			$gallery_data['metadata']['catalogPaged']    = false;
			$gallery_data['metadata']['displayContext']   = 'settings-editor-preview';
			/*
			 * Story: never rely on Fancyapps Carousel in the settings-editor preview bootstrap.
			 * Carousel init reparents DOM and breaks React-controlled admin toolbars; the app
			 * renders a static slide stack instead (see StoryLayout staticStoryLayout branch).
			 */
			if ( 'story' === $type ) {
				$gallery_data['metadata']['staticStoryLayout'] = true;
			}
			$sorting_meta = get_post_meta( $gallery_id, 'modulaSorting', true );
			$gallery_data['metadata']['gallerySorting']    = is_string( $sorting_meta ) && $sorting_meta !== ''
				? $sorting_meta
				: 'manual';
			$gallery_data['pagination']['enabled']       = false;
			$gallery_data['pagination']['type']          = 'client';
			$gallery_data['pagination']['mode']          = 'page';
			$gallery_data['pagination']['currentPage']   = 1;
			$gallery_data['pagination']['totalPages']     = 1;
			$gallery_data['pagination']['totalItems']     = $item_count;
			$gallery_data['filtering']['enabled']        = false;
			$gallery_data['filtering']['type']           = 'client';
			$gallery_data['filtering']['activeFilters']  = array();

			unset( $gallery_data['catalogApi'] );
		}

		return $gallery_data;
	}

	/**
	 * Build bootstrap item objects for a slice of raw rows (server catalog REST).
	 *
	 * @param int                                $gallery_id   Gallery post ID.
	 * @param array                              $flat         Flat settings.
	 * @param array<int, array<string, mixed>>   $rows_slice   Rows for this page.
	 * @param array<int, array<string, mixed>>   $full_context Full row list (for processor context).
	 * @return array<int, mixed>
	 */
	public function build_bootstrap_items_batch( $gallery_id, array $flat, array $rows_slice, array $full_context ) {
		return $this->build_converted_items_list( $gallery_id, $flat, $rows_slice, $full_context );
	}

	/**
	 * @param array<int, array<string, mixed>> $rows_to_convert Rows to turn into frontend items.
	 * @param array<int, array<string, mixed>> $full_images      Full gallery rows for filters/hooks context.
	 * @return array<int, mixed>
	 */
	private function build_converted_items_list( $gallery_id, array $flat, array $rows_to_convert, array $full_images ) {
		$items = array();
		foreach ( $rows_to_convert as $image ) {
			if ( is_array( $image ) && \Modula\V2\Images\Adapter::is_embedded_gallery_item( $image ) ) {
				$embedded = \Modula_Frontend_Adapter::convert_embedded_gallery_item_for_json( $image, $flat );
				if ( ! empty( $embedded ) && is_array( $embedded ) ) {
					$items[] = $embedded;
				}
				continue;
			}
			if ( ! $this->is_valid_image( $image ) ) {
				continue;
			}
			$image          = apply_filters( 'modula_shortcode_image_data', $image, $flat );
			$item_data      = $this->item_processor->process( $image, $flat, $gallery_id, $full_images );
			$item_data      = apply_filters( 'modula_shortcode_item_data', $item_data, $image, $flat, $full_images );
			$converted_item = \Modula_Frontend_Adapter::convert_item_from_item_data( $item_data, $image, $flat, $full_images );
			if ( $converted_item ) {
				$items[] = $converted_item;
			}
		}
		return $items;
	}

	/**
	 * Pagination block for JSON bootstrap (client vs server).
	 *
	 * @param array<string, mixed> $grouped         Grouped v2 settings.
	 * @param array<string, mixed> $flat              Flat settings.
	 * @param int                  $total_images      Count after load (before Pro slice skip).
	 * @param bool                 $server_catalog    Server-side pages active.
	 * @return array<string, mixed>
	 */
	private function build_pagination_config( array $grouped, array $flat, $total_images, $server_catalog ) {
		$pg = isset( $grouped['pagination'] ) && is_array( $grouped['pagination'] ) ? $grouped['pagination'] : array();

		$per_page = \Modula\V2\Modern_Gallery::resolve_per_page_from_flat( $flat );
		if ( $per_page <= 0 ) {
			$per_page = 12;
		}

		$enabled = \Modula\V2\Modern_Gallery::is_pagination_mode_enabled( $flat );

		$mode = 'page';
		if ( ! empty( $pg['enableInfiniteScroll'] ) && ( true === $pg['enableInfiniteScroll'] || 1 === $pg['enableInfiniteScroll'] || '1' === $pg['enableInfiniteScroll'] ) ) {
			$mode = 'infinite-scroll';
		}

		$type = ( $server_catalog && $enabled ) ? 'server' : 'client';

		$total_pages = ( $enabled && $per_page > 0 ) ? (int) ceil( $total_images / $per_page ) : 1;
		if ( $total_pages < 1 ) {
			$total_pages = 1;
		}

		return array(
			'enabled'     => $enabled,
			'mode'        => $mode,
			'type'        => $type,
			'perPage'     => $per_page,
			'currentPage' => 1,
			'totalItems'  => $total_images,
			'totalPages'  => $total_pages,
		);
	}

	/**
	 * Filtering config; server mode when catalog is paged on server and filters exist.
	 *
	 * @param array<string, mixed> $grouped          Grouped settings.
	 * @param bool                 $server_catalog   Whether bootstrap uses server pages.
	 * @return array<string, mixed>
	 */
	private function build_filtering_config( array $grouped, $server_catalog ) {
		$fg    = isset( $grouped['filters'] ) && is_array( $grouped['filters'] ) ? $grouped['filters'] : array();
		$names = isset( $fg['filters'] ) && is_array( $fg['filters'] ) ? $fg['filters'] : array();

		$available = array();
		foreach ( $names as $name ) {
			if ( ! is_string( $name ) ) {
				continue;
			}
			$name = trim( $name );
			if ( '' === $name ) {
				continue;
			}
			$available[] = array(
				'key'   => 'category',
				'label' => $name,
				'value' => $name,
			);
		}

		$enabled = count( $available ) > 0;
		$type    = ( $enabled && $server_catalog ) ? 'server' : 'client';

		return array(
			'enabled'            => $enabled,
			'type'               => $type,
			'activeFilters'      => array(),
			'availableFilters' => $available,
		);
	}

	private function render_output( $gallery_id, $settings, $gallery_data, $images ) {
		$classes = $this->get_container_classes( $settings['align'] );

		ob_start();

		do_action( 'modula_before_gallery', $settings['flat'] );
		?>
		<div id="modula-<?php echo esc_attr( $gallery_id ); ?>" class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>">
			<?php do_action( 'modula_shortcode_before_items', $settings['flat'] ); ?>
			<div class="modula-items">
				<?php $this->render_items( $images, $settings['flat'], $gallery_id ); ?>
			</div>
			<?php do_action( 'modula_shortcode_after_items', $settings['flat'], null, $images ); ?>
		</div>
		<script type="application/json" data-modula-gallery-id="modula-<?php echo esc_attr( $gallery_id ); ?>" data-modula-gallery>
			<?php echo wp_json_encode( $gallery_data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ); ?>
		</script>
		<?php
		do_action( 'modula_after_gallery', $settings['flat'] );

		return ob_get_clean();
	}

	private function render_items( $images, $settings, $gallery_id ) {
		foreach ( $images as $image ) {
			if ( is_array( $image ) && \Modula\V2\Images\Adapter::is_embedded_gallery_item( $image ) ) {
				echo $this->render_embedded_item_markup( $image, $settings ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				continue;
			}
			if ( ! $this->is_valid_image( $image ) ) {
				continue;
			}

			$image = apply_filters( 'modula_shortcode_image_data', $image, $settings );

			$item_data = $this->item_processor->process( $image, $settings, $gallery_id, $images );
			$item_data = apply_filters( 'modula_shortcode_item_data', $item_data, $image, $settings, $images );

			if ( ! is_array( $item_data ) || empty( $item_data ) ) {
				continue;
			}

			$data = (object) $item_data;

			echo $this->render_item_html( $data );
		}
	}

	private function is_valid_image( $image ) {
		if ( ! isset( $image['id'] ) ) {
			return false;
		}

		$image_object      = get_post( $image['id'] );
		$item_is_not_image = ( is_wp_error( $image_object ) || ! $image_object || get_post_type( $image_object ) !== 'attachment' );

		return ! apply_filters( 'modula_check_item_not_image', $item_is_not_image, $image );
	}

	/**
	 * @param array<string, mixed> $images Raw rows.
	 */
	private function list_contains_embedded_items( $images ): bool {
		if ( ! is_array( $images ) ) {
			return false;
		}
		foreach ( $images as $row ) {
			if ( is_array( $row ) && \Modula\V2\Images\Adapter::is_embedded_gallery_item( $row ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Front HTML for v2 embedded rows (matches React shell classes where possible).
	 *
	 * @param array<string, mixed> $row      Normalized embedded row.
	 * @param array<string, mixed> $settings Flat settings.
	 * @return string
	 */
	private function render_embedded_item_markup( array $row, array $settings ) {
		$json_item = \Modula_Frontend_Adapter::convert_embedded_gallery_item_for_json( $row, $settings );
		if ( empty( $json_item ) || ! is_array( $json_item ) ) {
			return '';
		}
		$kind            = \Modula\V2\Images\Adapter::get_item_kind( $row );
		$item_classes    = isset( $json_item['itemClasses'] ) && is_array( $json_item['itemClasses'] ) ? $json_item['itemClasses'] : array( 'modula-item', 'modula-item--embedded' );
		$item_attributes = isset( $json_item['itemAttributes'] ) && is_array( $json_item['itemAttributes'] ) ? $json_item['itemAttributes'] : array();
		$w               = isset( $json_item['width'] ) ? absint( $json_item['width'] ) : 2;
		$h               = isset( $json_item['height'] ) ? absint( $json_item['height'] ) : 2;
		ob_start();
		?>
		<div class="<?php echo esc_attr( implode( ' ', $item_classes ) ); ?>"<?php echo \Modula_Helper::generate_attributes( $item_attributes ); ?>>
			<div class="modula-item-overlay"></div>
			<div class="modula-item-content modula-item-content--embedded">
				<div class="modula-embedded-tile" style="<?php echo esc_attr( $this->embedded_tile_inline_style( $json_item, $kind ) ); ?>">
					<?php if ( \Modula\V2\Images\Adapter::ITEM_KIND_CONTENT_BLOCK === $kind ) : ?>
						<?php
						$title = isset( $json_item['title'] ) ? (string) $json_item['title'] : '';
						if ( '' !== $title ) :
							?>
							<div class="modula-embedded-block__title"><?php echo wp_kses_post( $title ); ?></div>
						<?php endif; ?>
						<?php
						$desc = isset( $json_item['description'] ) ? (string) $json_item['description'] : '';
						if ( '' !== $desc ) :
							?>
							<div class="modula-embedded-block__description"><?php echo wp_kses_post( wpautop( $desc ) ); ?></div>
						<?php endif; ?>
						<div class="modula-embedded-block__body"><?php echo wp_kses_post( isset( $json_item['blockBodyHtml'] ) ? (string) $json_item['blockBodyHtml'] : '' ); ?></div>
					<?php elseif ( \Modula\V2\Images\Adapter::ITEM_KIND_SHORTCODE === $kind ) : ?>
						<div class="modula-embedded-shortcode"><?php echo isset( $json_item['shortcodeHtml'] ) ? wp_kses_post( (string) $json_item['shortcodeHtml'] ) : ''; ?></div>
					<?php endif; ?>
				</div>
			</div>
		</div>
		<?php
		return (string) ob_get_clean();
	}

	/**
	 * @param array<string, mixed> $json_item Converted embedded item.
	 */
	private function embedded_tile_inline_style( array $json_item, string $kind ): string {
		$pad_preset = isset( $json_item['blockPaddingPreset'] ) ? (string) $json_item['blockPaddingPreset'] : 'default';
		$pad        = \Modula_Frontend_Adapter::content_block_padding_css( $pad_preset );
		$parts      = array( 'box-sizing:border-box', 'width:100%', 'height:100%', 'padding:' . $pad, 'overflow:auto' );
		if ( \Modula\V2\Images\Adapter::ITEM_KIND_CONTENT_BLOCK === $kind ) {
			$bg = isset( $json_item['blockBackgroundColor'] ) ? (string) $json_item['blockBackgroundColor'] : '#ffd43b';
			if ( preg_match( '/^#[0-9a-fA-F]{3,8}$/', $bg ) ) {
				$parts[] = 'background-color:' . $bg;
			} else {
				$parts[] = 'background-color:#ffd43b';
			}
			if ( ! empty( $json_item['blockTextColor'] ) && preg_match( '/^#[0-9a-fA-F]{3,8}$/', (string) $json_item['blockTextColor'] ) ) {
				$parts[] = 'color:' . (string) $json_item['blockTextColor'];
			} else {
				$parts[] = 'color:' . \Modula_Frontend_Adapter::contrasting_hex_for_background( $bg );
			}
			$font_preset = isset( $json_item['blockFontPreset'] ) ? (string) $json_item['blockFontPreset'] : 'default';
			$parts[]     = 'font-family:' . \Modula_Frontend_Adapter::content_block_font_family_css( $font_preset );
		}
		return implode( ';', $parts );
	}

	private function deterministic_shuffle( $images, $gallery_id ) {
		if ( empty( $images ) || count( $images ) <= 1 ) {
			return $images;
		}

		mt_srand( (int) $gallery_id );

		$keys        = array_keys( $images );
		$random_keys = array();
		foreach ( $keys as $key ) {
			$random_keys[ $key ] = mt_rand();
		}

		array_multisort( $random_keys, $images );

		mt_srand();

		return $images;
	}

	private function get_container_classes( $align ) {
		$classes = array( 'modula', 'modula-gallery', 'modula-gallery-modern' );

		if ( ! empty( $align ) ) {
			$classes[] = 'align' . esc_attr( $align );
		}

		return apply_filters( 'modula_modern_shortcode_container_classes', $classes, array( 'align' => $align ) );
	}

	private function render_item_html( $data ) {
		if ( ! is_object( $data ) ) {
			$data = (object) (array) $data;
		}
		// Third-party filters may return partial item_data (e.g. after failed image URL init + video tweaks).
		if ( ! isset( $data->item_classes ) || ! is_array( $data->item_classes ) ) {
			$data->item_classes = array( 'modula-item' );
		}
		if ( ! isset( $data->item_attributes ) || ! is_array( $data->item_attributes ) ) {
			$data->item_attributes = array();
		}
		if ( ! isset( $data->link_classes ) || ! is_array( $data->link_classes ) ) {
			if ( isset( $data->link_attributes ) && is_array( $data->link_attributes ) && isset( $data->link_attributes['class'] ) ) {
				$lc = $data->link_attributes['class'];
				$data->link_classes = is_array( $lc ) ? $lc : array( $lc );
			} else {
				$data->link_classes = array( 'tile-inner', 'modula-item-link' );
			}
		}
		if ( ! isset( $data->link_attributes ) || ! is_array( $data->link_attributes ) ) {
			$data->link_attributes = array();
		}

		ob_start();
		$data->socialDesktopCollapsed = $this->social_desktop_collapsed;
		$data->hide_socials = true;
		?>
		<div class="<?php echo esc_attr( implode( ' ', $data->item_classes ) ); ?>"<?php echo \Modula_Helper::generate_attributes( $data->item_attributes ); ?>>
			<div class="modula-item-overlay"></div>
			<div class="modula-item-content">
				<?php if ( 'no-link' !== $data->lightbox ) : ?>
					<a<?php echo \Modula_Helper::generate_attributes( $data->link_attributes ); ?> class="<?php echo esc_attr( implode( ' ', $data->link_classes ) ); ?>"></a>
				<?php endif; ?>
				<?php echo $this->render_item_image( $data ); ?>
				<div class="figc<?php echo '' === $data->title ? ' no-title' : ''; ?><?php echo '' === $data->description ? ' no-description' : ''; ?>">
					<div class="figc-inner">
						<?php if ( ! $data->hide_title ) : ?>
							<div class="modula-title"><?php echo wp_kses_post( $data->title ); ?></div>
						<?php endif; ?>
						<?php if ( ! $data->hide_description && '' !== $data->description ) : ?>
							<p class="description"><?php echo wp_kses_post( $data->description ); ?></p>
						<?php endif; ?>
						<?php if ( ! $data->hide_socials && ! $data->socialDesktopCollapsed ) : ?>
							<div class="modula-social">
								<?php if ( $data->enableTwitter ) : ?>
									<a class="modula-icon-twitter" aria-label="<?php echo esc_html__( 'Share on X', 'modula-best-grid-gallery' ); ?>" <?php echo ( ! empty( $data->social_attributes ) ) ? \Modula_Helper::generate_attributes( $data->social_attributes ) : ''; ?> href="#"><?php echo \Modula_Helper::get_icon( 'twitter' ); ?></a>
								<?php endif; ?>
								<?php if ( $data->enableFacebook ) : ?>
									<a class="modula-icon-facebook" aria-label="<?php echo esc_html__( 'Share on Facebook', 'modula-best-grid-gallery' ); ?>" <?php echo ( ! empty( $data->social_attributes ) ) ? \Modula_Helper::generate_attributes( $data->social_attributes ) : ''; ?> href="#"><?php echo \Modula_Helper::get_icon( 'facebook' ); ?></a>
								<?php endif; ?>
								<?php if ( $data->enableWhatsapp ) : ?>
									<a class="modula-icon-whatsapp" aria-label="<?php echo esc_html__( 'Share on Whatsapp', 'modula-best-grid-gallery' ); ?>" <?php echo ( ! empty( $data->social_attributes ) ) ? \Modula_Helper::generate_attributes( $data->social_attributes ) : ''; ?> href="#"><?php echo \Modula_Helper::get_icon( 'whatsapp' ); ?></a>
								<?php endif; ?>
								<?php if ( $data->enablePinterest ) : ?>
									<a class="modula-icon-pinterest" aria-label="<?php echo esc_html__( 'Share on Pinterest', 'modula-best-grid-gallery' ); ?>" <?php echo ( ! empty( $data->social_attributes ) ) ? \Modula_Helper::generate_attributes( $data->social_attributes ) : ''; ?> href="#"><?php echo \Modula_Helper::get_icon( 'pinterest' ); ?></a>
								<?php endif; ?>
								<?php if ( $data->enableLinkedin ) : ?>
									<a class="modula-icon-linkedin" aria-label="<?php echo esc_html__( 'Share on LinkedIn', 'modula-best-grid-gallery' ); ?>" <?php echo ( ! empty( $data->social_attributes ) ) ? \Modula_Helper::generate_attributes( $data->social_attributes ) : ''; ?> href="#"><?php echo \Modula_Helper::get_icon( 'linkedin' ); ?></a>
								<?php endif; ?>
								<?php if ( $data->enableEmail ) : ?>
									<a class="modula-icon-email" aria-label="<?php echo esc_html__( 'Share by Email', 'modula-best-grid-gallery' ); ?>" <?php echo ( ! empty( $data->social_attributes ) ) ? \Modula_Helper::generate_attributes( $data->social_attributes ) : ''; ?> href="#"><?php echo \Modula_Helper::get_icon( 'email' ); ?></a>
								<?php endif; ?>
								<?php do_action( 'modula_extra_socials', $data ); ?>
							</div>
						<?php endif; ?>
					</div>
				</div>
			</div>
		</div>
		<?php
		return ob_get_clean();
	}

	private function render_item_image( $data ) {
		$img_attrs = $this->build_image_attributes( $data );

		if ( $this->is_srcset_disabled() ) {
			return $this->build_image_tag( $img_attrs, $data );
		}

		$attachment_id = $this->get_attachment_id( $data );
		$image_meta    = $this->get_image_metadata( $attachment_id, $data, $img_attrs );

		$image_src = $this->get_image_source( $img_attrs, $data );
		if ( ! $image_src || empty( $image_meta['sizes'] ) ) {
			return $this->build_image_tag( $img_attrs, $data );
		}

		if ( $this->is_image_edited( $image_meta, $image_src ) ) {
			return $this->build_image_tag( $img_attrs, $data );
		}

		$size_array = $this->get_image_dimensions( $img_attrs, $image_src, $image_meta, $attachment_id );
		if ( ! $size_array ) {
			return $this->build_image_tag( $img_attrs, $data );
		}

		$img_attrs = $this->add_responsive_attributes( $img_attrs, $size_array, $image_src, $image_meta, $attachment_id, $data );

		return $this->build_image_tag( $img_attrs, $data );
	}

	private function build_image_attributes( $data ) {
		$img_attrs = $data->img_attributes;

		if ( ! empty( $data->img_classes ) ) {
			$img_attrs['class'] = implode( ' ', $data->img_classes );
		}

		return $img_attrs;
	}

	private function is_srcset_disabled() {
		$troubleshoot_opt = get_option( 'modula_troubleshooting_option', array() );
		$disable_srcset   = isset( $troubleshoot_opt['disable_srcset'] ) ? boolval( $troubleshoot_opt['disable_srcset'] ) : false;

		return true === apply_filters( 'modula_troubleshooting_disable_srcset', $disable_srcset );
	}

	private function get_attachment_id( $data ) {
		return isset( $data->link_attributes['data-image-id'] ) ? (int) $data->link_attributes['data-image-id'] : 0;
	}

	private function get_image_metadata( $attachment_id, $data, $img_attrs ) {
		$image_meta = array();

		if ( $attachment_id ) {
			$image_meta = wp_get_attachment_metadata( $attachment_id );
		}

		if ( $this->should_add_custom_size( $data, $image_meta, $img_attrs ) ) {
			$mime_type                     = $this->get_mime_type( $image_meta, $data );
			$image_meta['sizes']['custom'] = array(
				'file'      => $data->image_info['name'] . '-' . $data->image_info['suffix'] . '.' . $data->image_info['ext'],
				'width'     => $img_attrs['width'],
				'height'    => $img_attrs['height'],
				'mime-type' => $mime_type,
			);
		}

		return $image_meta;
	}

	private function should_add_custom_size( $data, $image_meta, $img_attrs ) {
		return ! empty( $data->image_info ) &&
			! empty( $image_meta ) &&
			isset( $image_meta['width'], $image_meta['height'], $img_attrs['width'], $img_attrs['height'] ) &&
			$image_meta['width'] !== $img_attrs['width'] &&
			$image_meta['height'] !== $img_attrs['height'];
	}

	private function get_mime_type( $image_meta, $data ) {
		if ( isset( $image_meta['sizes']['thumbnail']['mime-type'] ) ) {
			return $image_meta['sizes']['thumbnail']['mime-type'];
		}

		if ( function_exists( 'mime_content_type' ) && isset( $data->image_info['file_path'] ) ) {
			return mime_content_type( $data->image_info['file_path'] );
		}

		return '';
	}

	private function get_image_source( $img_attrs, $data ) {
		$image_src = $img_attrs['src'] ?? $img_attrs['data-src'] ?? '';

		if ( ! $image_src && isset( $data->image_full ) ) {
			$image_src = $data->image_full;
		}

		list( $image_src ) = explode( '?', $image_src );

		return $image_src;
	}

	private function is_image_edited( $image_meta, $image_src ) {
		if ( ! isset( $image_meta['file'] ) ) {
			return false;
		}

		if ( ! preg_match( '/-e[0-9]{13}/', $image_meta['file'], $img_edit_hash ) ) {
			return false;
		}

		return strpos( wp_basename( $image_src ), $img_edit_hash[0] ) === false;
	}

	private function get_image_dimensions( $img_attrs, $image_src, $image_meta, $attachment_id ) {
		$width  = isset( $img_attrs['width'] ) ? (int) $img_attrs['width'] : 0;
		$height = isset( $img_attrs['height'] ) ? (int) $img_attrs['height'] : 0;

		if ( $width && $height ) {
			return array( $width, $height );
		}

		return wp_image_src_get_dimensions( $image_src, $image_meta, $attachment_id );
	}

	private function add_responsive_attributes( $img_attrs, $size_array, $image_src, $image_meta, $attachment_id, $data ) {
		$srcset = apply_filters( 'modula_template_image_srcset', array(), $data, $image_meta );

		if ( empty( $srcset ) ) {
			$full_image = $data->image_full ?? $image_src;
			$srcset     = wp_calculate_image_srcset( $size_array, $full_image, $image_meta, $attachment_id );
		}

		if ( $srcset ) {
			$img_attrs['srcset'] = $srcset;

			$sizes = wp_calculate_image_sizes( $size_array, $image_src, $image_meta, $attachment_id );
			if ( $sizes && is_string( $sizes ) ) {
				$img_attrs['sizes'] = $sizes;
			}
		}

		return $img_attrs;
	}

	private function build_image_tag( $img_attrs, $data ) {
		if ( ! empty( $data->lazyLoad ) ) {
			$img_attrs['loading'] = 'lazy';
		}

		return '<img ' . \Modula_Helper::generate_attributes( $img_attrs ) . ' />';
	}
}
