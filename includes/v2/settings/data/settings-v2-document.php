<?php
/**
 * Modula gallery settings v2 document — PHP source of truth for types, defaults, items, and docs.
 * Generated JSON for the React app: apps/settings-editor/generated/modula-settings-schema-v2.json.
 *
 * @package Modula
 */

return array(
	'$schema'                      => 'https://json-schema.org/draft/2020-12/schema',
	'$id'                          => 'modula-gallery-settings-v2',
	'title'                        => 'Modula gallery settings – grouped & typed (target for adapter)',
	'description'                  => 'Target grouped structure. Adapter maps flat modula-settings → these groups; canonical post meta for JSON is modula_settings_v2.',
	'version'                      => '2.0',
	'settings'                     =>
	array(
		'general'         =>
		array(
			'type'           =>
			array(
				'type'                    => 'string',
				'enum'                    =>
				array(
					0 => 'grid',
					1 => 'uniform-grid',
					2 => 'creative-gallery',
					3 => 'custom-grid',
					4 => 'slider',
					5 => 'video',
					6 => 'bnb',
					7 => 'justified-grid',
					8 => 'parallax-masonry',
					9 => 'story',
				),
				'default'                 => 'grid',
				'editorLabel'             => 'Gallery type',
				'enumOptionLabels'        =>
				array(
					'grid'             => 'Masonry',
					'uniform-grid'     => 'Uniform grid',
					'creative-gallery' => 'Creative gallery',
					'custom-grid'      => 'Custom grid',
					'slider'           => 'Slider',
					'video'            => 'Video',
					'bnb'              => 'BnB',
					'justified-grid'   => 'Justified grid',
					'parallax-masonry' => 'Parallax masonry',
					'story'            => 'Story',
				),
				'proEnhancements'         =>
				array(
					'base'           =>
					array(
						0 => 'bnb',
						1 => 'parallax-masonry',
						2 => 'story',
					),
					'extensionBased' =>
					array(
						'modula-slider' =>
						array(
							0 => 'slider',
						),
						'modula-video'  =>
						array(
							0 => 'video',
						),
					),
				),
				'editorGalleryTypeUpsell' =>
				array(
					'needsProMessage'         => 'Modula Pro unlocks additional gallery types—including Slider, Video, Story, Parallax masonry, and BnB—so you can match layout to your content instead of staying on grid-only layouts.',
					'needsPlanUpgradeMessage' => 'Your current subscription does not include every gallery type. Upgrading unlocks Slider and Video (add-ons), and full Pro coverage for Story, Parallax masonry, BnB, and the rest of the premium layouts.',
				),
			),
			'uploadPosition' =>
			array(
				'type'                          => 'string',
				'enum'                          =>
				array(
					0 => 'start',
					1 => 'end',
				),
				'default'                       => 'end',
				'editorLabel'                   => 'New uploads',
				'editorDescription'             => 'Add new images at the beginning or end of the gallery list.',
				'enumOptionLabels'              =>
				array(
					'start' => 'Start of list',
					'end'   => 'End of list',
				),
				// Shown in gallery preview chrome only (not duplicated in settings sidebar).
				'editorOmitFromSettingsSidebar' => true,
			),
			'width'          =>
			array(
				'type'              => 'string',
				'default'           => '100%',
				'editorLabel'       => 'Width',
				'editorDescription' => 'Gallery container width (CSS value, e.g. 100% or 1200px).',
			),
			'height'         =>
			array(
				'type'              => 'array',
				'items'             =>
				array(
					'type' => 'integer',
				),
				'minItems'          => 3,
				'maxItems'          => 3,
				'editorLabel'       => 'Heights by breakpoint',
				'description'       => '[desktop, tablet, mobile] px',
				'editorDescription' => 'Minimum gallery height in pixels: desktop, tablet, then mobile.',
			),
			'randomFactor'   =>
			array(
				'type'              => 'integer',
				'minimum'           => 0,
				'maximum'           => 100,
				'default'           => 50,
				'editorLabel'       => 'Randomness',
				'editorDescription' => 'How much tile positions vary in creative layouts (0 = none).',
			),
			'shuffle'        =>
			array(
				'type'              => 'boolean',
				'default'           => false,
				'editorLabel'       => 'Shuffle on load',
				'editorDescription' => 'Randomize image order on each page load.',
			),
		),
		'layout'          =>
		array(
			'gridType'            =>
			array(
				'type'             => 'string',
				'enum'             =>
				array(
					0  => '1',
					1  => '2',
					2  => '3',
					3  => '4',
					4  => '5',
					5  => '6',
					6  => '7',
					7  => '8',
					8  => '9',
					9  => '10',
					10 => '11',
					11 => '12',
				),
				'default'          => '3',
				'description'      => 'Column count for grid / uniform-grid. Legacy “automatic” is represented as gallery type justified-grid, not stored here.',
				'editorLabel'      => 'Columns',
				'enumOptionLabels' =>
				array(
					1  => '1 column',
					2  => '2 columns',
					3  => '3 columns',
					4  => '4 columns',
					5  => '5 columns',
					6  => '6 columns',
					7  => '7 columns',
					8  => '8 columns',
					9  => '9 columns',
					10 => '10 columns',
					11 => '11 columns',
					12 => '12 columns',
				),
			),
			'uniformGridTileAspect' =>
			array(
				'type'              => 'string',
				'enum'              =>
				array(
					0 => 'square',
					1 => 'portrait',
					2 => 'landscape',
					3 => 'custom',
				),
				'default'           => 'square',
				'editorLabel'       => 'Tile aspect ratio',
				'description'       => 'Shape of each uniform-grid cell; images use object-fit cover inside the tile.',
				'editorDescription' => 'Preset shape or custom width:height ratio. Applies to uniform grid only.',
				'enumOptionLabels'  =>
				array(
					'square'    => 'Square (1:1)',
					'portrait'  => 'Portrait (3:4)',
					'landscape' => 'Landscape (4:3)',
					'custom'    => 'Custom',
				),
			),
			'uniformGridTileAspectCustom' =>
			array(
				'type'        => 'object',
				'properties'  =>
				array(
					'width'  =>
					array(
						'type'    => 'integer',
						'minimum' => 1,
						'maximum' => 20,
					),
					'height' =>
					array(
						'type'    => 'integer',
						'minimum' => 1,
						'maximum' => 20,
					),
				),
				'default'     =>
				array(
					'width'  => 16,
					'height' => 9,
				),
				'editorLabel'       => 'Custom tile ratio',
				'description'       => 'Width:height for CSS aspect-ratio; each part is clamped 1–20 (e.g. 16 and 9 → 16:9).',
				'editorDescription' => 'Two integers from 1 to 20 (ratio width : height).',
				'editorControl'     =>
				array(
					'fieldMin' => 1,
					'fieldMax' => 20,
				),
			),
			'gridRowHeight'       =>
			array(
				'type'              => 'integer',
				'default'           => 250,
				'editorLabel'       => 'Row height',
				'editorDescription' => 'Target row height in pixels for justified and similar layouts.',
			),
			'gridJustifyLastRow'  =>
			array(
				'type'              => 'string',
				'enum'              =>
				array(
					0 => 'justify',
					1 => 'nojustify',
					2 => 'center',
					3 => 'right',
				),
				'default'           => 'justify',
				'editorLabel'       => 'Last row',
				'editorDescription' => 'How to align the last row when it is not full.',
				'enumOptionLabels'  =>
				array(
					'justify'   => 'Stretch to fill',
					'nojustify' => 'Do not stretch',
					'center'    => 'Center',
					'right'     => 'Right align',
				),
			),
			'gridImageSize'       =>
			array(
				'type'              => 'string',
				'default'           => 'medium',
				'editorLabel'       => 'Image size',
				'description'       => 'Registered WP image size slug (or custom/default). Options come from PHP wp_localize_script.',
				'editorDescription' => 'WordPress image size for thumbnails. Pick custom to set width and height below.',
			),
			'gridImageDimensions' =>
			array(
				'type'        => 'object',
				'properties'  =>
				array(
					'width'  =>
					array(
						'type' => 'integer',
					),
					'height' =>
					array(
						'type' => 'integer',
					),
				),
				'default'     =>
				array(
					'width'  => 600,
					'height' => 0,
				),
				'editorLabel' => 'Custom dimensions',
				'description' => 'Used when gridImageSize is custom (or default in some layouts): exact width/height for srcset/thumbs.',
			),
			'imgSize'             =>
			array(
				'type'        => 'integer',
				'default'     => 200,
				'editorLabel' => 'Tile size',
				'description' => 'Creative / custom-grid block edge length in px (tile size), not the same as gridImageDimensions.',
			),
			'imgCrop'             =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Crop tiles to size',
				'description' => 'Hard-crop creative/custom-grid blocks to square tiles (see tile size).',
			),
			'gridImageCrop'       =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Crop to image size',
				'description' => 'Crop when using a registered size vs custom gridImageSize + gridImageDimensions (see classic Gallery Images Size flow).',
			),
			'gutter'              =>
			array(
				'type'        => 'integer',
				'default'     => 10,
				'editorLabel' => 'Desktop',

			),
			'tabletGutter'        =>
			array(
				'type'        => 'integer',
				'default'     => 10,
				'editorLabel' => 'Tablet',
			),
			'mobileGutter'        =>
			array(
				'type'        => 'integer',
				'default'     => 10,
				'editorLabel' => 'Mobile',
			),
		),
		'lightbox'        =>
		array(
			'lightbox'          =>
			array(
				'editorShowInLite'         => true,
				'type'                     => 'string',
				'enum'                     =>
				array(
					0 => 'no-link',
					1 => 'direct',
					2 => 'external-url',
					3 => 'fancybox',
				),
				'default'                  => 'fancybox',
				'editorLabel'              => 'Image click behavior',
				'editorDescription'        => 'Per-image links in the editor can still open a URL instead of the lightbox.',
				'description'              => 'Further lightbox options apply when click behavior opens the lightbox.',
				'enumOptionLabels'         =>
				array(
					'no-link'      => 'No link',
					'direct'       => 'Direct link to image file',
					'external-url' => 'External URL',
					'fancybox'     => 'Open in lightbox',
				),
				'editorLightboxLiteUpsell' =>
				array(
					'needsProMessage'    => 'Modula Pro unlocks the rest of the lightbox—open rules, titles and captions, toolbar controls, transitions and animations, thumbnails, fullscreen, appearance, social sharing, and more. Lite still includes basic prev/next arrows and touch navigation.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor-lightbox&utm_campaign=upsell&utm_term=lite-vs-pro',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
				),
			),
			'showNavigation'    =>
			array(
				'editorShowInLite' => true,
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Prev/next arrows',
			),
			'openOn'            =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'both',
					1 => 'desktop',
					2 => 'mobile',
				),
				'default'          => 'both',
				'description'      => 'When the lightbox opens (Pro: open_Lightbox_on).',
				'editorLabel'      => 'Open lightbox on',
				'enumOptionLabels' =>
				array(
					'both'    => 'Desktop and mobile',
					'desktop' => 'Desktop only',
					'mobile'  => 'Mobile only',
				),
			),
			'doubleClick'       =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'description'      => 'On desktop, use a double-click to open the lightbox; on phones and tablets, use a double-tap. Helps prevent accidental opens.',
				'editorLabel'      => 'Double-click / double-tap to open',
			),
			'loop'              =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Loop slides',
			),
			'showTitle'         =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Show title in lightbox',
			),
			'showCaption'       =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Show caption in lightbox',
			),
			'captionPosition'   =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'left',
					1 => 'right',
					2 => 'center',
				),
				'default'          => 'left',
				'description'      => 'Applies when the lightbox shows the title, the caption, or both.',
				'editorLabel'      => 'Title and caption position',
				'enumOptionLabels' =>
				array(
					'left'   => 'Left',
					'right'  => 'Right',
					'center' => 'Center',
				),
			),
			'keyboard'          =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Keyboard navigation',
			),
			'wheel'             =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Mouse wheel zoom',
			),
			'toolbar'           =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Toolbar',
			),
			'close'             =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Show close control',
			),
			'thumbs'            =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Thumbnails toggle in toolbar',
			),
			'download'          =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Single-image download',
			),
			'zoom'              =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Zoom button in toolbar',
			),
			'clickSlide'        =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Close when clicking the image',
			),
			'infobar'           =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Image counter (infobar)',
			),
			'animationEffect'   =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'false',
					1 => 'fade',
					2 => 'zoom',
					3 => 'zoom-in-out',
				),
				'default'          => 'false',
				'description'      => 'Open/close animation (Pro: lightbox_animationEffect; Fancybox show/hide class).',
				'editorLabel'      => 'Open and close animation',
				'enumOptionLabels' =>
				array(
					'false'       => 'None',
					'fade'        => 'Fade',
					'zoom'        => 'Zoom',
					'zoom-in-out' => 'Zoom in and out',
				),
			),
			'transitionEffect'  =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'fade',
					1 => 'crossfade',
					2 => 'slide',
					3 => 'classic',
				),
				'default'          => 'fade',
				'description'      => 'Slide transition (Pro: lightbox_transitionEffect).',
				'editorLabel'      => 'Transition effect',
				'enumOptionLabels' =>
				array(
					'fade'      => 'Fade',
					'crossfade' => 'Crossfade',
					'slide'     => 'Slide',
					'classic'   => 'Classic',
				),
			),
			'showAll'           =>
			array(
				'editorShowInLite'  => false,
				'type'              => 'boolean',
				'default'           => false,
				'editorLabel'       => 'Show all images in lightbox',
				'editorDescription' => 'Include every gallery image in the lightbox even when pagination limits the grid.',
			),
			'touch'             =>
			array(
				'editorShowInLite' => true,
				'type'             => 'boolean',
				'default'          => true,
				'description'      => 'Swipe and pinch-zoom on the lightbox image (Fancybox Panzoom). Turn off if you need to scroll the page behind the overlay.',
				'editorLabel'      => 'Touch navigation',
			),
			'showThumbnails'    =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'description'      => 'Show the thumbnail strip when the lightbox opens (legacy key: thumbsAutoStart).',
				'editorLabel'      => 'Open with thumbnail strip',
			),
			'backgroundColor'   =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'rgba(30,30,30,.9)',
			),
			'thumbsPosition'    =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'left',
					1 => 'bottom',
					2 => 'right',
				),
				'default'          => 'bottom',
				'description'      => 'Thumbnail strip position when thumbnails are visible.',
				'editorLabel'      => 'Thumbnail strip position',
				'enumOptionLabels' =>
				array(
					'left'   => 'Left',
					'bottom' => 'Bottom',
					'right'  => 'Right',
				),
			),
			'downloadAllButton' =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Download all in lightbox',
			),
			'enableFullscreen'  =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Fullscreen button',
			),
			'openFullscreen'    =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Start lightbox in fullscreen',
			),
		),
		'captions'        =>
		array(
			'hideTitle'             =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Hide image title',
			),
			'titleColor'            =>
			array(
				'type'    => 'string',
				'default' => '#ffffff',
			),
			'titleFontSize'         =>
			array(
				'type'        => 'integer',
				'default'     => 16,
				'editorLabel' => 'Font size (px)',
			),
			'mobileTitleFontSize'   =>
			array(
				'type'        => 'integer',
				'default'     => 12,
				'editorLabel' => 'Title size (mobile)',
			),
			'hideDescription'       =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Hide image caption',
			),
			'captionColor'          =>
			array(
				'type'    => 'string',
				'default' => '#ffffff',
			),
			'captionFontSize'       =>
			array(
				'type'        => 'integer',
				'default'     => 14,
				'editorLabel' => 'Font size (px)',
			),
			'mobileCaptionFontSize' =>
			array(
				'type'        => 'integer',
				'default'     => 10,
				'editorLabel' => 'Caption size (mobile)',
			),
			'showGalleryTitle'      =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Show gallery title',
			),
			'galleryTitleType'      =>
			array(
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'p',
					1 => 'h1',
					2 => 'h2',
					3 => 'h3',
					4 => 'h4',
					5 => 'h5',
					6 => 'h6',
				),
				'default'          => 'p',
				'description'      => 'HTML tag for the gallery title (post title) when Show gallery title is enabled.',
				'editorLabel'      => 'Gallery title markup',
				'enumOptionLabels' =>
				array(
					'p'  => 'Paragraph',
					'h1' => 'Heading 1',
					'h2' => 'Heading 2',
					'h3' => 'Heading 3',
					'h4' => 'Heading 4',
					'h5' => 'Heading 5',
					'h6' => 'Heading 6',
				),
			),
			'titleFontWeight'       =>
			array(
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'default',
					1 => '300',
					2 => '400',
					3 => '700',
				),
				'default'          => 'default',
				'description'      => 'Font weight for the image overlay title (when image titles are visible).',
				'editorLabel'      => 'Font weight',
				'enumOptionLabels' =>
				array(
					'default' => 'Default',
					300       => 'Light (300)',
					400       => 'Regular (400)',
					700       => 'Bold (700)',
				),
			),
			'captionFontWeight'     =>
			array(
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'normal',
					1 => '300',
					2 => '400',
					3 => '700',
				),
				'default'          => 'normal',
				'editorLabel'      => 'Font weight',
				'enumOptionLabels' =>
				array(
					'normal' => 'Default',
					300      => 'Light (300)',
					400      => 'Regular (400)',
					700      => 'Bold (700)',
				),
			),
			'mobileCaptionCopy'     =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Copy caption on double-tap (mobile)',
				'description' => 'When the lightbox shows the image caption, visitors on phones and tablets can copy it with a double-tap.',
			),
		),
		'social'          =>
		array(
			'enableSocial'           =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Show social bar',
			),
			'enableTwitter'          =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Twitter',
			),
			'enableFacebook'         =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Facebook',
			),
			'enableWhatsapp'         =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'WhatsApp',
			),
			'enableLinkedin'         =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'LinkedIn',
			),
			'enablePinterest'        =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Pinterest',
			),
			'enableEmail'            =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Email',
			),
			'emailSubject'           =>
			array(
				'type'    => 'string',
				'default' => 'Check out this awesome image !!',
			),
			'emailMessage'           =>
			array(
				'type' => 'string',
			),
			'socialIconColor'        =>
			array(
				'type'        => 'string',
				'default'     => '#ffffff',
				'editorLabel' => 'Icon color',
			),
			'socialIconSize'         =>
			array(
				'type'        => 'integer',
				'default'     => 16,
				'editorLabel' => 'Icon size',
			),
			'socialIconPadding'      =>
			array(
				'type'        => 'integer',
				'default'     => 10,
				'editorLabel' => 'Icon padding',
			),
			'socialDesktopCollapsed' =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Collapse social bar on desktop',
			),
		),
		'loadingEffects'  =>
		array(
			'loadedScale'  =>
			array(
				'type'             => 'integer',
				'minimum'          => 0,
				'maximum'          => 200,
				'default'          => 100,
				'editorLabel'      => 'Scale after load (%)',
				'editorShowInLite' => true,
			),
			'inView'       =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Animate when in view',
				'editorShowInLite'         => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Unlock horizontal & vertical slide (Premium)',
					'needsProMessage'    => 'Upgrade to Modula Premium to unlock horizontal and vertical slide offsets for the load-in animation, plus rotation. Scale and in-view animation stay available in Modula Lite.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-loading-effects&utm_campaign=loading_effects',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
				),
			),
			'loadedRotate' =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Rotate (degrees)',
				'editorShowInLite' => false,
			),
			'loadedHSlide' =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Horizontal slide (px)',
				'editorShowInLite' => false,
			),
			'loadedVSlide' =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Vertical slide (px)',
				'editorShowInLite' => false,
			),
		),
		'hover'           =>
		array(
			'effect'       =>
			array(
				'type'          => 'string',
				'default'       => 'pufrobo',
				'editorLabel'   => 'Hover effect',
				'editorControl' =>
				array(
					'kind' => 'hoverEffect',
				),
			),
			'cursor'       =>
			array(
				'type'             => 'string',
				'enum'             =>
				array(
					0 => 'pointer',
					1 => 'zoom-in',
					2 => 'wait',
					3 => 'cell',
					4 => 'crosshair',
					5 => 'nesw-resize',
					6 => 'nwse-resize',
					7 => 'custom',
				),
				'default'          => 'zoom-in',
				'editorLabel'      => 'Cursor icon',
				'enumOptionLabels' =>
				array(
					'pointer'     => 'Pointer',
					'zoom-in'     => 'Magnifying glass',
					'wait'        => 'Loading',
					'cell'        => 'Cell',
					'crosshair'   => 'Crosshair',
					'nesw-resize' => 'Diagonal resize (NESW)',
					'nwse-resize' => 'Diagonal resize (NWSE)',
					'custom'      => 'Custom',
				),
			),
			'uploadCursor' =>
			array(
				'type'        => 'string',
				'default'     => '0',
				'editorLabel' => 'Upload cursor',
			),
			'hoverColor'   =>
			array(
				'type'        => 'string',
				'default'     => '#000000',
				'editorLabel' => 'Overlay color',
			),
			'hoverOpacity' =>
			array(
				'type'        => 'integer',
				'default'     => 50,
				'editorLabel' => 'Overlay opacity',
			),
		),
		'style'           =>
		array(
			'borderSize'   =>
			array(
				'type'        => 'integer',
				'minimum'     => 0,
				'maximum'     => 10,
				'default'     => 0,
				'editorLabel' => 'Border width',
			),
			'borderRadius' =>
			array(
				'type'        => 'integer',
				'minimum'     => 0,
				'maximum'     => 100,
				'default'     => 0,
				'editorLabel' => 'Corner radius',
			),
			'borderColor'  =>
			array(
				'type'        => 'string',
				'default'     => '#ffffff',
				'editorLabel' => 'Border color',
			),
			'shadowSize'   =>
			array(
				'type'        => 'integer',
				'minimum'     => 0,
				'maximum'     => 20,
				'default'     => 0,
				'editorLabel' => 'Shadow size',
			),
			'shadowColor'  =>
			array(
				'type'        => 'string',
				'default'     => '#ffffff',
				'editorLabel' => 'Shadow color',
			),
		),
		'performance'     =>
		array(
			'lazyLoad'              =>
			array(
				'type'                     => 'boolean',
				'default'                  => true,
				'editorLabel'              => 'Lazy load images',
				'editorDescription'        => 'Load thumbnails as they enter the viewport.',
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Looking to make your gallery load faster?',
					'needsProMessage'    => 'Allow Modula to automatically optimize your images to load as fast as possible by reducing their file sizes, resizing them and serving them from StackPath\'s content delivery network.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-performance&utm_campaign=speedup',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-speedup',
				),
			),
			'enableOptimization'    =>
			array(
				'type'                           => 'string',
				'enum'                           =>
				array(
					0 => 'default',
					1 => 'enabled',
					2 => 'disabled',
				),
				'default'                        => 'default',
				'description'                    => 'Image compression (Modula Pro Speed Up); matches speedup admin values.',
				'editorDescription'              => 'Default follows global Speed Up. Enabled or disabled applies only to this gallery.',
				'enumOptionLabels'               =>
				array(
					'default'  => 'Default',
					'enabled'  => 'Enabled',
					'disabled' => 'Disabled',
				),
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-speedup',
			),
			'thumbnailOptimization' =>
			array(
				'type'                           => 'string',
				'enum'                           =>
				array(
					0 => 'default',
					1 => 'lossless',
					2 => 'lossy',
					3 => 'glossy',
					4 => 'disabled',
				),
				'default'                        => 'default',
				'enumOptionLabels'               =>
				array(
					'default'  => 'Default',
					'lossless' => 'Lossless',
					'lossy'    => 'Lossy',
					'glossy'   => 'Glossy',
					'disabled' => 'Off',
				),
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-speedup',
			),
			'lightboxOptimization'  =>
			array(
				'type'                           => 'string',
				'enum'                           =>
				array(
					0 => 'default',
					1 => 'lossless',
					2 => 'lossy',
					3 => 'glossy',
					4 => 'disabled',
				),
				'default'                        => 'default',
				'enumOptionLabels'               =>
				array(
					'default'  => 'Default',
					'lossless' => 'Lossless',
					'lossy'    => 'Lossy',
					'glossy'   => 'Glossy',
					'disabled' => 'Off',
				),
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-speedup',
			),
			'modulaSpeedHelp'       =>
			array(
				'type'                           => 'string',
				'default'                        => '',
				'description'                    => 'Placeholder key; UI shows help text only in editor.',
				'editorControl'                  =>
				array(
					'kind' => 'speedupHelp',
				),
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-speedup',
			),
		),
		'responsive'      =>
		array(
			'enableResponsive' =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Responsive layout',
				'description' => 'Different column counts on smaller screens for grids, or slide counts for sliders.',
			),
			'tabletColumns'    =>
			array(
				'type'        => 'integer',
				'minimum'     => 1,
				'maximum'     => 6,
				'default'     => 2,
				'editorLabel' => 'Columns (tablet)',
			),
			'mobileColumns'    =>
			array(
				'type'        => 'integer',
				'minimum'     => 1,
				'maximum'     => 6,
				'default'     => 1,
				'editorLabel' => 'Columns (mobile)',
			),
		),
		'slider'          =>
		array(
			'lightbox'                        =>
			array(
				'type'        => 'string',
				'default'     => 'no-link',
				'editorLabel' => 'Slide click behavior',
			),
			'imageSize'                       =>
			array(
				'type'          => 'string',
				'default'       => 'large',
				'description'   => 'Pick a registered WordPress size, or Custom dimensions to set width and height below.',
				'editorLabel'   => 'Slider image size',
				'editorControl' =>
				array(
					'allowsCustomImageSize' => true,
				),
			),
			'imageDimensions'                 =>
			array(
				'type'        => 'object',
				'properties'  =>
				array(
					'width'  =>
					array(
						'type' => 'integer',
					),
					'height' =>
					array(
						'type' => 'integer',
					),
				),
				'description' => 'Used when Slider image size is Custom. “Crop to dimensions” controls hard crop vs preserving aspect ratio.',
				'editorLabel' => 'Width and height',
			),
			'imageCrop'                       =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'description' => 'When on, images are cropped to the exact width and height. When off, proportions are preserved within that box.',
				'editorLabel' => 'Crop to dimensions',
			),
			'adaptiveHeight'                  =>
			array(
				'type'              => 'boolean',
				'default'           => true,
				'editorLabel'       => 'Adaptive height',
				'editorDescription' => 'Slider height grows or shrinks with the current slide.',
			),
			'syncing'                         =>
			array(
				'type'              => 'boolean',
				'default'           => true,
				'editorLabel'       => 'Thumbnail strip',
				'editorDescription' => 'Show a synced strip of thumbnails with the main slider.',
			),
			'syncingNavSize'                  =>
			array(
				'type'        => 'string',
				'default'     => 'auto',
				'description' => 'Size of thumbnails in the strip. Choose Custom to set width and height below.',
				'editorLabel' => 'Thumbnail image size',
			),
			'syncingNavImageDimensions'       =>
			array(
				'type'        => 'object',
				'properties'  =>
				array(
					'width'  =>
					array(
						'type' => 'integer',
					),
					'height' =>
					array(
						'type' => 'integer',
					),
				),
				'description' => 'Used when Thumbnail image size is Custom. “Crop to dimensions” applies to the thumbnail strip.',
				'editorLabel' => 'Width and height',
			),
			'syncingNavImageCrop'             =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'description' => 'When on, thumbnails are cropped to the exact width and height above.',
				'editorLabel' => 'Crop thumbnails to dimensions',
			),
			'syncingNavThumbnailsNumber'      =>
			array(
				'type'              => 'integer',
				'default'           => 0,
				'editorLabel'       => 'Visible thumbnails',
				'editorDescription' => 'How many thumbnails show at once (0 uses default).',
			),
			'syncingNavThumbnailsGutter'      =>
			array(
				'type'        => 'integer',
				'default'     => 10,
				'editorLabel' => 'Thumbnail gutter',
			),
			'syncingNavThumbnailsBorderColor' =>
			array(
				'type'        => 'string',
				'default'     => '#000000',
				'editorLabel' => 'Thumbnail border color',
			),
			'autoplay'                        =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Autoplay',
			),
			'autoplaySpeed'                   =>
			array(
				'type'        => 'integer',
				'default'     => 3000,
				'editorLabel' => 'Autoplay interval (ms)',
			),
			'pauseOnHover'                    =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Pause on hover',
			),
			'arrows'                          =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Prev/next arrows',
			),
			'arrowsInside'                    =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Arrows inside slide',
			),
			'dots'                            =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Dot navigation',
			),
			'draggable'                       =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Drag to slide',
			),
			'centerMode'                      =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Center mode',
			),
			'centerPadding'                   =>
			array(
				'type'        => 'string',
				'default'     => '50px',
				'editorLabel' => 'Center padding',
			),
			'fade'                            =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Fade transition',
			),
			'infinite'                        =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Infinite loop',
			),
			'slidesToShow'                    =>
			array(
				'type'        => 'integer',
				'default'     => 1,
				'editorLabel' => 'Slides to show',
			),
			'slidesToScroll'                  =>
			array(
				'type'        => 'integer',
				'default'     => 1,
				'editorLabel' => 'Slides to scroll',
			),
			'speed'                           =>
			array(
				'type'        => 'integer',
				'default'     => 300,
				'editorLabel' => 'Animation speed (ms)',
			),
			'rtl'                             =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Right-to-left',
			),
			'initialSlide'                    =>
			array(
				'type'        => 'integer',
				'default'     => 0,
				'editorLabel' => 'First slide index',
			),
			'imageInfo'                       =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Show title/caption on slide',
			),
			'imageInfoPosition'               =>
			array(
				'type'        => 'string',
				'default'     => 'bot_outside',
				'editorLabel' => 'Caption position',
			),
			'tabletSlides'                    =>
			array(
				'type'        => 'integer',
				'default'     => 1,
				'editorLabel' => 'Slides to show (tablet)',
			),
			'tabletScrolls'                   =>
			array(
				'type'        => 'integer',
				'default'     => 1,
				'editorLabel' => 'Slides to scroll (tablet)',
			),
			'mobileSlides'                    =>
			array(
				'type'        => 'integer',
				'default'     => 1,
				'editorLabel' => 'Slides to show (mobile)',
			),
			'mobileScrolls'                   =>
			array(
				'type'        => 'integer',
				'default'     => 1,
				'editorLabel' => 'Slides to scroll (mobile)',
			),
		),
		'pagination'      =>
		array(
			'maxImagesCount'        =>
			array(
				'type'                     => 'integer',
				'default'                  => 0,
				'editorLabel'              => 'Desktop',
				'editorDescription'        => 'Max images per page on the grid (0 = no limit). Lightbox scope is controlled separately.',
				'editorSidebarNestedOnly'  => true,
			),
			'maxImagesCountMobile'  =>
			array(
				'type'                    => 'integer',
				'default'                 => 0,
				'editorLabel'             => 'Mobile',
				'editorSidebarNestedOnly' => true,
			),
			'enablePagination'      =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Pagination',
				'editorSidebarNestedPanel' =>
				array(
					'title'          => 'Pagination options',
					'groupedPaths'   =>
					array(
						0 => 'pagination.maxImagesCount',
						1 => 'pagination.maxImagesCountMobile',
					),
				),
			),
			'enableInfiniteScroll'  =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Infinite scroll',
			),
			'enableLoadMore'        =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Load more',
			),
			'paginationNumber'      =>
			array(
				'type'        => 'integer',
				'default'     => 2,
				'editorLabel' => 'Page links shown',
			),
			'paginationColor'       =>
			array(
				'type'        => 'string',
				'default'     => '',
				'editorLabel' => 'Pagination color',
			),
			'activePaginationColor' =>
			array(
				'type'        => 'string',
				'default'     => '',
				'editorLabel' => 'Active page color',
			),
			'paginationPosition'    =>
			array(
				'type'             => 'string',
				'default'          => 'left',
				'enum'             =>
				array(
					0 => 'left',
					1 => 'center',
					2 => 'right',
				),
				'editorLabel'      => 'Pagination position',
				'enumOptionLabels' =>
				array(
					'left'   => 'Left',
					'center' => 'Center',
					'right'  => 'Right',
				),
			),
		),
		'filters'         =>
		array(
			'filters'                     =>
			array(
				'type'                     => 'array',
				'items'                    =>
				array(
					'type' => 'string',
				),
				'default'                  =>
				array(
					0 => '',
				),
				'editorControl'            =>
				array(
					'kind' => 'filterNameList',
				),
				'editorLabel'              => 'Filters',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Looking to add filters to your gallery?',
					'needsProMessage'    => 'Upgrade to Modula Premium today and get access to filters and separate the images in your gallery.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=link&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=filters_tab_upsell-tab&utm_campaign=filters',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
				),
			),
			'dropdownFilters'             =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Use dropdown for filters',
			),
			'filterClick'                 =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Reload page on filter click',
			),
			'hideAllFilter'               =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Hide "All" filter',
			),
			'allFilterLabel'              =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'All',
				'editorLabel'      => 'Text for "All" filter',
			),
			'filterStyle'                 =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'default',
				'enum'             =>
				array(
					0  => 'default',
					1  => 'antonio',
					2  => 'ariel',
					3  => 'caliban',
					4  => 'ceres',
					5  => 'cordelia',
					6  => 'ferdinand',
					7  => 'francisco',
					8  => 'horatio',
					9  => 'invulner',
					10 => 'iris',
					11 => 'juno',
					12 => 'luce',
					13 => 'maria',
					14 => 'miranda',
					15 => 'prospero',
					16 => 'sebastian',
					17 => 'shylock',
					18 => 'stephano',
					19 => 'tantalid',
					20 => 'trinculo',
					21 => 'valentine',
					22 => 'viola',
				),
				'editorLabel'      => 'Filter link style',
				'enumOptionLabels' =>
				array(
					'default'   => 'Default',
					'antonio'   => 'Antonio',
					'ariel'     => 'Ariel',
					'caliban'   => 'Caliban',
					'ceres'     => 'Ceres',
					'cordelia'  => 'Cordelia',
					'ferdinand' => 'Ferdinand',
					'francisco' => 'Francisco',
					'horatio'   => 'Horatio',
					'invulner'  => 'Invulner',
					'iris'      => 'Iris',
					'juno'      => 'Juno',
					'luce'      => 'Luce',
					'maria'     => 'Maria',
					'miranda'   => 'Miranda',
					'prospero'  => 'Prospero',
					'sebastian' => 'Sebastian',
					'shylock'   => 'Shylock',
					'stephano'  => 'Stephano',
					'tantalid'  => 'Tantalid',
					'trinculo'  => 'Trinculo',
					'valentine' => 'Valentine',
					'viola'     => 'Viola',
				),
			),
			'filterLinkColor'             =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Filter link color',
			),
			'filterLinkHoverColor'        =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Filter link hover color',
			),
			'defaultActiveFilter'         =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'All',
				'editorLabel'      => 'Default active filter',
			),
			'filterPositioning'           =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'top',
				'enum'             =>
				array(
					0 => 'top',
					1 => 'bottom',
					2 => 'left',
					3 => 'right',
					4 => 'top_bottom',
					5 => 'left_right',
				),
				'editorLabel'      => 'Filter positioning',
				'enumOptionLabels' =>
				array(
					'top'        => 'Top',
					'bottom'     => 'Bottom',
					'left'       => 'Left',
					'right'      => 'Right',
					'top_bottom' => 'Top and bottom',
					'left_right' => 'Left and right',
				),
			),
			'filterTextAlignment'         =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'none',
				'enum'             =>
				array(
					0 => 'none',
					1 => 'left',
					2 => 'center',
					3 => 'right',
				),
				'editorLabel'      => 'Filters text align',
				'enumOptionLabels' =>
				array(
					'none'   => 'Inherit',
					'left'   => 'Left',
					'center' => 'Center',
					'right'  => 'Right',
				),
			),
			'enableCollapsibleFilters'    =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Collapsible filters on mobile',
			),
			'collapsibleActionText'       =>
			array(
				'editorShowInLite' => false,
				'type'             => 'string',
				'default'          => 'Filter by',
				'editorLabel'      => 'Collapsible button label',
			),
			'enableMobileDropdownFilters' =>
			array(
				'editorShowInLite' => false,
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Use dropdown filters on mobile',
			),
		),
		'deeplink'        =>
		array(
			'modulaDeeplink' =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Deeplink',
				'editorDescription'        => 'With filters, use “All” as default or turn on reload on filter click for stable URLs.',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Looking to add deeplink functionality to your lightbox or protect your images from stealing?',
					'needsProMessage'    => 'Upgrade to Modula Premium today and get access to the Modula Protection and Modula Deeplink add-ons—richer gallery functionality and stronger protection for your images and copyright.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-deeplink&utm_campaign=deeplink-protection-addons',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlugs'     =>
					array(
						0 => 'modula-deeplink',
						1 => 'modula-image-guardian',
					),
				),
			),
			'customLinkName' =>
			array(
				'type'             => 'string',
				'default'          => 'modulagallery',
				'editorLabel'      => 'Custom link name',
				'editorShowInLite' => false,
			),
		),
		'passwordProtect' =>
		array(
			'enablePassword'          =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Password',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Password-protect this gallery?',
					'needsProMessage'    => 'Upgrade to Modula Premium to use the Password Protect add-on: visitors enter a password before they can view the gallery—ideal for client proofing, private deliveries, and members-only collections.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-password-protect&utm_campaign=password-protect-addon',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-password-protect',
				),
			),
			'password'                =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Set password',
				'editorShowInLite' => false,
			),
			'passwordProtectUsername' =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Username',
				'editorShowInLite' => false,
			),
			'passwordProtectText'     =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Protect text',
				'editorShowInLite' => false,
			),
		),
		'slideshow'       =>
		array(
			'enableSlideshow' =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Slideshow',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Turn your lightbox into a slideshow?',
					'needsProMessage'    => 'Upgrade to Modula Premium today and get access to the Modula Slideshow add-on, which allows you to turn your gallery’s lightbox into a stunning slideshow.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-slideshow&utm_campaign=slideshow-addon',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-slideshow',
				),
			),
			'enableAutoplay'  =>
			array(
				'type'                           => 'boolean',
				'default'                        => false,
				'editorLabel'                    => 'Autoplay',
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-slideshow',
			),
			'pauseOnHover'    =>
			array(
				'type'                           => 'boolean',
				'default'                        => false,
				'editorLabel'                    => 'Pause on hover',
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-slideshow',
			),
			'slideshowSpeed'  =>
			array(
				'type'                           => 'integer',
				'default'                        => 5000,
				'editorLabel'                    => 'Time between slides',
				'editorShowInLite'               => false,
				'editorRequiresExtensionEnabled' => 'modula-slideshow',
			),
		),
		'video'           =>
		array(
			'playlistPosition'     =>
			array(
				'type'             => 'string',
				'default'          => 'right',
				'enum'             =>
				array(
					0 => 'right',
					1 => 'bottom',
				),
				'editorLabel'      => 'Playlist position',
				'enumOptionLabels' =>
				array(
					'right'  => 'Right',
					'bottom' => 'Bottom',
				),
			),
			'autoplayVideos'       =>
			array(
				'type'              => 'boolean',
				'default'           => false,
				'editorLabel'       => 'Autoplay in lightbox',
				'editorDescription' => 'On iOS, autoplay is limited: self-hosted video and muted playback per Apple/Web policy.',
			),
			'loopVideos'           =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Loop videos',
			),
			'showVideoIcon'        =>
			array(
				'type'        => 'boolean',
				'default'     => true,
				'editorLabel' => 'Play icon on thumbnails',
			),
			'useCustomIcon'        =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Custom play icon',
			),
			'customVideoIcon'      =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Upload custom icon',
			),
			'videoIconIcon'        =>
			array(
				'type'        => 'string',
				'default'     => 'default',
				'editorLabel' => 'Icon preset',
			),
			'videoIconColor'       =>
			array(
				'type'        => 'string',
				'default'     => '#FFF',
				'editorLabel' => 'Icon color',
			),
			'playIconSize'         =>
			array(
				'type'        => 'array',
				'items'       =>
				array(
					'type' => 'integer',
				),
				'minItems'    => 3,
				'maxItems'    => 3,
				'editorLabel' => 'Icon size (breakpoints)',
			),
			'previewVideo'         =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Preview on hover',
			),
			'previewVideoDuration' =>
			array(
				'type'        => 'integer',
				'default'     => 3,
				'editorLabel' => 'Preview length (seconds)',
			),
			'autoplayThumbnail'    =>
			array(
				'type'        => 'boolean',
				'default'     => false,
				'editorLabel' => 'Autoplay preview',
			),
		),
		'protection'      =>
		array(
			'protection'     =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Enable right click protection',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Lock down how visitors can grab your images?',
					'needsProMessage'    => 'Upgrade to Modula Premium for Image Guardian–style protection: cut down casual right-click saving, tighten exposed image URLs, and optionally blur the grid when the tab loses focus—handy for proofs, client reviews, and portfolio work you don’t want scraped in one click.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-protection&utm_campaign=image-guardian-protection',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-image-guardian',
				),
			),
			'urlProtection'  =>
			array(
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Protect image URLs',
				'editorShowInLite' => false,
			),
			'blurProtection' =>
			array(
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Blur images on focus loss',
				'editorShowInLite' => false,
			),
		),
		'download'        =>
		array(
			'enableDownload'               =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Download',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Looking to add download functionality to your lightbox?',
					'needsProMessage'    => "Download entire galleries, albums or a single photo.\n\nSelect the image sizes the user can download (thumbnail, full size, or custom).\n\nComes with a powerful shortcode that you can use to render the button anywhere.\n\nGive your users the ability to download your images, galleries or albums with an easy to use shortcode.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-download&utm_campaign=download-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-download',
				),
			),
			'downloadImageSizes'           =>
			array(
				'type'             => 'string',
				'default'          => 'thumbnail',
				'description'      => 'Registered WordPress image size used for the downloaded file (grid sizes only; no Custom dimensions).',
				'editorLabel'      => 'Image size',
				'editorControl'    =>
				array(
					'allowsCustomImageSize' => false,
				),
				'editorShowInLite' => false,
			),
			'downloadGalleryButton'        =>
			array(
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Download button',
				'editorShowInLite' => false,
			),
			'downloadAllGalleryButton'     =>
			array(
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Download all',
				'editorShowInLite' => false,
			),
			'downloadAllColor'             =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Text color',
				'editorShowInLite' => false,
			),
			'downloadAllBackgroundColor'   =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Background color',
				'editorShowInLite' => false,
			),
			'downloadAllGalleryButtonIcon' =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Show icon next to label',
				'editorShowInLite' => false,
			),
			'downloadAllGalleryIconColor'  =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Icon color',
				'editorShowInLite' => false,
			),
			'downloadAllHposition'         =>
			array(
				'type'             => 'string',
				'default'          => 'center',
				'enum'             =>
				array(
					0 => 'left',
					1 => 'right',
					2 => 'center',
				),
				'editorLabel'      => 'Horizontal position',
				'enumOptionLabels' =>
				array(
					'left'   => 'Left',
					'right'  => 'Right',
					'center' => 'Center',
				),
				'editorShowInLite' => false,
			),
			'downloadAllPosition'          =>
			array(
				'type'             => 'string',
				'default'          => 'below_gallery',
				'enum'             =>
				array(
					0 => 'above_gallery',
					1 => 'below_gallery',
					2 => 'above_below_gallery',
				),
				'editorLabel'      => 'Position',
				'enumOptionLabels' =>
				array(
					'above_gallery'       => 'Above gallery',
					'below_gallery'       => 'Below gallery',
					'above_below_gallery' => 'Above & below gallery',
				),
				'editorShowInLite' => false,
			),
			'downloadAllLabel'             =>
			array(
				'type'             => 'string',
				'default'          => 'Download All Images',
				'editorLabel'      => 'Button label',
				'editorShowInLite' => false,
			),
			'customZipName'                =>
			array(
				'type'              => 'string',
				'default'           => '%%gallery_title%%',
				'editorLabel'       => 'Zip file name pattern',
				'editorDescription' => 'Placeholders such as %%gallery_title%%; add your own separators between tokens.',
				'editorShowInLite'  => false,
			),
		),
		'zoom'            =>
		array(
			'enableZoom'         =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Zoom',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Want zoom inside the lightbox?',
					'needsProMessage'    => "Let visitors magnify images without leaving your gallery—zoom happens right in the lightbox.\n\nPick the style that fits: classic window zoom, a follow-along lens, or inner zoom—then fine-tune motion, window size, lens shape, tint, and opacity.\n\nThe Modula ZOOM add-on is built for portfolios, products, and any shot where the details should stand out.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-zoom&utm_campaign=zoom-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-zoom',
				),
			),
			'zoomOnHover'        =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Zoom on hover',
				'editorShowInLite' => false,
			),
			'zoomType'           =>
			array(
				'type'             => 'string',
				'default'          => 'window',
				'enum'             =>
				array(
					0 => 'window',
					1 => 'inner',
					2 => 'lens',
				),
				'editorLabel'      => 'Zoom type',
				'enumOptionLabels' =>
				array(
					'window' => 'Basic',
					'inner'  => 'Inner',
					'lens'   => 'Lens',
				),
				'editorShowInLite' => false,
			),
			'zoomEffect'         =>
			array(
				'type'             => 'string',
				'default'          => 'fade_in',
				'enum'             =>
				array(
					0 => 'none',
					1 => 'fade_in',
					2 => 'fade_out',
					3 => 'fade_in_out',
					4 => 'easing',
				),
				'editorLabel'      => 'Zoom effect',
				'enumOptionLabels' =>
				array(
					'none'        => 'No effect',
					'fade_in'     => 'Fade in',
					'fade_out'    => 'Fade out',
					'fade_in_out' => 'Fade in/out',
					'easing'      => 'Easing',
				),
				'editorShowInLite' => false,
			),
			'zoomWindowPosition' =>
			array(
				'type'             => 'string',
				'default'          => 'upper_left',
				'enum'             =>
				array(
					0 => 'upper_left',
					1 => 'upper_right',
					2 => 'lower_left',
					3 => 'lower_right',
				),
				'editorLabel'      => 'Zoom window position',
				'enumOptionLabels' =>
				array(
					'upper_left'  => 'Upper left',
					'upper_right' => 'Upper right',
					'lower_left'  => 'Lower left',
					'lower_right' => 'Lower right',
				),
				'editorShowInLite' => false,
			),
			'zoomWindowSize'     =>
			array(
				'type'             => 'string',
				'default'          => 'medium',
				'enum'             =>
				array(
					0 => 'small',
					1 => 'medium',
					2 => 'large',
					3 => 'xlarge',
				),
				'editorLabel'      => 'Zoom window size',
				'enumOptionLabels' =>
				array(
					'small'  => 'Small',
					'medium' => 'Medium',
					'large'  => 'Large',
					'xlarge' => 'Extra large',
				),
				'editorShowInLite' => false,
			),
			'zoomLensSize'       =>
			array(
				'type'             => 'string',
				'default'          => 'medium',
				'enum'             =>
				array(
					0 => 'small',
					1 => 'medium',
					2 => 'large',
					3 => 'xlarge',
				),
				'editorLabel'      => 'Lens size',
				'enumOptionLabels' =>
				array(
					'small'  => 'Small',
					'medium' => 'Medium',
					'large'  => 'Large',
					'xlarge' => 'Extra large',
				),
				'editorShowInLite' => false,
			),
			'zoomLensShape'      =>
			array(
				'type'             => 'string',
				'default'          => 'round',
				'enum'             =>
				array(
					0 => 'round',
					1 => 'square',
				),
				'editorLabel'      => 'Zoom lens shape',
				'enumOptionLabels' =>
				array(
					'round'  => 'Round',
					'square' => 'Square',
				),
				'editorShowInLite' => false,
			),
			'zoomTintColor'      =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Tint color',
				'editorShowInLite' => false,
			),
			'zoomTintOpacity'    =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'minimum'          => 0,
				'maximum'          => 100,
				'editorLabel'      => 'Tint opacity',
				'editorControl'    =>
				array(
					'kind' => 'range',
					'min'  => 0,
					'max'  => 100,
					'step' => 1,
				),
				'editorShowInLite' => false,
			),
		),
		'watermark'       =>
		array(
			'enableWatermark'                =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Watermark',
				'editorDescription'        => 'Uses global Modula watermark settings unless custom options below are on.',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Watermark your gallery images?',
					'needsProMessage'    => 'Upgrade to Modula Premium to unlock the Watermark add-on: add your logo or mark to gallery images so shared work stays on-brand and clearly yours.',
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-watermark&utm_campaign=watermark-addon',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-watermark',
				),
			),
			'customSettingsWatermark'        =>
			array(
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Override global watermark',
				'editorShowInLite' => false,
			),
			'watermarkImage'                 =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Watermark image',
				'description'      => 'Media attachment ID for the watermark graphic.',
				'editorControl'    =>
				array(
					'kind'               => 'mediaAttachment',
					'libraryType'        => 'image',
					'mediaFrameTitle'    => 'Choose watermark image',
					'selectButtonLabel'  => 'Upload watermark',
					'replaceButtonLabel' => 'Replace image',
					'removeButtonLabel'  => 'Remove',
				),
				'editorShowInLite' => false,
			),
			'watermarkPosition'              =>
			array(
				'type'             => 'string',
				'default'          => 'bottom_left',
				'enum'             =>
				array(
					0 => 'top_left',
					1 => 'top_right',
					2 => 'bottom_right',
					3 => 'bottom_left',
					4 => 'center',
				),
				'editorLabel'      => 'Watermark position',
				'enumOptionLabels' =>
				array(
					'top_left'     => 'Top left',
					'top_right'    => 'Top right',
					'bottom_right' => 'Bottom right',
					'bottom_left'  => 'Bottom left',
					'center'       => 'Center',
				),
				'editorShowInLite' => false,
			),
			'watermarkMargin'                =>
			array(
				'type'             => 'integer',
				'default'          => 10,
				'minimum'          => 0,
				'maximum'          => 50,
				'editorLabel'      => 'Watermark margin',
				'description'      => 'Space from the edge of the image (0–50 px).',
				'editorShowInLite' => false,
			),
			'watermarkImageDimensionWidth'   =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Width',
				'description'      => 'Max width in pixels (0 = automatic).',
				'editorShowInLite' => false,
			),
			'watermarkImageDimensionHeight'  =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Height',
				'description'      => 'Max height in pixels (0 = automatic).',
				'editorShowInLite' => false,
			),
			'watermarkEnableBackup'          =>
			array(
				'type'              => 'boolean',
				'default'           => true,
				'editorLabel'       => 'Keep originals without watermark',
				'editorDescription' => 'Keeps unwatermarked files so you can restore them later.',
				'editorShowInLite'  => false,
			),
			'watermarkApplyToExistingImages' =>
			array(
				'type'             => 'string',
				'default'          => '',
				'description'      => 'UI-only placeholder; Pro applies watermark via AJAX (save gallery first).',
				'editorLabel'      => 'Watermark inserted images',
				'editorControl'    =>
				array(
					'kind'             => 'actionButton',
					'action'           => 'apply_watermark',
					'buttonLabel'      => 'Watermark images',
					'saveFirstMessage' => 'You need to save your gallery before applying watermark.',
				),
				'editorShowInLite' => false,
			),
			'watermarkRemoveWatermark'       =>
			array(
				'type'             => 'string',
				'default'          => '',
				'description'      => 'UI-only placeholder; Pro removes watermark via AJAX (save gallery first).',
				'editorLabel'      => 'Remove watermark',
				'editorControl'    =>
				array(
					'kind'             => 'actionButton',
					'action'           => 'remove_watermark',
					'buttonLabel'      => 'Remove watermark',
					'saveFirstMessage' => 'You need to save your gallery before removing watermark.',
				),
				'editorShowInLite' => false,
			),
		),
		'exif'            =>
		array(
			'enableExif'       =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Display EXIF data',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Looking to add EXIF image info functionality to your lightbox?',
					'needsProMessage'    => "EXIF data is automatically read and displayed.\n\nManually add EXIF data on images that are missing it.\n\nControl how you display your EXIF data in lightboxes.\n\nOn-the-go editing for EXIF metadata.\n\nWith the Modula EXIF extension you'll be able to enrich your photos with camera model, lens, shutter speed, aperture, ISO, and the date the photo was taken. What's more, you can edit EXIF metadata on the go, or add it to images that are missing it.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-exif&utm_campaign=exif-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-exif',
				),
			),
			'exifCamera'       =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Camera',
				'editorShowInLite' => false,
			),
			'exifLens'         =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Lens',
				'editorShowInLite' => false,
			),
			'exifShutterSpeed' =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Shutter speed',
				'editorShowInLite' => false,
			),
			'exifAperture'     =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Aperture',
				'editorShowInLite' => false,
			),
			'exifFocalLength'  =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Focal length',
				'editorShowInLite' => false,
			),
			'exifIso'          =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'ISO',
				'editorShowInLite' => false,
			),
			'exifDate'         =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Date & time',
				'editorShowInLite' => false,
			),
		),
		'licensing'       =>
		array(
			'imageLicensing'         =>
			array(
				'type'                    => 'string',
				'default'                 => 'none',
				'enum'                    =>
				array(
					0 => 'none',
					1 => 'by',
					2 => 'by-sa',
					3 => 'by-nc',
					4 => 'by-nc-sa',
					5 => 'by-nc-nd',
					6 => 'by-nd',
					7 => 'cc0',
				),
				'editorLabel'             => 'License type',
				'editorDescription'       => 'Pick how this gallery is licensed. Author and company lines come from Modula global image licensing settings.',
				'enumOptionLabels'        =>
				array(
					'none'     => 'None',
					'by'       => 'Attribution 4.0 International License (CC BY 4.0)',
					'by-sa'    => 'Attribution-ShareAlike 4.0 International License (CC BY-SA 4.0)',
					'by-nc'    => 'Attribution-NonCommercial 4.0 International License (CC BY-NC 4.0)',
					'by-nc-sa' => 'Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0)',
					'by-nc-nd' => 'Attribution-NonCommercial-NoDerivatives 4.0 International License (CC BY-NC-ND 4.0)',
					'by-nd'    => 'Attribution-NoDerivatives 4.0 International License (CC BY-ND 4.0)',
					'cc0'      => 'CC0 Universal Public Domain Dedication license (CC0)',
				),
				'editorShowInLite'        => true,
				'editorOmitControlInLite' => true,
				'editorControl'           =>
				array(
					'optionImages' =>
					array(
						'none'     => '',
						'by'       => 'assets/images/licensing/by.png',
						'by-sa'    => 'assets/images/licensing/by-sa.png',
						'by-nc'    => 'assets/images/licensing/by-nc.png',
						'by-nc-sa' => 'assets/images/licensing/by-nc-sa.png',
						'by-nc-nd' => 'assets/images/licensing/by-nc-nd.png',
						'by-nd'    => 'assets/images/licensing/by-nd.png',
						'cc0'      => 'assets/images/licensing/zero.png',
					),
				),
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Trying to add image licenses to your gallery?',
					'needsProMessage'    => "You simplify your image licensing process, saving time and effort—perfect for regular licensing needs.\n\nYou ensure proper attribution for all your images, protecting against copyright infringement and upholding your rights.\n\nYou enjoy the flexibility to set different licensing terms for your images, for unique needs and scenarios.\n\nYou add a layer of professionalism to your portfolio, showing a serious approach to copyright and image management.\n\nYou open new revenue streams by monetizing your work directly through your portfolio, enhancing your earning potential.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-licensing&utm_campaign=licensing-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-image-licensing',
				),
			),
			'displayWithDescription' =>
			array(
				'type'              => 'boolean',
				'default'           => false,
				'editorLabel'       => 'Show license under gallery',
				'editorDescription' => 'Author and company come from Modula global image licensing settings.',
				'editorShowInLite'  => false,
			),
			'showOnLightbox'         =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Show license in lightbox',
				'editorShowInLite' => false,
			),
		),
		'comments'        =>
		array(
			'commentStatus'  =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Allow comments',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Want visitors to discuss images right on your gallery?',
					'needsProMessage'    => "Upgrade to Modula Premium and unlock the Comments add-on: threaded feedback under each gallery, optional show/hide controls, and a collapsed-by-default mode so long threads don't overwhelm the grid.\n\nKeep the conversation on your site—no need to push every visitor to social media just to leave a note.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-comments&utm_campaign=comments-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-comments',
				),
			),
			'toggleComments' =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Show comments toggle',
				'editorShowInLite' => false,
			),
			'startCollapsed' =>
			array(
				'type'             => 'boolean',
				'default'          => false,
				'editorLabel'      => 'Start comments collapsed',
				'editorShowInLite' => false,
			),
		),
		'proofing'        =>
		array(
			'imageProofing'         =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Client proofing',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Let clients pick favorites without endless email chains?',
					'needsProMessage'    => "Upgrade to Modula Premium and enable client proofing: visitors sign in (or hit your custom login notice), select a minimum or maximum number of images, and you keep a clear record of what was approved.\n\nSet friendly copy when a gallery is closed or expired, optionally show a login link, and redirect people to a page or URL when time’s up—so bookings and revisions stay organized.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-proofing&utm_campaign=proofing-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-image-proofing',
				),
			),
			'minSelection'          =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Minimum selection',
				'editorShowInLite' => false,
			),
			'maxSelection'          =>
			array(
				'type'             => 'integer',
				'default'          => 0,
				'editorLabel'      => 'Maximum selection',
				'editorShowInLite' => false,
			),
			'loginRejectionNotice'  =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Login required message',
				'editorShowInLite' => false,
			),
			'showLoginLink'         =>
			array(
				'type'             => 'boolean',
				'default'          => true,
				'editorLabel'      => 'Show login link',
				'editorShowInLite' => false,
			),
			'expireRejectionNotice' =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Gallery closed message',
				'editorShowInLite' => false,
			),
			'expireLinkToPage'      =>
			array(
				'type'             => 'string',
				'default'          => '0',
				'editorLabel'      => 'Redirect page (ID)',
				'editorShowInLite' => false,
			),
			'expireLinkToPageUrl'   =>
			array(
				'type'             => 'string',
				'default'          => '',
				'editorLabel'      => 'Redirect URL',
				'editorShowInLite' => false,
			),
		),
		'instagram'       =>
		array(
			'syncWithInstagram' =>
			array(
				'type'                     => 'boolean',
				'default'                  => false,
				'editorLabel'              => 'Sync with Instagram',
				'editorDescription'        => 'Connect the account under Modula → Social media first.',
				'editorShowInLite'         => true,
				'editorOmitControlInLite'  => true,
				'editorLightboxLiteUpsell' =>
				array(
					'title'              => 'Turn your Instagram feed into a WordPress gallery?',
					'needsProMessage'    => "Upgrade to Modula Premium and add the Instagram extension: pull posts into the same layouts you use for Modula—grids, sliders, and lightboxes—without manually re-uploading every image.\n\nLink your profile under Modula → Social media, choose what to sync, and refresh on your schedule so the site stays current while you post on Instagram.",
					'compareUrl'         => 'https://wp-modula.com/free-vs-pro/?utm_source=modula-lite&utm_medium=settings-editor&utm_campaign=upsell&utm_term=lite-vs-pro',
					'pricingUrl'         => 'https://wp-modula.com/pricing/?utm_source=upsell&utm_medium=settings-editor-instagram&utm_campaign=instagram-extension',
					'freeVsPremiumLabel' => 'Free vs Premium',
					'getPremiumLabel'    => 'Get Premium!',
					'extensionSlug'      => 'modula-instagram',
				),
			),
		),
		'customizations'  =>
		array(
			'style' =>
			array(
				'type'    => 'string',
				'default' => '',
			),
		),
	),
	'items'                        =>
	array(
		'description'        => 'Per-item catalog: modula-images rows (attachment id) plus optional modula_images_v2-only rows with itemKind content_block or shortcode (embeddedId, anchors, block/shortcode fields).',
		'id'                 =>
		array(
			'type' => 'integer',
		),
		'title'              =>
		array(
			'type'        => 'string',
			'default'     => '',
			'editorLabel' => 'Title',
		),
		'alt'                =>
		array(
			'type'        => 'string',
			'default'     => '',
			'editorLabel' => 'Alt text',
		),
		'caption'            =>
		array(
			'type'           => 'string',
			'default'        => '',
			'editorLabel'    => 'Caption',
			'editorControl'  =>
			array(
				'kind' => 'textarea',
			),
			'editorStateKey' => 'description',
		),
		'halign'             =>
		array(
			'type'             => 'string',
			'enum'             =>
			array(
				0 => 'left',
				1 => 'center',
				2 => 'right',
			),
			'default'          => 'center',
			'editorLabel'      => 'Horizontal align',
			'enumOptionLabels' =>
			array(
				'left'   => 'Left',
				'center' => 'Center',
				'right'  => 'Right',
			),
		),
		'valign'             =>
		array(
			'type'             => 'string',
			'enum'             =>
			array(
				0 => 'top',
				1 => 'middle',
				2 => 'bottom',
			),
			'default'          => 'middle',
			'editorLabel'      => 'Vertical align',
			'enumOptionLabels' =>
			array(
				'top'    => 'Top',
				'middle' => 'Middle',
				'bottom' => 'Bottom',
			),
		),
		'focal_x'            =>
		array(
			'type'        => 'number',
			'minimum'     => 0,
			'maximum'     => 1,
			'editorLabel' => 'Focal X',
		),
		'focal_y'            =>
		array(
			'type'        => 'number',
			'minimum'     => 0,
			'maximum'     => 1,
			'editorLabel' => 'Focal Y',
		),
		'focal_crop_x'       =>
		array(
			'type'        => 'number',
			'minimum'     => 0,
			'maximum'     => 1,
			'editorLabel' => 'Focal crop X',
		),
		'focal_crop_y'       =>
		array(
			'type'        => 'number',
			'minimum'     => 0,
			'maximum'     => 1,
			'editorLabel' => 'Focal crop Y',
		),
		'focal_crop_w'       =>
		array(
			'type'        => 'number',
			'minimum'     => 0,
			'maximum'     => 1,
			'editorLabel' => 'Focal crop width',
		),
		'focal_crop_h'       =>
		array(
			'type'        => 'number',
			'minimum'     => 0,
			'maximum'     => 1,
			'editorLabel' => 'Focal crop height',
		),
		'link'               =>
		array(
			'type'        => 'string',
			'format'      => 'uri',
			'default'     => '',
			'editorLabel' => 'Link URL',
		),
		'target'             =>
		array(
			'type'          => 'integer',
			'enum'          =>
			array(
				0 => 0,
				1 => 1,
			),
			'default'       => 0,
			'editorLabel'   => 'Open link in',
			'editorControl' =>
			array(
				'kind'         => 'select',
				'options'      => array( '0', '1' ),
				'optionLabels' =>
				array(
					'0' => 'Same tab',
					'1' => 'New tab',
				),
			),
		),
		'width'              =>
		array(
			'type'    => 'integer',
			'default' => 2,
		),
		'height'             =>
		array(
			'type'    => 'integer',
			'default' => 2,
		),
		'togglelightbox'     =>
		array(
			'type'          => 'integer',
			'enum'          =>
			array(
				0 => 0,
				1 => 1,
			),
			'default'       => 0,
			'editorLabel'   => 'Hide image from lightbox',
			'editorControl' =>
			array(
				'kind'         => 'toggle',
				'stringOn'     => '1',
				'stringOff'    => '0',
			),
		),
		'hide_title'         =>
		array(
			'type'          => 'integer',
			'enum'          =>
			array(
				0 => 0,
				1 => 1,
			),
			'default'       => 0,
			'editorLabel'   => 'Hide title',
			'editorControl' =>
			array(
				'kind'         => 'toggle',
				'stringOn'     => '1',
				'stringOff'    => '0',
			),
		),
		'filters'            =>
		array(
			'type'          => 'string',
			'default'       => '',
			'editorLabel'   => 'Filters',
			'editorControl' =>
			array(
				'kind' => 'metadataFiltersAutocomplete',
			),
		),
		'video_url'          =>
		array(
			'type'          => 'string',
			'default'       => '',
			'editorLabel'   => 'Video URL',
			'editorControl' =>
			array(
				'kind' => 'text',
			),
		),
		'video_title'        =>
		array(
			'type'    => 'string',
			'default' => '',
		),
		'video_alt'          =>
		array(
			'type'    => 'string',
			'default' => '',
		),
		'video_description'  =>
		array(
			'type'    => 'string',
			'default' => '',
		),
		'video_thumbnail'    =>
		array(
			'type'          => 'string',
			'default'       => '',
			'editorLabel'   => 'Video thumbnail URL',
			'editorControl' =>
			array(
				'kind' => 'text',
			),
		),
		'video_template'     =>
		array(
			'type'    => 'string',
			'default' => '',
		),
		'video_width'        =>
		array(
			'type'    => 'string',
			'default' => '',
		),
		'video_height'       =>
		array(
			'type'    => 'string',
			'default' => '',
		),
		'autoplay_thumbnail' =>
		array(
			'type'             => 'string',
			'default'          => 'inherit',
			'enum'             => array( 'inherit', 'on', 'off' ),
			'editorLabel'      => 'Autoplay thumbnail',
			'enumOptionLabels' =>
			array(
				'inherit' => 'Inherit',
				'on'      => 'On',
				'off'     => 'Off',
			),
		),
		'autoplay_lightbox'  =>
		array(
			'type'             => 'string',
			'default'          => 'inherit',
			'enum'             => array( 'inherit', 'on', 'off' ),
			'editorLabel'      => 'Autoplay in lightbox',
			'enumOptionLabels' =>
			array(
				'inherit' => 'Inherit',
				'on'      => 'On',
				'off'     => 'Off',
			),
		),
		'loop_video'         =>
		array(
			'type'             => 'string',
			'default'          => 'inherit',
			'enum'             => array( 'inherit', 'on', 'off' ),
			'editorLabel'      => 'Loop video',
			'enumOptionLabels' =>
			array(
				'inherit' => 'Inherit',
				'on'      => 'On',
				'off'     => 'Off',
			),
		),
		'exif_camera'        =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'Camera model',
			'editorMetadataIcon' => 'capturePhoto',
		),
		'exif_lens'          =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'Lens',
			'editorMetadataIcon' => 'aspectRatio',
		),
		'exif_focal_length'  =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'Focal length',
			'editorMetadataIcon' => 'lineDashed',
		),
		'exif_shutter_speed' =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'Shutter speed',
			'editorMetadataIcon' => 'seen',
		),
		'exif_aperture'      =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'Aperture',
			'editorMetadataIcon' => 'plusCircle',
		),
		'exif_iso'           =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'ISO',
			'editorMetadataIcon' => 'chartBar',
		),
		'exif_date'          =>
		array(
			'type'               => 'string',
			'default'            => '',
			'editorLabel'        => 'Date taken',
			'editorMetadataIcon' => 'postDate',
		),
		'exif'               =>
		array(
			'type'          => 'string',
			'default'       => '',
			'editorLabel'   => 'EXIF / extra',
			'editorControl' =>
			array(
				'kind' => 'textarea',
			),
			'editorStateKey' => 'exifString',
		),
		'image_licensing'    =>
		array(
			'type'    => 'string',
			'default' => 'none',
		),
	),
	'imageMetadataModal'           =>
	array(
		'description' => 'Tabs and field order for the live preview “Edit metadata” modal (settings editor). Field definitions live under `items`.',
		'tabs'        =>
		array(
			array(
				'name'      => 'content',
				'title'     => 'Content',
				'fieldKeys' => array( 'title', 'alt', 'caption' ),
			),
			array(
				'name'      => 'link',
				'title'     => 'Link & appearance',
				'fieldKeys' => array(
					'link',
					'halign',
					'valign',
					'focal_x',
					'focal_y',
					'togglelightbox',
					'hide_title',
				),
			),
			array(
				'name'      => 'filters',
				'title'     => 'Filters',
				'fieldKeys' => array(
					'filters',
				),
			),
			array(
				'name'      => 'video',
				'title'     => 'Video',
				'fieldKeys' => array(
					'video_url',
					'video_thumbnail',
					'autoplay_thumbnail',
					'autoplay_lightbox',
					'loop_video',
				),
			),
			array(
				'name'      => 'exif',
				'title'     => 'EXIF',
				'fieldKeys' => array(
					'exif_camera',
					'exif_lens',
					'exif_focal_length',
					'exif_shutter_speed',
					'exif_aperture',
					'exif_iso',
					'exif_date',
				),
			),
		),
	),
	'editorNavigation'             =>
	array(
		'categories'  =>
		array(
			0  =>
			array(
				'name'        => 'gallery',
				'title'       => 'Gallery & layout',
				'description' => 'Gallery type, dimensions, shuffle, grid layout, responsive columns — and all Slider-type options when the gallery is a slider (same placement as the legacy General tab).',
				'groups'      =>
				array(
					0 => 'general',
					1 => 'slider',
					2 => 'layout',
					3 => 'responsive',
				),
			),
			1  =>
			array(
				'name'        => 'performance',
				'title'       => 'Performance',
				'description' => 'Loading strategy and performance-related options.',
				'groups'      =>
				array(
					0 => 'performance',
				),
			),
			2  =>
			array(
				'name'        => 'appearance',
				'title'       => 'Appearance',
				'description' => 'Captions, loading animations, and surface styling.',
				'groups'      =>
				array(
					0 => 'captions',
					1 => 'style',
					2 => 'loadingEffects',
				),
			),
			3  =>
			array(
				'name'        => 'hover',
				'title'       => 'Hover',
				'description' => 'Hover effects and cursor behavior (more controls later).',
				'groups'      =>
				array(
					0 => 'hover',
				),
				'auxiliaryPanel' =>
				array(
					'kind'        => 'formField',
					'groupedPath' => 'hover.effect',
				),
			),
			4  =>
			array(
				'name'        => 'lightbox',
				'title'       => 'Lightbox',
				'description' => 'Flow: how images open → title/caption in the lightbox → keyboard/touch/wheel → fullscreen & toolbar buttons → slide controls → transitions → show-all / thumbnail strip → advanced styling.',
				'groups'      =>
				array(
					0 => 'lightbox',
				),
			),
			5  =>
			array(
				'name'        => 'playback',
				'title'       => 'Slideshow',
				'description' => 'Slideshow timing when that mode is enabled (separate from per-gallery slider layout, which lives under Gallery & layout).',
				'groups'      =>
				array(
					0 => 'slideshow',
				),
			),
			6  =>
			array(
				'name'        => 'video',
				'title'       => 'Video',
				'description' => 'Video playback, icons, and in-gallery preview. Shown when the gallery type is Video.',
				'groups'      =>
				array(
					0 => 'video',
				),
				'visibleWhen' =>
				array(
					'path' => 'general.type',
					'eq'   => 'video',
				),
			),
			7  =>
			array(
				'name'        => 'social',
				'title'       => 'Enable social sharing',
				'description' => 'Show a bar of sharing buttons on each image and configure networks.',
				'groups'      =>
				array(
					0 => 'social',
				),
			),
			8  =>
			array(
				'name'        => 'interaction',
				'title'       => 'Interaction',
				'description' => 'Instagram sync, comments, deeplinks, and zoom.',
				'groups'      =>
				array(
					0 => 'deeplink',
					1 => 'instagram',
					2 => 'comments',
					3 => 'zoom',
				),
			),
			9  =>
			array(
				'name'        => 'filters',
				'title'       => 'Filters',
				'description' => 'Front-end gallery filters and how visitors narrow the visible images.',
				'groups'      =>
				array(
					0 => 'filters',
				),
			),
			10 =>
			array(
				'name'        => 'pagination',
				'title'       => 'Pagination',
				'description' => 'Paging, load more, infinite scroll, and pagination styling.',
				'groups'      =>
				array(
					0 => 'pagination',
				),
			),
			11 =>
			array(
				'name'        => 'privacy',
				'title'       => 'Photo metadata',
				'description' => 'EXIF and camera metadata in the lightbox (Modula EXIF extension).',
				'groups'      =>
				array(
					0 => 'exif',
				),
			),
			12 =>
			array(
				'name'        => 'imageLicensing',
				'title'       => 'Image licensing',
				'description' => 'Creative Commons / public domain license for this gallery and where it is shown.',
				'groups'      =>
				array(
					0 => 'licensing',
				),
				'auxiliaryPanel' =>
				array(
					'kind'        => 'formField',
					'groupedPath' => 'licensing.imageLicensing',
				),
			),
			13 =>
			array(
				'name'        => 'imageGuardian',
				'title'       => 'Image Guardian',
				'description' => 'Password protection, image protection, and watermarking.',
				'groups'      =>
				array(
					0 => 'passwordProtect',
					1 => 'protection',
					2 => 'watermark',
				),
			),
			14 =>
			array(
				'name'        => 'download',
				'title'       => 'Download',
				'description' => 'Visitor download controls and download button behavior.',
				'groups'      =>
				array(
					0 => 'download',
				),
			),
			15 =>
			array(
				'name'        => 'proofing',
				'title'       => 'Image proofing',
				'description' => 'Let clients select images, limits, and notices for approval workflows.',
				'groups'      =>
				array(
					0 => 'proofing',
				),
			),
			16 =>
			array(
				'name'        => 'custom',
				'title'       => 'Customizations',
				'description' => 'Custom CSS and editor preferences.',
				'groups'      =>
				array(
					0 => 'customizations',
				),
			),
		),
		'groupLabels' =>
		array(
			'general'         => 'General',
			'layout'          => 'Layout',
			'responsive'      => 'Responsive',
			'performance'     => 'Performance',
			'captions'        => 'Captions & titles',
			'hover'           => 'Hover',
			'style'           => 'Style',
			'loadingEffects'  => 'Loading effects',
			'lightbox'        => 'Lightbox',
			'slider'          => 'Slider',
			'video'           => 'Video',
			'slideshow'       => 'Slideshow',
			'social'          => 'Enable social sharing',
			'filters'         => 'Filters',
			'pagination'      => 'Pagination',
			'deeplink'        => 'Deeplink',
			'passwordProtect' => 'Password',
			'protection'      => 'Protection',
			'download'        => 'Download',
			'zoom'            => 'Zoom',
			'watermark'       => 'Watermark',
			'exif'            => 'Photo metadata',
			'licensing'       => 'Image licensing',
			'comments'        => 'Comments',
			'proofing'        => 'Image proofing',
			'instagram'       => 'Instagram',
			'customizations'  => 'Customizations',
		),
	),
	'flatToGroupedMappingNote'     => 'Full mapping: Modula\\\\V2\\\\Settings\\\\Field_Registry::get_flat_to_grouped_mapping(). Adapter delegates to Field_Registry.',
	'flatToGroupedMappingExamples' =>
	array(
		'grid_type'             =>
		array(
			'group' => 'layout',
			'key'   => 'gridType',
			'type'  => 'string',
		),
		'uniform_grid_tile_aspect' =>
		array(
			'group' => 'layout',
			'key'   => 'uniformGridTileAspect',
			'type'  => 'string',
		),
		'uniform_grid_tile_aspect_custom' =>
		array(
			'group' => 'layout',
			'key'   => 'uniformGridTileAspectCustom',
			'type'  => 'object',
		),
		'grid_row_height'       =>
		array(
			'group' => 'layout',
			'key'   => 'gridRowHeight',
			'type'  => 'number',
		),
		'grid_justify_last_row' =>
		array(
			'group' => 'layout',
			'key'   => 'gridJustifyLastRow',
			'type'  => 'string',
		),
		'grid_image_dimensions' =>
		array(
			'group' => 'layout',
			'key'   => 'gridImageDimensions',
			'type'  => 'object',
		),
		'grid_image_crop'       =>
		array(
			'group' => 'layout',
			'key'   => 'gridImageCrop',
			'type'  => 'boolean',
		),
		'gutter'                =>
		array(
			'group' => 'layout',
			'key'   => 'gutter',
			'type'  => 'number',
		),
		'tablet_gutter'         =>
		array(
			'group' => 'layout',
			'key'   => 'tabletGutter',
			'type'  => 'number',
		),
		'mobile_gutter'         =>
		array(
			'group' => 'layout',
			'key'   => 'mobileGutter',
			'type'  => 'number',
		),
		'height'                =>
		array(
			'group' => 'general',
			'key'   => 'height',
			'type'  => 'array',
		),
		'show_navigation'       =>
		array(
			'group' => 'lightbox',
			'key'   => 'showNavigation',
			'type'  => 'boolean',
		),
		'upload_position'       =>
		array(
			'group' => 'general',
			'key'   => 'uploadPosition',
			'type'  => 'string',
		),
		'hide_title'            =>
		array(
			'group' => 'captions',
			'key'   => 'hideTitle',
			'type'  => 'boolean',
		),
		'titleColor'            =>
		array(
			'group' => 'captions',
			'key'   => 'titleColor',
			'type'  => 'string',
		),
		'enableSocial'          =>
		array(
			'group' => 'social',
			'key'   => 'enableSocial',
			'type'  => 'boolean',
		),
	),
);
