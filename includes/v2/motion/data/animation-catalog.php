<?php
/**
 * Animation catalog: the only definition of the hover builder's primitives,
 * its built-in presets and the curated Motion menus.
 *
 * PHP reads it through Modula\V2\Motion\Animation_Catalog (settings schema
 * enums, sanitizer, hover builder policy and Lite locks, frontend item
 * classes). The editor reads the generated
 * apps/gallery-editor/generated/modula-animation-catalog.js; regenerate it with
 * `npm run generate:settings-schemas`. Labels and descriptions are exported as
 * translatable strings.
 *
 * - primitives: building blocks per kind. `builderFields` names the
 *   `hover.builder` keys that store an id of that kind, so their schema enums
 *   come from here. The runtime turns an id into a class
 *   (`modula-hover-card--{id}`, `modula-hover-enter--{layer}--{id}`, …) that
 *   _hover-v2.scss and the builder preview stylesheet style.
 * - presets: named compositions in the builder's own format. `composition`
 *   holds what applying the preset writes: `builder` is `hover.builder`
 *   (without `sourcePresetId`), `hover` the overlay keys beside it. Order is
 *   the builder's preset menu order. Stored `sourcePresetId` values are these
 *   ids, so an id never changes. Stored `motion.entrance` / `motion.hover`
 *   values are these ids too; entrance `none` has an empty composition.
 * - menus: the curated Motion menus. An item with `pending` is a planned
 *   preset (the value names the ticket that adds it); the menu skips it until
 *   the preset exists, and its `pending` key goes when it lands.
 *   `recommended` maps a gallery type (`others`: every type not listed) to
 *   the preset `motion.{kind} = auto` plays for it; Motion_Settings::resolve()
 *   reads it. A pending id there resolves to `custom` until it lands.
 *
 * @package Modula
 */

use Modula\V2\Motion\Animation_Catalog;

defined( 'ABSPATH' ) || exit;

$modula_hover_primitive = static function ( string $id, string $label, bool $scales_with_speed ): array {
	return array(
		'id'              => $id,
		'label'           => $label,
		'triggers'        => array( 'hover' ),
		'scalesWithSpeed' => $scales_with_speed,
		'galleryTypes'    => Animation_Catalog::ALL_TYPES,
		'pro'             => false,
	);
};

/*
 * Every built-in preset times the tile and the three layers alike: one
 * duration, one base delay, one stagger.
 */
$modula_preset_timing = static function ( int $duration_ms, int $delay_ms, int $stagger_ms ): array {
	return array(
		'cardEnterDurationMs'    => $duration_ms,
		'cardEnterDelayMs'       => $delay_ms,
		'titleEnterDurationMs'   => $duration_ms,
		'captionEnterDurationMs' => $duration_ms,
		'socialEnterDurationMs'  => $duration_ms,
		'titleEnterDelayMs'      => $delay_ms,
		'captionEnterDelayMs'    => $delay_ms,
		'socialEnterDelayMs'     => $delay_ms,
		'titleEnterStaggerMs'    => $stagger_ms,
		'captionEnterStaggerMs'  => $stagger_ms,
		'socialEnterStaggerMs'   => $stagger_ms,
	);
};

$modula_preset_slots = static function ( int $title_x, int $title_y, int $caption_x, int $caption_y, int $social_x, int $social_y ): array {
	return array(
		'title'   => array(
			'x' => $title_x,
			'y' => $title_y,
		),
		'caption' => array(
			'x' => $caption_x,
			'y' => $caption_y,
		),
		'social'  => array(
			'x' => $social_x,
			'y' => $social_y,
		),
	);
};

/*
 * A hover preset. `$look` holds cardTreatment, dimOverlay, the three
 * *Enter ids and one `visibility` for the three layers.
 */
$modula_hover_preset = static function ( string $id, string $label, string $description, bool $pro, array $look, array $timing, array $slots, string $hover_color, int $hover_opacity ): array {
	return array(
		'id'           => $id,
		'kind'         => 'hover',
		'label'        => $label,
		'description'  => $description,
		'galleryTypes' => Animation_Catalog::ALL_TYPES,
		'pro'          => $pro,
		'composition'  => array(
			'builder' => array_merge(
				array(
					'cardTreatment'     => $look['cardTreatment'],
					'graphicElement'    => 'none',
					'graphicVisibility' => 'on-hover',
					'dimOverlay'        => $look['dimOverlay'],
					'titleEnter'        => $look['titleEnter'],
					'captionEnter'      => $look['captionEnter'],
					'socialEnter'       => $look['socialEnter'],
					'titleVisibility'   => $look['visibility'],
					'captionVisibility' => $look['visibility'],
					'socialVisibility'  => $look['visibility'],
				),
				$timing,
				array( 'slotPositions' => $slots )
			),
			'hover'   => array(
				'hoverColor'   => $hover_color,
				'hoverOpacity' => $hover_opacity,
			),
		),
	);
};

return array(
	'primitives' => array(
		'card'    => array(
			'builderFields' => array( 'cardTreatment' ),
			'items'         => array(
				$modula_hover_primitive( 'none', 'None', false ),
				$modula_hover_primitive( 'zoom', 'Zoom image', true ),
				$modula_hover_primitive( 'grayscale', 'Grayscale', true ),
				$modula_hover_primitive( 'lift', 'Lift', true ),
			),
		),
		// Frame and diamond fade in on a fixed 220ms, outside the builder timings.
		'graphic' => array(
			'builderFields' => array( 'graphicElement' ),
			'items'         => array(
				$modula_hover_primitive( 'none', 'None', false ),
				$modula_hover_primitive( 'frame', 'Frame', false ),
				$modula_hover_primitive( 'diamond', 'Diamond', false ),
			),
		),
		'layer'   => array(
			'builderFields' => array( 'titleEnter', 'captionEnter', 'socialEnter' ),
			'items'         => array(
				$modula_hover_primitive( 'none', 'None', false ),
				$modula_hover_primitive( 'fade', 'Fade in', true ),
				$modula_hover_primitive( 'slide-up', 'Slide up', true ),
				$modula_hover_primitive( 'slide-down', 'Slide down', true ),
				$modula_hover_primitive( 'slide-left', 'Slide left', true ),
				$modula_hover_primitive( 'slide-right', 'Slide right', true ),
				$modula_hover_primitive( 'blur-in', 'Blur in', true ),
				$modula_hover_primitive( 'scale', 'Scale in', true ),
			),
		),
	),
	'presets'    => array(
		$modula_hover_preset(
			'none',
			'None',
			'Pure photos only: no hover motion, overlay, or on-image title, caption, or social icons.',
			false,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => false,
				'titleEnter'    => 'none',
				'captionEnter'  => 'none',
				'socialEnter'   => 'none',
				'visibility'    => 'hidden',
			),
			$modula_preset_timing( 180, 0, 0 ),
			$modula_preset_slots( 50, 18, 50, 50, 50, 82 ),
			'rgba(0,0,0,0)',
			0
		),
		$modula_hover_preset(
			'none-with-captions',
			'None - with captions',
			'No hover effects, but title, caption, and social stay visible on the image.',
			false,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => false,
				'titleEnter'    => 'none',
				'captionEnter'  => 'none',
				'socialEnter'   => 'none',
				'visibility'    => 'always',
			),
			$modula_preset_timing( 180, 0, 0 ),
			$modula_preset_slots( 50, 18, 50, 30, 50, 82 ),
			'rgba(0,0,0,0)',
			0
		),
		$modula_hover_preset(
			'balanced-reveal',
			'Balanced reveal',
			'General-purpose hover: soft zoom, readable overlay, all content revealed without drama.',
			false,
			array(
				'cardTreatment' => 'zoom',
				'dimOverlay'    => true,
				'titleEnter'    => 'fade',
				'captionEnter'  => 'fade',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 280, 0, 40 ),
			$modula_preset_slots( 50, 24, 50, 36, 50, 78 ),
			'rgba(17,17,17,.46)',
			46
		),
		$modula_hover_preset(
			'portfolio-lift',
			'Portfolio lift',
			'A polished portfolio card with a small lift and upward content entrance.',
			false,
			array(
				'cardTreatment' => 'lift',
				'dimOverlay'    => true,
				'titleEnter'    => 'slide-up',
				'captionEnter'  => 'slide-up',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 320, 25, 55 ),
			$modula_preset_slots( 50, 22, 50, 34, 50, 76 ),
			'rgba(15,23,42,.54)',
			54
		),
		$modula_hover_preset(
			'center-hero',
			'Center hero',
			'Hero-style hover with centered copy, stronger title emphasis, and balanced timing.',
			false,
			array(
				'cardTreatment' => 'zoom',
				'dimOverlay'    => true,
				'titleEnter'    => 'scale',
				'captionEnter'  => 'fade',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 360, 20, 60 ),
			$modula_preset_slots( 50, 40, 50, 54, 50, 70 ),
			'rgba(31,41,55,.52)',
			52
		),
		$modula_hover_preset(
			'caption-spotlight',
			'Caption spotlight',
			'For storytelling galleries where the caption is the main content layer.',
			true,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => true,
				'titleEnter'    => 'blur-in',
				'captionEnter'  => 'slide-up',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 340, 40, 70 ),
			$modula_preset_slots( 50, 56, 50, 70, 50, 86 ),
			'rgba(17,24,39,.64)',
			64
		),
		$modula_hover_preset(
			'cinematic-dark',
			'Cinematic dark',
			'Darker, slower, dramatic reveal for large photography tiles.',
			true,
			array(
				'cardTreatment' => 'lift',
				'dimOverlay'    => true,
				'titleEnter'    => 'blur-in',
				'captionEnter'  => 'slide-up',
				'socialEnter'   => 'slide-up',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 420, 50, 80 ),
			$modula_preset_slots( 50, 60, 50, 74, 50, 88 ),
			'rgba(2,6,23,.72)',
			72
		),
		$modula_hover_preset(
			'editorial-corner-left',
			'Editorial corner left',
			'Magazine-like top-left stack: copy reveals together on hover.',
			true,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => true,
				'titleEnter'    => 'slide-right',
				'captionEnter'  => 'slide-right',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 280, 10, 35 ),
			$modula_preset_slots( 12, 16, 12, 30, 12, 46 ),
			'rgba(16,24,39,.3)',
			30
		),
		$modula_hover_preset(
			'editorial-corner-right',
			'Editorial corner right',
			'Clean top-right editorial layout: stacked copy reveals on hover.',
			true,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => true,
				'titleEnter'    => 'slide-left',
				'captionEnter'  => 'slide-left',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 280, 10, 35 ),
			$modula_preset_slots( 88, 16, 88, 30, 88, 46 ),
			'rgba(15,23,42,.34)',
			34
		),
		$modula_hover_preset(
			'monochrome-frame',
			'Monochrome',
			'Grayscale editorial hover with compact stacked content.',
			true,
			array(
				'cardTreatment' => 'grayscale',
				'dimOverlay'    => true,
				'titleEnter'    => 'slide-up',
				'captionEnter'  => 'slide-up',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 300, 15, 45 ),
			$modula_preset_slots( 50, 24, 50, 42, 50, 62 ),
			'rgba(15,17,21,.36)',
			36
		),
		$modula_hover_preset(
			'social-strip-bottom',
			'Social strip bottom',
			'Keeps social actions predictable at the bottom while text enters above.',
			true,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => true,
				'titleEnter'    => 'slide-down',
				'captionEnter'  => 'slide-right',
				'socialEnter'   => 'slide-up',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 300, 25, 55 ),
			$modula_preset_slots( 50, 20, 50, 36, 50, 88 ),
			'rgba(11,18,32,.56)',
			56
		),
		$modula_hover_preset(
			'product-card-clean',
			'Product card clean',
			'A restrained product/gallery hover: no tile motion, low overlay, bottom-stacked content.',
			true,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => true,
				'titleEnter'    => 'fade',
				'captionEnter'  => 'slide-up',
				'socialEnter'   => 'fade',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 240, 0, 25 ),
			$modula_preset_slots( 50, 70, 50, 82, 50, 92 ),
			'rgba(0,0,0,.24)',
			24
		),
		$modula_hover_preset(
			'soft-zoom-stack',
			'Soft zoom stack',
			'Friendly modern preset with soft zoom and bottom stacked metadata.',
			true,
			array(
				'cardTreatment' => 'zoom',
				'dimOverlay'    => true,
				'titleEnter'    => 'blur-in',
				'captionEnter'  => 'slide-up',
				'socialEnter'   => 'slide-up',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 350, 35, 65 ),
			$modula_preset_slots( 50, 60, 50, 72, 50, 84 ),
			'rgba(15,23,42,.6)',
			60
		),
		$modula_hover_preset(
			'accessible-no-motion',
			'Accessible no motion',
			'No animation preset: content appears on hover without movement or scaling.',
			true,
			array(
				'cardTreatment' => 'none',
				'dimOverlay'    => true,
				'titleEnter'    => 'none',
				'captionEnter'  => 'none',
				'socialEnter'   => 'none',
				'visibility'    => 'on-hover',
			),
			$modula_preset_timing( 180, 0, 0 ),
			$modula_preset_slots( 50, 64, 50, 76, 50, 88 ),
			'rgba(0,0,0,.42)',
			42
		),
		// Images just appear. Galleries without a loading effect keep this.
		array(
			'id'           => 'none',
			'kind'         => 'entrance',
			'label'        => 'None',
			'description'  => 'Images appear without an entrance animation.',
			'galleryTypes' => Animation_Catalog::ALL_TYPES,
			'pro'          => false,
			'composition'  => array(),
		),
	),
	/*
	 * The Motion tab menus, in the design's order. Labels are the design's
	 * short names; stored ids stay as they are. `offMenu` lists the presets the
	 * design drops by name: they stay in the catalog so stored galleries keep
	 * them, until the simple hover moves decide whether they stay extra
	 * options or map to their closest entry.
	 */
	'menus'      => array(
		'hover'    => array(
			'hiddenForTypes' => array( 'story', 'slider', 'video' ),
			'items'          => array(
				array(
					'id'    => 'none',
					'label' => 'None',
				),
				array(
					'id'      => 'captions',
					'label'   => 'Captions only',
					'pending' => '05',
				),
				array(
					'id'      => 'zoom',
					'label'   => 'Zoom',
					'pending' => '05',
				),
				array(
					'id'      => 'lift',
					'label'   => 'Lift',
					'pending' => '05',
				),
				array(
					'id'      => 'tilt',
					'label'   => 'Tilt',
					'pending' => '05',
				),
				array(
					'id'      => 'spot',
					'label'   => 'Spotlight',
					'pending' => '05',
				),
				array(
					'id'      => 'pan',
					'label'   => 'Pan',
					'pending' => '05',
				),
				array(
					'id'    => 'balanced-reveal',
					'label' => 'Balanced reveal',
				),
				array(
					'id'    => 'center-hero',
					'label' => 'Center hero',
				),
				array(
					'id'    => 'caption-spotlight',
					'label' => 'Caption spotlight',
				),
				array(
					'id'    => 'cinematic-dark',
					'label' => 'Cinematic dark',
				),
				array(
					'id'    => 'editorial-corner-left',
					'label' => 'Corner tag left',
				),
				array(
					'id'    => 'editorial-corner-right',
					'label' => 'Corner tag right',
				),
				array(
					'id'    => 'monochrome-frame',
					'label' => 'Monochrome',
				),
				array(
					'id'    => 'social-strip-bottom',
					'label' => 'Social strip',
				),
				array(
					'id'    => 'product-card-clean',
					'label' => 'Product card',
				),
			),
			'offMenu'        => array( 'none-with-captions', 'portfolio-lift', 'soft-zoom-stack', 'accessible-no-motion' ),
			'recommended'    => array(
				'grid'                         => 'zoom',
				'justified-grid'               => 'zoom',
				'fit-grid'                     => 'spot',
				'uniform-grid'                 => 'tilt',
				'polaroid'                     => 'none',
				'story'                        => 'none',
				'slider'                       => 'none',
				'creative-gallery'             => 'lift',
				'bnb'                          => 'zoom',
				'custom-grid'                  => 'pan',
				'video'                        => 'none',
				'showcase'                     => 'none',
				'parallax-masonry'             => 'zoom',
				Animation_Catalog::OTHER_TYPES => 'zoom',
			),
		),
		'entrance' => array(
			'hiddenForTypes' => array(),
			'items'          => array(
				array(
					'id'    => 'none',
					'label' => 'None',
				),
				array(
					'id'      => 'rise',
					'label'   => 'Rise',
					'pending' => '04',
				),
				array(
					'id'      => 'develop',
					'label'   => 'Develop',
					'pending' => '04',
				),
				array(
					'id'      => 'sweep',
					'label'   => 'Sweep',
					'pending' => '04',
				),
				array(
					'id'      => 'darkroom',
					'label'   => 'Darkroom',
					'pending' => '04',
				),
				array(
					'id'      => 'flip',
					'label'   => 'Flip wave',
					'pending' => '04',
				),
				array(
					'id'      => 'drop',
					'label'   => 'Drop and develop',
					'pending' => '04',
				),
				array(
					'id'      => 'deal',
					'label'   => 'Deal the deck',
					'pending' => '04',
				),
				array(
					'id'      => 'aperture',
					'label'   => 'Aperture',
					'pending' => '04',
				),
				array(
					'id'      => 'curtain',
					'label'   => 'Curtain',
					'pending' => '04',
				),
				array(
					'id'      => 'letterbox',
					'label'   => 'Letterbox',
					'pending' => '04',
				),
			),
			'offMenu'        => array(),
			'recommended'    => array(
				'grid'                         => 'develop',
				'justified-grid'               => 'sweep',
				'fit-grid'                     => 'darkroom',
				'uniform-grid'                 => 'flip',
				'polaroid'                     => 'drop',
				'story'                        => 'rise',
				'slider'                       => 'curtain',
				'creative-gallery'             => 'deal',
				'bnb'                          => 'curtain',
				'custom-grid'                  => 'aperture',
				'video'                        => 'letterbox',
				'showcase'                     => 'deal',
				'parallax-masonry'             => 'sweep',
				Animation_Catalog::OTHER_TYPES => 'rise',
			),
		),
	),
);
