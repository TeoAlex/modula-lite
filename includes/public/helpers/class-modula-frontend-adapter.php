<?php
/**
 * Modula Gallery - Frontend Data Adapter
 * Converts existing Modula settings/items to new JSON format for modern frontend
 * Maintains backward compatibility - only outputs when enabled via filter
 *
 * @package Modula
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Modula Frontend Data Adapter
 * Translates existing Modula data format to new frontend JSON format
 */
class Modula_Frontend_Adapter {

	/**
	 * Check if adapter should output data
	 * Can be controlled via filter for backward compatibility
	 *
	 * @return bool Whether to output adapter data
	 */
	public static function should_output() {
		/**
		 * Filter: modula_frontend_adapter_enabled
		 *
		 * @param bool $enabled Whether adapter should output data
		 * @return bool
		 */
		return apply_filters( 'modula_frontend_adapter_enabled', true );
	}

	/**
	 * Convert settings to new config format
	 *
	 * @param array  $settings - Existing Modula settings
	 * @param string $type     - Gallery type
	 * @param bool   $inView   - InView setting
	 * @return array New config format
	 */
	public static function convert_config( $settings, $type, $inView = false ) {
		// Use existing get_jsconfig method as base
		$js_config = Modula_Shortcode::get_jsconfig( $settings, $type, $inView );

		// Number of columns: for grid type use modula-settings[grid_type] (1-12 or 'automatic').
		$grid_type = isset( $settings['grid_type'] ) ? $settings['grid_type'] : ( isset( $js_config['grid_type'] ) ? $js_config['grid_type'] : 'automatic' );
		$columns   = 12;
		if ( 'grid' === $type && '' !== $grid_type && 'automatic' !== $grid_type && is_numeric( $grid_type ) ) {
			$columns = min( 12, max( 1, absint( $grid_type ) ) );
		} elseif ( isset( $js_config['columns'] ) ) {
			$columns = absint( $js_config['columns'] );
		}

		// Map to new config format
		$config = array(
			// Basic settings
			'type'                   => $type,
			'columns'                => $columns,
			'gutter'                 => isset( $js_config['gutter'] ) ? absint( $js_config['gutter'] ) : 10,
			'desktopGutter'          => isset( $js_config['desktopGutter'] ) ? absint( $js_config['desktopGutter'] ) : absint( $js_config['gutter'] ),
			'tabletGutter'           => isset( $js_config['tabletGutter'] ) ? absint( $js_config['tabletGutter'] ) : absint( $js_config['gutter'] ),
			'mobileGutter'           => isset( $js_config['mobileGutter'] ) ? absint( $js_config['mobileGutter'] ) : absint( $js_config['gutter'] ),
			'enableResponsive'       => isset( $js_config['enableResponsive'] ) ? absint( $js_config['enableResponsive'] ) : 0,
			'tabletColumns'          => isset( $js_config['tabletColumns'] ) ? absint( $js_config['tabletColumns'] ) : 2,
			'mobileColumns'          => isset( $js_config['mobileColumns'] ) ? absint( $js_config['mobileColumns'] ) : 1,

			// Height settings
			'height'                 => isset( $js_config['height'] ) ? absint( $js_config['height'] ) : 800,
			'desktopHeight'          => isset( $js_config['desktopHeight'] ) ? absint( $js_config['desktopHeight'] ) : ( isset( $js_config['height'] ) ? absint( $js_config['height'] ) : 800 ),
			'tabletHeight'           => isset( $js_config['tabletHeight'] ) ? absint( $js_config['tabletHeight'] ) : ( isset( $js_config['height'] ) ? absint( $js_config['height'] ) : 800 ),
			'mobileHeight'           => isset( $js_config['mobileHeight'] ) ? absint( $js_config['mobileHeight'] ) : ( isset( $js_config['height'] ) ? absint( $js_config['height'] ) : 800 ),

			// Lightbox
			'lightbox'               => isset( $js_config['lightbox'] ) ? $js_config['lightbox'] : 'fancybox',
			'lightboxOpts'           => isset( $js_config['lightboxOpts'] ) ? $js_config['lightboxOpts'] : array(),

			// Social sharing
			'enableSocial'           => isset( $settings['enableSocial'] ) ? boolval( $settings['enableSocial'] ) : false,
			'enableTwitter'          => isset( $js_config['enableTwitter'] ) ? boolval( $js_config['enableTwitter'] ) : false,
			'enableFacebook'         => isset( $js_config['enableFacebook'] ) ? boolval( $js_config['enableFacebook'] ) : false,
			'enableWhatsapp'         => isset( $js_config['enableWhatsapp'] ) ? boolval( $js_config['enableWhatsapp'] ) : false,
			'enablePinterest'        => isset( $js_config['enablePinterest'] ) ? boolval( $js_config['enablePinterest'] ) : false,
			'enableLinkedin'         => isset( $js_config['enableLinkedin'] ) ? boolval( $js_config['enableLinkedin'] ) : false,
			'enableEmail'            => isset( $js_config['enableEmail'] ) ? boolval( $js_config['enableEmail'] ) : false,
			'socialDesktopCollapsed' => isset( $settings['socialDesktopCollapsed'] ) ? boolval( $settings['socialDesktopCollapsed'] ) : false,

			// Display options
			'hideTitle'              => isset( $settings['hide_title'] ) ? boolval( $settings['hide_title'] ) : false,
			'hideDescription'        => isset( $settings['hide_description'] ) ? boolval( $settings['hide_description'] ) : false,
			'lazyLoad'               => 1,

			// Other settings
			'randomFactor'           => isset( $js_config['randomFactor'] ) ? floatval( $js_config['randomFactor'] ) : 0,
			'inView'                 => isset( $js_config['inView'] ) ? boolval( $js_config['inView'] ) : false,
			'email_subject'          => isset( $js_config['email_subject'] ) ? $js_config['email_subject'] : '',
			'email_message'          => isset( $js_config['email_message'] ) ? $js_config['email_message'] : '',

			// Grid-specific settings (Number of columns: from modula-settings[grid_type])
			'grid_type'              => $grid_type,
			'rowHeight'              => isset( $js_config['rowHeight'] ) ? absint( $js_config['rowHeight'] ) : null,
			'lastRow'                => isset( $js_config['lastRow'] ) ? $js_config['lastRow'] : 'justify',
		);

		/**
		 * Filter: modula_frontend_adapter_config
		 * Allow filtering of converted config
		 *
		 * @param array  $config   - Converted config
		 * @param array  $settings - Original settings
		 * @param string $type     - Gallery type
		 * @return array
		 */
		return apply_filters( 'modula_frontend_adapter_config', $config, $settings, $type );
	}

	/**
	 * Convert image/item data to new format
	 * Processes through same filters as template for compatibility
	 *
	 * @param array $image   - Original image data
	 * @param array $settings - Gallery settings
	 * @param array $all_images - All images (for filter compatibility)
	 * @return array Converted item data
	 */
	public static function convert_item( $image, $settings, $all_images = array() ) {
		// Get image object
		$image_object = get_post( $image['id'] );
		if ( is_wp_error( $image_object ) || get_post_type( $image_object ) !== 'attachment' ) {
			return null;
		}

		// Get full image URL and dimensions (same logic as template)
		$mime_type  = get_post_mime_type( $image['id'] );
		$img_width  = null;
		$img_height = null;
		if ( 'image/heic' === $mime_type || 'image/heif' === $mime_type ) {
			$full_img_data = wp_get_attachment_image_src( $image['id'], 'full' );
			if ( ! $full_img_data || ! isset( $full_img_data[0] ) ) {
				return null;
			}
			$full_img_src = $full_img_data[0];
			if ( isset( $full_img_data[1], $full_img_data[2] ) ) {
				$img_width  = (int) $full_img_data[1];
				$img_height = (int) $full_img_data[2];
			}
		} else {
			$full_img_src = wp_get_original_image_url( $image['id'] );
		}
		if ( ( null === $img_width || null === $img_height ) && $image['id'] ) {
			$meta = wp_get_attachment_metadata( $image['id'] );
			if ( ! empty( $meta['width'] ) && ! empty( $meta['height'] ) ) {
				$img_width  = (int) $meta['width'];
				$img_height = (int) $meta['height'];
			}
		}

		// Build item_data (same structure as template)
		$should_hide_title = ( boolval( $settings['hide_title'] ) || ( isset( $image['hide_title'] ) && boolval( $image['hide_title'] ) ) );

		$item_data = array(
			'title'                  => Modula_Helper::get_title( $image, 'title' ),
			'description'            => Modula_Helper::get_description( $image, 'caption' ),
			'lightbox'               => $settings['lightbox'],
			'hide_title'             => $should_hide_title,
			'hide_description'       => boolval( $settings['hide_description'] ),
			'hide_socials'           => ! boolval( $settings['enableSocial'] ) || boolval( $settings['socialDesktopCollapsed'] ),
			'enableTwitter'          => boolval( $settings['enableTwitter'] ),
			'enableWhatsapp'         => boolval( $settings['enableWhatsapp'] ),
			'enableFacebook'         => boolval( $settings['enableFacebook'] ),
			'enablePinterest'        => boolval( $settings['enablePinterest'] ),
			'enableLinkedin'         => boolval( $settings['enableLinkedin'] ),
			'enableEmail'            => boolval( $settings['enableEmail'] ),
			'socialDesktopCollapsed' => boolval( $settings['socialDesktopCollapsed'] ),
			'lazyLoad'               => 1,
			'item_classes'           => array( 'modula-item' ),
			'item_attributes'        => array(),
			'link_classes'           => array( 'tile-inner', 'modula-item-link' ),
			'link_attributes'        => array(
				'data-image-id' => $image['id'],
				'role'          => 'button',
			),
			'img_classes'            => array( 'pic', 'wp-image-' . $image['id'] ),
			'img_attributes'         => array_merge(
				array(
					'data-valign' => isset( $image['valign'] ) ? esc_attr( $image['valign'] ) : 'center',
					'data-halign' => isset( $image['halign'] ) ? esc_attr( $image['halign'] ) : 'center',
					'alt'         => isset( $image['alt'] ) ? $image['alt'] : '',
					'data-full'   => $full_img_src,
					'title'       => isset( $image['title'] ) ? $image['title'] : '',
				),
				self::focal_attrs_from_image_row( $image ),
				( null !== $img_width && null !== $img_height )
					? array(
						'width'  => $img_width,
						'height' => $img_height,
					)
					: array()
			),
		);

		// Handle togglelightbox
		if ( isset( $image['togglelightbox'] ) && 1 === $image['togglelightbox'] ) {
			$item_data['link_classes'][] = 'modula-simple-link';
			$item_data['link_classes'][] = 'modula-no-follow';
		}

		// Apply image data filter
		$image = apply_filters( 'modula_shortcode_image_data', $image, $settings );

		// Custom grid attributes
		if ( 'custom-grid' === $settings['type'] ) {
			$item_data['item_attributes']['data-width']  = isset( $image['width'] ) ? absint( $image['width'] ) : 2;
			$item_data['item_attributes']['data-height'] = isset( $image['height'] ) ? absint( $image['height'] ) : 2;
		}

		// Apply item data filters (same as template)
		$item_data = apply_filters( 'modula_shortcode_item_data', $item_data, $image, $settings, $all_images );

		// Convert to new format
		$converted_item = array(
			'id'              => absint( $image['id'] ),
			'title'           => isset( $item_data['title'] ) ? $item_data['title'] : '',
			'description'     => isset( $item_data['description'] ) ? $item_data['description'] : '',
			'alt'             => isset( $item_data['img_attributes']['alt'] ) ? $item_data['img_attributes']['alt'] : '',
			'src'             => isset( $item_data['img_attributes']['src'] ) ? $item_data['img_attributes']['src'] : '',
			'thumbnail'       => isset( $item_data['image_url'] ) ? $item_data['image_url'] : ( isset( $item_data['img_attributes']['src'] ) ? $item_data['img_attributes']['src'] : '' ),
			'url'             => isset( $item_data['image_full'] ) ? $item_data['image_full'] : $full_img_src,
			'srcset'          => isset( $item_data['img_attributes']['srcset'] ) ? $item_data['img_attributes']['srcset'] : '',
			'sizes'           => isset( $item_data['img_attributes']['sizes'] ) ? $item_data['img_attributes']['sizes'] : '',
			'valign'          => isset( $item_data['img_attributes']['data-valign'] ) ? $item_data['img_attributes']['data-valign'] : 'center',
			'halign'          => isset( $item_data['img_attributes']['data-halign'] ) ? $item_data['img_attributes']['data-halign'] : 'center',
			'hideTitle'       => isset( $item_data['hide_title'] ) ? boolval( $item_data['hide_title'] ) : false,
			'hideDescription' => isset( $item_data['hide_description'] ) ? boolval( $item_data['hide_description'] ) : false,
			'hideSocials'     => isset( $item_data['hide_socials'] ) ? boolval( $item_data['hide_socials'] ) : false,
			'lazyLoad'        => 1,
			'itemClasses'     => isset( $item_data['item_classes'] ) ? $item_data['item_classes'] : array( 'modula-item' ),
			'itemAttributes'  => isset( $item_data['item_attributes'] ) ? $item_data['item_attributes'] : array(),
			'linkClasses'     => isset( $item_data['link_classes'] ) ? $item_data['link_classes'] : array(),
			'linkAttributes'  => isset( $item_data['link_attributes'] ) ? $item_data['link_attributes'] : array(),
			'imgClasses'      => isset( $item_data['img_classes'] ) ? $item_data['img_classes'] : array(),
			'imgAttributes'   => isset( $item_data['img_attributes'] ) ? $item_data['img_attributes'] : array(),
		);

		// Add custom grid dimensions
		if ( 'custom-grid' === $settings['type'] ) {
			$converted_item['width']  = isset( $image['width'] ) ? absint( $image['width'] ) : 2;
			$converted_item['height'] = isset( $image['height'] ) ? absint( $image['height'] ) : 2;
		}

		$converted_item['togglelightbox'] = isset( $image['togglelightbox'] ) ? absint( $image['togglelightbox'] ) : 0;
		$converted_item['hide_title']      = isset( $image['hide_title'] ) ? absint( $image['hide_title'] ) : 0;
		$converted_item['link']             = isset( $image['link'] ) ? (string) $image['link'] : '';
		$converted_item['target']          = isset( $image['target'] ) ? absint( $image['target'] ) : 0;

		$converted_item = self::with_focal_fields( $converted_item, $image );

		$converted_item = self::with_react_video_fields( $converted_item, $image, $item_data );

		/**
		 * Filter: modula_frontend_adapter_item
		 * Allow filtering of converted item
		 *
		 * @param array $converted_item - Converted item data
		 * @param array $image          - Original image data
		 * @param array $item_data      - Processed item_data from filters
		 * @param array $settings       - Gallery settings
		 * @return array
		 */
		return apply_filters( 'modula_frontend_adapter_item', $converted_item, $image, $item_data, $settings );
	}

	/**
	 * Convert already-processed item_data (e.g. from item processor) to frontend format.
	 * Used when building gallery JSON so items include srcset/sizes from the processor.
	 *
	 * @param array $item_data  Processed item data (e.g. from Modula_Item_Data_Processor::process).
	 * @param array $image     Original image data.
	 * @param array $settings  Gallery settings.
	 * @param array $all_images All gallery images (for filter compatibility).
	 * @return array|null Converted item or null if invalid.
	 */
	public static function convert_item_from_item_data( $item_data, $image, $settings, $all_images = array() ) {
		if ( empty( $item_data ) || empty( $image['id'] ) ) {
			return null;
		}
		$data_full    = '';
		if ( ! empty( $item_data['img_attributes']['data-full'] ) && is_string( $item_data['img_attributes']['data-full'] ) ) {
			$data_full = $item_data['img_attributes']['data-full'];
		}
		$full_img_src   = isset( $item_data['image_full'] ) ? $item_data['image_full'] : wp_get_original_image_url( $image['id'] );
		if ( ! $full_img_src && $data_full ) {
			$full_img_src = $data_full;
		}
		if ( ! $full_img_src && ! empty( $image['video_thumbnail'] ) && is_string( $image['video_thumbnail'] ) ) {
			$full_img_src = trim( $image['video_thumbnail'] );
		}
		if ( ! $full_img_src ) {
			$afull = wp_get_attachment_image_src( absint( $image['id'] ), 'full' );
			if ( $afull && ! empty( $afull[0] ) ) {
				$full_img_src = $afull[0];
			} else {
				$att = wp_get_attachment_url( absint( $image['id'] ) );
				if ( $att ) {
					$full_img_src = $att;
				}
			}
		}
		$src_from_item = isset( $item_data['img_attributes']['src'] ) ? $item_data['img_attributes']['src'] : '';
		if ( ! $src_from_item && $data_full ) {
			$src_from_item = $data_full;
		}
		$thumb_fallback = isset( $item_data['image_url'] ) ? $item_data['image_url'] : $src_from_item;
		if ( ! $thumb_fallback && $data_full ) {
			$thumb_fallback = $data_full;
		}
		$converted_item = array(
			'id'              => absint( $image['id'] ),
			'title'           => isset( $item_data['title'] ) ? $item_data['title'] : '',
			'description'     => isset( $item_data['description'] ) ? $item_data['description'] : '',
			'alt'             => isset( $item_data['img_attributes']['alt'] ) ? $item_data['img_attributes']['alt'] : '',
			'src'             => $src_from_item,
			'thumbnail'       => $thumb_fallback,
			'url'             => isset( $item_data['image_full'] ) ? $item_data['image_full'] : $full_img_src,
			'srcset'          => isset( $item_data['img_attributes']['srcset'] ) ? $item_data['img_attributes']['srcset'] : '',
			'sizes'           => isset( $item_data['img_attributes']['sizes'] ) ? $item_data['img_attributes']['sizes'] : '',
			'valign'          => isset( $item_data['img_attributes']['data-valign'] ) ? $item_data['img_attributes']['data-valign'] : 'center',
			'halign'          => isset( $item_data['img_attributes']['data-halign'] ) ? $item_data['img_attributes']['data-halign'] : 'center',
			'hideTitle'       => isset( $item_data['hide_title'] ) ? (bool) $item_data['hide_title'] : false,
			'hideDescription' => isset( $item_data['hide_description'] ) ? (bool) $item_data['hide_description'] : false,
			'hideSocials'     => isset( $item_data['hide_socials'] ) ? (bool) $item_data['hide_socials'] : false,
			'lazyLoad'        => 1,
			'itemClasses'     => isset( $item_data['item_classes'] ) ? $item_data['item_classes'] : array( 'modula-item' ),
			'itemAttributes'  => isset( $item_data['item_attributes'] ) ? $item_data['item_attributes'] : array(),
			'linkClasses'     => isset( $item_data['link_classes'] ) ? $item_data['link_classes'] : array(),
			'linkAttributes'  => isset( $item_data['link_attributes'] ) ? $item_data['link_attributes'] : array(),
			'imgClasses'      => isset( $item_data['img_classes'] ) ? $item_data['img_classes'] : array(),
			'imgAttributes'   => isset( $item_data['img_attributes'] ) ? $item_data['img_attributes'] : array(),
		);
		if ( 'custom-grid' === ( $settings['type'] ?? '' ) ) {
			$converted_item['width']  = isset( $image['width'] ) ? absint( $image['width'] ) : 2;
			$converted_item['height'] = isset( $image['height'] ) ? absint( $image['height'] ) : 2;
		}

		// Per-image modula-images fields for admin metadata modal & PATCH parity (hideTitle alone is display-oriented).
		$converted_item['togglelightbox'] = isset( $image['togglelightbox'] ) ? absint( $image['togglelightbox'] ) : 0;
		$converted_item['hide_title']      = isset( $image['hide_title'] ) ? absint( $image['hide_title'] ) : 0;
		$converted_item['link']             = isset( $image['link'] ) ? (string) $image['link'] : '';
		$converted_item['target']           = isset( $image['target'] ) ? absint( $image['target'] ) : 0;

		$converted_item = self::with_focal_fields( $converted_item, $image );

		$converted_item = self::with_react_video_fields( $converted_item, $image, $item_data );

		return apply_filters( 'modula_frontend_adapter_item', $converted_item, $image, $item_data, $settings );
	}

	/**
	 * Readable foreground hex (#111111 or #ffffff) for a solid background color.
	 *
	 * @param string $hex `sanitize_hex_color`-compatible value.
	 * @return string
	 */
	public static function contrasting_hex_for_background( $hex ) {
		$hex = sanitize_hex_color( (string) $hex );
		if ( ! $hex ) {
			return '#ffffff';
		}
		$hex = strtoupper( ltrim( $hex, '#' ) );
		if ( 3 === strlen( $hex ) ) {
			$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
		}
		if ( 6 !== strlen( $hex ) || ! ctype_xdigit( $hex ) ) {
			return '#ffffff';
		}
		$r = hexdec( substr( $hex, 0, 2 ) );
		$g = hexdec( substr( $hex, 2, 2 ) );
		$b = hexdec( substr( $hex, 4, 2 ) );
		$to_lin = static function ( $c ) {
			$c = (float) $c / 255.0;
			return ( $c <= 0.03928 ) ? ( $c / 12.92 ) : pow( ( $c + 0.055 ) / 1.055, 2.4 );
		};
		$l = 0.2126 * $to_lin( $r ) + 0.7152 * $to_lin( $g ) + 0.0722 * $to_lin( $b );
		return ( $l > 0.45 ) ? '#111111' : '#ffffff';
	}

	/**
	 * CSS padding for a v2 content_block inset preset (aligned with gallery-shared `contentBlockLayout.js`).
	 *
	 * @param string $preset `tight|default|medium|generous`.
	 * @return string
	 */
	public static function content_block_padding_css( $preset ) {
		$preset = sanitize_key( (string) $preset );
		$map    = array(
			'tight'    => '8px',
			'default'  => 'clamp(12px,2.8vw,20px)',
			'medium'   => 'clamp(14px,3.2vw,24px)',
			'generous' => 'clamp(18px,4vw,32px)',
		);
		return isset( $map[ $preset ] ) ? $map[ $preset ] : $map['default'];
	}

	/**
	 * Google Fonts available for v2 content blocks (aligned with `contentBlockLayout.js` `BLOCK_FONT_FAMILY_CSS`).
	 * Keys are stored as `blockFontPreset` on embedded rows. Loads via fonts.googleapis.com when needed.
	 * Adding a family: update this registry, JS map, and run `npm run build:frontend-gallery` + `build:settings-editor`.
	 *
	 * @return array<string, array{family:string,wght:string,css:string}>
	 */
	public static function content_block_google_font_registry(): array {
		return array(
			'gf-inter'           => array(
				'family' => 'Inter',
				'wght'   => '400;500;600;700;800',
				'css'    => '"Inter",system-ui,-apple-system,"Segoe UI",sans-serif',
			),
			'gf-roboto'          => array(
				'family' => 'Roboto',
				'wght'   => '400;500;700;900',
				'css'    => '"Roboto",system-ui,-apple-system,sans-serif',
			),
			'gf-open-sans'       => array(
				'family' => 'Open Sans',
				'wght'   => '400;600;700;800',
				'css'    => '"Open Sans",system-ui,-apple-system,sans-serif',
			),
			'gf-montserrat'      => array(
				'family' => 'Montserrat',
				'wght'   => '400;600;700;800',
				'css'    => '"Montserrat",system-ui,-apple-system,sans-serif',
			),
			'gf-raleway'         => array(
				'family' => 'Raleway',
				'wght'   => '500;600;700;800',
				'css'    => '"Raleway",system-ui,-apple-system,sans-serif',
			),
			'gf-dm-sans'         => array(
				'family' => 'DM Sans',
				'wght'   => '400;500;700',
				'css'    => '"DM Sans",system-ui,-apple-system,sans-serif',
			),
			'gf-oswald'          => array(
				'family' => 'Oswald',
				'wght'   => '400;600;700',
				'css'    => '"Oswald",system-ui,-apple-system,sans-serif',
			),
			'gf-playfair-display' => array(
				'family' => 'Playfair Display',
				'wght'   => '400;600;700',
				'css'    => '"Playfair Display",Georgia,ui-serif,serif',
			),
			'gf-merriweather'    => array(
				'family' => 'Merriweather',
				'wght'   => '400;700;900',
				'css'    => '"Merriweather",Georgia,ui-serif,serif',
			),
		);
	}

	/**
	 * Allowed `blockFontPreset` values: system stacks plus keys from `content_block_google_font_registry()`.
	 *
	 * When adding a Google preset, update only the registry and `contentBlockLayout.js` (`BLOCK_FONT_FAMILY_CSS`).
	 *
	 * @return string[]
	 */
	public static function content_block_font_preset_keys(): array {
		return array_merge(
			array( 'default', 'serif', 'mono', 'display' ),
			array_keys( self::content_block_google_font_registry() )
		);
	}

	/**
	 * CSS font-family for a v2 content_block preset (system stacks + Google preset keys).
	 *
	 * @param string $preset `default|serif|mono|display|gf-*`.
	 * @return string
	 */
	public static function content_block_font_family_css( $preset ) {
		$preset = sanitize_key( (string) $preset );
		$gf     = self::content_block_google_font_registry();
		if ( isset( $gf[ $preset ] ) ) {
			return $gf[ $preset ]['css'];
		}
		$map = array(
			'default' => 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',
			'serif'   => 'ui-serif,Georgia,Cambria,"Times New Roman",Times,serif',
			'mono'    => 'ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace',
			'display' => '"Arial Black","Helvetica Neue",Helvetica,Arial,system-ui,sans-serif',
		);
		return isset( $map[ $preset ] ) ? $map[ $preset ] : $map['default'];
	}

	/**
	 * Single Google Fonts CSS2 URL for the given content_block font presets (only `gf-*` are used).
	 *
	 * @param string[] $presets Sanitized preset keys from gallery rows.
	 * @return string URL or empty if none / filtered off.
	 */
	public static function content_block_google_fonts_stylesheet_url_for_presets( array $presets ) {
		if ( true !== apply_filters( 'modula_content_block_google_fonts_enabled', true ) ) {
			return '';
		}
		$gf      = self::content_block_google_font_registry();
		$wanted  = array();
		$presets = array_unique( array_map( 'sanitize_key', $presets ) );
		foreach ( $presets as $p ) {
			if ( isset( $gf[ $p ] ) ) {
				$wanted[ $p ] = $gf[ $p ];
			}
		}
		if ( empty( $wanted ) ) {
			return '';
		}
		$query_parts = array();
		foreach ( $wanted as $def ) {
			$api_name = str_replace( ' ', '+', $def['family'] );
			$wght     = preg_replace( '/[^0-9;]/', '', (string) $def['wght'] );
			if ( '' === $wght ) {
				$wght = '400;700';
			}
			$query_parts[] = 'family=' . $api_name . ':wght@' . $wght;
		}
		$url = 'https://fonts.googleapis.com/css2?' . implode( '&', $query_parts ) . '&display=swap';
		return apply_filters( 'modula_content_block_google_fonts_url', $url, $wanted );
	}

	/**
	 * Bootstrap / React JSON for v2-only embedded rows (content block, shortcode).
	 *
	 * @param array<string, mixed> $row  Normalized row from modula_images_v2.
	 * @param array<string, mixed> $flat Flat gallery settings.
	 * @return array<string, mixed>|null
	 */
	public static function convert_embedded_gallery_item_for_json( array $row, array $flat ) {
		if ( ! \Modula\V2\Images\Adapter::is_embedded_gallery_item( $row ) ) {
			return null;
		}
		$kind = \Modula\V2\Images\Adapter::get_item_kind( $row );
		$eid  = isset( $row['embeddedId'] ) ? (string) $row['embeddedId'] : '';
		if ( '' === $eid ) {
			return null;
		}
		$w = isset( $row['width'] ) ? absint( $row['width'] ) : 2;
		$h = isset( $row['height'] ) ? absint( $row['height'] ) : 2;
		if ( $w < 1 ) {
			$w = 2;
		}
		if ( $h < 1 ) {
			$h = 2;
		}
		$item_classes = array(
			'modula-item',
			'modula-item--embedded',
			'modula-item--embedded-' . sanitize_html_class( str_replace( '_', '-', $kind ) ),
		);
		$out = array(
			'id'               => $eid,
			'itemKind'         => $kind,
			'embeddedId'       => $eid,
			'title'            => isset( $row['title'] ) ? (string) $row['title'] : '',
			'description'      => isset( $row['description'] ) ? (string) $row['description'] : '',
			'src'              => '',
			'thumbnail'        => '',
			'url'              => '',
			'srcset'           => '',
			'sizes'            => '',
			'alt'              => '',
			'valign'           => 'middle',
			'halign'           => 'center',
			'hideTitle'        => false,
			'hideDescription'  => false,
			'hideSocials'      => true,
			'lazyLoad'         => 0,
			'itemClasses'      => $item_classes,
			'itemAttributes'   => array(
				'data-embedded-id' => $eid,
				'data-item-kind'   => $kind,
				'data-width'       => (string) $w,
				'data-height'      => (string) $h,
			),
			'linkClasses'      => array(),
			'linkAttributes'   => array( 'tabindex' => '-1', 'aria-hidden' => 'true' ),
			'imgClasses'       => array(),
			'imgAttributes'    => array(),
			'togglelightbox'   => 1,
			'hide_title'       => 0,
			'width'            => $w,
			'height'           => $h,
		);
		if ( \Modula\V2\Images\Adapter::ITEM_KIND_CONTENT_BLOCK === $kind ) {
			$out['blockBackgroundColor'] = isset( $row['blockBackgroundColor'] ) ? (string) $row['blockBackgroundColor'] : '#ffd43b';
			$out['blockTextColor']       = isset( $row['blockTextColor'] ) ? (string) $row['blockTextColor'] : '';
			$out['blockBodyHtml']        = isset( $row['blockBodyHtml'] ) ? (string) $row['blockBodyHtml'] : '';
			$pad_ok = array( 'tight', 'default', 'medium', 'generous' );
			$pp     = isset( $row['blockPaddingPreset'] ) ? sanitize_key( (string) $row['blockPaddingPreset'] ) : 'default';
			$out['blockPaddingPreset'] = in_array( $pp, $pad_ok, true ) ? $pp : 'default';
			$font_ok = self::content_block_font_preset_keys();
			$fp      = isset( $row['blockFontPreset'] ) ? sanitize_key( (string) $row['blockFontPreset'] ) : 'default';
			$out['blockFontPreset'] = in_array( $fp, $font_ok, true ) ? $fp : 'default';
		} elseif ( \Modula\V2\Images\Adapter::ITEM_KIND_SHORTCODE === $kind ) {
			$out['shortcodeRaw']  = isset( $row['shortcodeRaw'] ) ? (string) $row['shortcodeRaw'] : '';
			$out['shortcodeHtml'] = self::render_embedded_shortcode_safe_html( $out['shortcodeRaw'] );
		}
		return apply_filters( 'modula_frontend_adapter_embedded_item', $out, $row, $flat );
	}

	/**
	 * Render shortcode string for front output (admin saves with edit_post capability).
	 *
	 * @param string $raw Stored shortcode text.
	 * @return string
	 */
	private static function render_embedded_shortcode_safe_html( $raw ) {
		$raw = trim( (string) $raw );
		if ( '' === $raw ) {
			return '';
		}
		$html = do_shortcode( $raw );
		return apply_filters( 'modula_embedded_shortcode_html', $html, $raw );
	}

	/**
	 * Optional data-focal-* for img_attributes (legacy adapter path).
	 *
	 * @param array $image Gallery row.
	 * @return array
	 */
	private static function focal_attrs_from_image_row( $image ) {
		if ( ! is_array( $image ) || ! isset( $image['focal_x'], $image['focal_y'] ) ) {
			return array();
		}
		if ( '' === (string) $image['focal_x'] || '' === (string) $image['focal_y'] ) {
			return array();
		}
		$fx = floatval( $image['focal_x'] );
		$fy = floatval( $image['focal_y'] );
		if ( ! is_finite( $fx ) || ! is_finite( $fy ) ) {
			return array();
		}
		$fx = min( 1, max( 0, $fx ) );
		$fy = min( 1, max( 0, $fy ) );
		$out  = array(
			'data-focal-x' => (string) $fx,
			'data-focal-y' => (string) $fy,
		);
		$crop = self::focal_crop_attrs_from_image_row( $image );
		return array_merge( $out, $crop );
	}

	/**
	 * Optional data-focal-crop-* on img (zoom/framing from image focus modal).
	 *
	 * @param array $image Gallery row.
	 * @return array
	 */
	private static function focal_crop_attrs_from_image_row( $image ) {
		if ( ! is_array( $image ) ) {
			return array();
		}
		foreach ( array( 'focal_crop_x', 'focal_crop_y', 'focal_crop_w', 'focal_crop_h' ) as $k ) {
			if ( ! isset( $image[ $k ] ) || '' === (string) $image[ $k ] ) {
				return array();
			}
		}
		$x = floatval( $image['focal_crop_x'] );
		$y = floatval( $image['focal_crop_y'] );
		$w = floatval( $image['focal_crop_w'] );
		$h = floatval( $image['focal_crop_h'] );
		if ( ! is_finite( $x ) || ! is_finite( $y ) || ! is_finite( $w ) || ! is_finite( $h ) || $w <= 0 || $h <= 0 ) {
			return array();
		}
		$x = min( 1, max( 0, $x ) );
		$y = min( 1, max( 0, $y ) );
		$w = min( 1, max( 1e-6, $w ) );
		$h = min( 1, max( 1e-6, $h ) );
		return array(
			'data-focal-crop-x' => (string) $x,
			'data-focal-crop-y' => (string) $y,
			'data-focal-crop-w' => (string) $w,
			'data-focal-crop-h' => (string) $h,
		);
	}

	/**
	 * Add focal_x / focal_y to React JSON when set on the gallery row.
	 *
	 * @param array $converted_item Frontend JSON item.
	 * @param array $image          Raw gallery row.
	 * @return array
	 */
	private static function with_focal_fields( $converted_item, $image ) {
		if ( ! is_array( $converted_item ) || ! is_array( $image ) || ! isset( $image['focal_x'], $image['focal_y'] ) ) {
			return $converted_item;
		}
		if ( '' === (string) $image['focal_x'] || '' === (string) $image['focal_y'] ) {
			return $converted_item;
		}
		$fx = floatval( $image['focal_x'] );
		$fy = floatval( $image['focal_y'] );
		if ( ! is_finite( $fx ) || ! is_finite( $fy ) ) {
			return $converted_item;
		}
		$converted_item['focal_x'] = min( 1, max( 0, $fx ) );
		$converted_item['focal_y'] = min( 1, max( 0, $fy ) );

		foreach ( array( 'focal_crop_x', 'focal_crop_y', 'focal_crop_w', 'focal_crop_h' ) as $ck ) {
			if ( ! isset( $image[ $ck ] ) || '' === (string) $image[ $ck ] ) {
				return $converted_item;
			}
		}
		$cx = floatval( $image['focal_crop_x'] );
		$cy = floatval( $image['focal_crop_y'] );
		$cw = floatval( $image['focal_crop_w'] );
		$ch = floatval( $image['focal_crop_h'] );
		if ( is_finite( $cx ) && is_finite( $cy ) && is_finite( $cw ) && is_finite( $ch ) && $cw > 0 && $ch > 0 ) {
			$converted_item['focal_crop_x'] = min( 1, max( 0, $cx ) );
			$converted_item['focal_crop_y'] = min( 1, max( 0, $cy ) );
			$converted_item['focal_crop_w'] = min( 1, max( 1e-6, $cw ) );
			$converted_item['focal_crop_h'] = min( 1, max( 1e-6, $ch ) );
		}

		return $converted_item;
	}

	/**
	 * Add video fields for React story / embeds when the gallery row has a Modula Video URL (e.g. Pro).
	 *
	 * @param array $converted_item Frontend JSON item.
	 * @param array $image          Raw gallery image row.
	 * @param array $item_data      Item payload after `modula_shortcode_item_data`.
	 * @return array
	 */
	private static function with_react_video_fields( $converted_item, $image, $item_data ) {
		$video_url_raw = isset( $image['video_url'] ) ? trim( (string) $image['video_url'] ) : '';
		if ( '' === $video_url_raw ) {
			$from_attrs = '';
			if ( ! empty( $item_data['img_attributes']['data-full'] ) && is_string( $item_data['img_attributes']['data-full'] ) ) {
				$from_attrs = trim( $item_data['img_attributes']['data-full'] );
			}
			if ( '' === $from_attrs && ! empty( $item_data['link_attributes']['data-full'] ) && is_string( $item_data['link_attributes']['data-full'] ) ) {
				$from_attrs = trim( $item_data['link_attributes']['data-full'] );
			}
			if ( $from_attrs && self::is_probable_modula_video_playback_url( $from_attrs ) ) {
				$video_url_raw = $from_attrs;
			}
		}
		if ( '' === $video_url_raw ) {
			$converted_item['videoUrl'] = '';
			$converted_item['videoSrc'] = '';
			return $converted_item;
		}

		$converted_item['videoUrl'] = $video_url_raw;
		// Playback URL for React (YouTube/Vimeo/HTML5). Poster stays on src/thumbnail/imgAttributes data-full.
		$converted_item['videoSrc'] = $video_url_raw;

		return $converted_item;
	}

	/**
	 * True if URL is likely a video embed or file (not a static image poster).
	 *
	 * @param string $url Absolute or relative URL.
	 * @return bool
	 */
	private static function is_probable_modula_video_playback_url( $url ) {
		$u = strtolower( (string) $url );
		if ( '' === $u ) {
			return false;
		}
		if ( false !== strpos( $u, 'youtu.be' ) || false !== strpos( $u, 'youtube.com' ) || false !== strpos( $u, 'youtube-nocookie.com' ) ) {
			return true;
		}
		if ( false !== strpos( $u, 'vimeo.com' ) || false !== strpos( $u, 'player.vimeo' ) ) {
			return true;
		}
		return (bool) preg_match( '/\.(mp4|webm|ogv|ogg)(\?|#|$)/i', $u );
	}
}
