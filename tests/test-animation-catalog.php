<?php
/**
 * CLI tests: the animation catalog (`Modula\V2\Motion\Animation_Catalog`) is
 * the one source of the hover builder primitives, presets and Motion menus.
 *
 * Data checks only, no animation output: the settings schema enums and the
 * hover builder policy use the catalog's ids, stored preset builders still
 * fingerprint to their ids, the Lite locks follow the catalog's Pro flags,
 * and every curated Motion menu id exists in the catalog.
 *
 * php tests/test-animation-catalog.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_animation_catalog_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_animation_catalog_assert_same( $expected, $actual, $msg ) {
	global $modula_animation_catalog_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_animation_catalog_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

/**
 * Stored settings name the shipped ids, so none may go, be renamed or move
 * past another; a new catalog entry may join anywhere without editing this
 * test (adding an animation is a catalog-only change).
 *
 * @param array<int,string> $shipped Shipped values, in order.
 * @param array<int,string> $actual  Current values.
 * @param string            $msg     Label.
 * @return void
 */
function modula_animation_catalog_assert_keeps( array $shipped, array $actual, $msg ) {
	modula_animation_catalog_assert_same( $shipped, array_values( array_intersect( $actual, $shipped ) ), $msg );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// Lite: no Compatible Pro.
function modula_is_compatible_pro() {
	return false;
}

require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-motion-settings.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-hover-builder-policy.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-settings-schema-exporter.php';

use Modula\V2\Abilities\Hover_Builder_Policy;
use Modula\V2\Motion\Animation_Catalog;
use Modula\V2\Settings\Settings_Schema_Exporter;

$modula_catalog  = Animation_Catalog::data();
$modula_document = require dirname( __DIR__ ) . '/includes/v2/settings/data/settings-v2-document.php';
$modula_builder  = $modula_document['settings']['hover']['builder']['properties'];
$modula_presets  = Animation_Catalog::presets( 'hover' );

// --- Primitives: one definition each, and the schema enums come from them. ---

foreach ( $modula_catalog['primitives'] as $modula_kind => $modula_definition ) {
	$modula_ids = Animation_Catalog::primitive_ids( $modula_kind );
	modula_animation_catalog_assert_same( array_values( array_unique( $modula_ids ) ), $modula_ids, "{$modula_kind} primitive ids are unique" );
	/*
	 * Entrance motions also carry their look as data (`tracks`), for the
	 * runtime to interpret; card treatments say whether they follow the pointer.
	 */
	$modula_primitive_keys = array( 'id', 'label', 'triggers', 'scalesWithSpeed', 'galleryTypes', 'pro' );
	if ( 'entrance' === $modula_kind ) {
		$modula_primitive_keys[] = 'tracks';
	}
	if ( 'card' === $modula_kind ) {
		$modula_primitive_keys[] = 'followsPointer';
	}
	foreach ( $modula_definition['items'] as $modula_primitive ) {
		modula_animation_catalog_assert_same(
			$modula_primitive_keys,
			array_keys( $modula_primitive ),
			"{$modula_kind} primitive {$modula_primitive['id']} declares id, label, trigger, speed scaling, gallery types and Pro flag"
		);
	}
	foreach ( $modula_definition['builderFields'] as $modula_field ) {
		modula_animation_catalog_assert_same( $modula_ids, $modula_builder[ $modula_field ]['enum'], "schema enum of hover.builder.{$modula_field} equals the catalog's {$modula_kind} ids" );
	}
}
modula_animation_catalog_assert_same( array( 'none', 'zoom', 'grayscale', 'lift', 'tilt', 'spotlight', 'pan' ), Animation_Catalog::builder_field_ids( 'cardTreatment' ), 'card treatments keep their stored ids and order, then the simple hover moves' );
modula_animation_catalog_assert_same(
	array( 'tilt', 'pan' ),
	array_column(
		array_filter(
			Animation_Catalog::primitives( 'card' ),
			static function ( array $card ): bool {
				return $card['followsPointer'];
			}
		),
		'id'
	),
	'Tilt and Pan follow the pointer'
);
modula_animation_catalog_assert_same( array( 'none', 'frame', 'diamond', 'corner-frame' ), Animation_Catalog::builder_field_ids( 'graphicElement' ), 'graphic elements keep their stored ids and order, then Corner frame' );
modula_animation_catalog_assert_same( array( 'none', 'fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'blur-in', 'scale' ), Animation_Catalog::builder_field_ids( 'titleEnter' ), 'layer animations keep their stored ids and order' );
modula_animation_catalog_assert_same( array(), Animation_Catalog::builder_field_ids( 'titleVisibility' ), 'a builder key no primitive kind owns has no catalog ids' );
modula_animation_catalog_assert_same( array(), Animation_Catalog::primitives( 'unknown' ), 'an unknown primitive kind is empty' );

// --- Presets: stored ids, built from catalog primitives. ---

modula_animation_catalog_assert_keeps(
	array( 'none', 'none-with-captions', 'balanced-reveal', 'portfolio-lift', 'center-hero', 'caption-spotlight', 'cinematic-dark', 'editorial-corner-left', 'editorial-corner-right', 'monochrome-frame', 'social-strip-bottom', 'product-card-clean', 'soft-zoom-stack', 'accessible-no-motion', 'captions', 'zoom', 'lift', 'tilt', 'spot', 'pan' ),
	array_keys( $modula_presets ),
	'hover presets keep their stored ids and menu order, then Captions only and the simple moves'
);
foreach ( array( 'captions', 'zoom', 'lift', 'tilt', 'spot', 'pan' ) as $modula_id ) {
	modula_animation_catalog_assert_same( false, $modula_presets[ $modula_id ]['pro'], "hover preset {$modula_id} is free: Motion recommends it" );
}
modula_animation_catalog_assert_same(
	array(
		'captions' => 'none',
		'zoom'     => 'zoom',
		'lift'     => 'lift',
		'tilt'     => 'tilt',
		'spot'     => 'spotlight',
		'pan'      => 'pan',
	),
	array_map(
		static function ( array $preset ): string {
			return $preset['composition']['builder']['cardTreatment'];
		},
		array_intersect_key( $modula_presets, array_flip( array( 'captions', 'zoom', 'lift', 'tilt', 'spot', 'pan' ) ) )
	),
	'each simple move plays its card treatment; Captions only plays none'
);
// A builder names its preset by matching it, so no two presets may play the same hover.
$modula_motion_presets = array();
foreach ( array_keys( $modula_presets ) as $modula_id ) {
	$modula_motion_presets[] = Hover_Builder_Policy::matching_motion_preset_id( $modula_presets[ $modula_id ]['composition']['builder'] );
}
modula_animation_catalog_assert_same( array_keys( $modula_presets ), $modula_motion_presets, 'every hover preset plays a hover of its own, Darken on hover aside' );
modula_animation_catalog_assert_keeps(
	array( 'none', 'rise', 'develop', 'sweep', 'darkroom', 'flip', 'drop', 'deal', 'aperture', 'curtain', 'letterbox' ),
	array_keys( Animation_Catalog::presets( 'entrance' ) ),
	'entrance presets keep None and the design\'s ten entrances, in menu order'
);
foreach ( $modula_catalog['presets'] as $modula_preset ) {
	// A hover preset also says whether its social icons stay inline when the gallery folds them on desktop.
	$modula_hover_keys = 'hover' === $modula_preset['kind'] ? array( 'inlineSocial' ) : array();
	modula_animation_catalog_assert_same(
		array_merge( array( 'id', 'kind', 'label', 'description', 'galleryTypes', 'pro' ), $modula_hover_keys, array( 'composition' ) ),
		array_keys( $modula_preset ),
		"{$modula_preset['kind']} preset {$modula_preset['id']} declares id, kind, label, description, gallery types, Pro flag, inline social (hover only) and composition"
	);
}
foreach ( $modula_presets as $modula_id => $modula_preset ) {
	foreach ( $modula_catalog['primitives'] as $modula_kind => $modula_definition ) {
		foreach ( $modula_definition['builderFields'] as $modula_field ) {
			modula_animation_catalog_assert_same(
				true,
				in_array( $modula_preset['composition']['builder'][ $modula_field ], Animation_Catalog::primitive_ids( $modula_kind ), true ),
				"preset {$modula_id} uses a catalog {$modula_kind} primitive for {$modula_field}"
			);
		}
	}
}

// --- Entrances: presets play catalog motions whose data the runtime can interpret. ---

$modula_motion_ids = Animation_Catalog::primitive_ids( 'entrance' );
foreach ( Animation_Catalog::presets( 'entrance' ) as $modula_id => $modula_preset ) {
	if ( 'none' === $modula_id ) {
		modula_animation_catalog_assert_same( array(), $modula_preset['composition'], 'entrance None plays nothing' );
		continue;
	}
	modula_animation_catalog_assert_same( true, in_array( $modula_preset['composition']['entrance'] ?? null, $modula_motion_ids, true ), "entrance preset {$modula_id} plays a catalog entrance motion" );
	modula_animation_catalog_assert_same( false, $modula_preset['pro'], "entrance preset {$modula_id} is free, as no lock source names it" );
}

/*
 * What playEntrance.js (apps/gallery-shared/motion) interprets: two targets,
 * timings over its item variables, keyframe values naming its per-item values.
 */
$modula_timing_names = array( 'base', 'index', 'row', 'col', 'distance' );
$modula_value_names  = array( 'dx', 'dy', 'scatter', 'fit', 'stack' );
$modula_track_keys   = array( 'target', 'keyframes', 'alternate', 'durationMs', 'delayMs', 'easing' );
foreach ( Animation_Catalog::primitives( 'entrance' ) as $modula_motion ) {
	$modula_label = "entrance motion {$modula_motion['id']}";
	modula_animation_catalog_assert_same( array( 'in-view' ), $modula_motion['triggers'], "{$modula_label} plays as an item enters view" );
	modula_animation_catalog_assert_same( true, array() !== $modula_motion['tracks'], "{$modula_label} animates something" );
	foreach ( $modula_motion['tracks'] as $modula_track ) {
		modula_animation_catalog_assert_same( array(), array_values( array_diff( array_keys( $modula_track ), $modula_track_keys ) ), "{$modula_label} tracks use only the interpreted keys" );
		modula_animation_catalog_assert_same( true, in_array( $modula_track['target'], array( 'tile', 'image' ), true ), "{$modula_label} animates the tile or its image" );
		foreach ( array( 'durationMs', 'delayMs' ) as $modula_timing ) {
			modula_animation_catalog_assert_same( array(), array_values( array_diff( array_keys( $modula_track[ $modula_timing ] ), $modula_timing_names ) ), "{$modula_label} {$modula_timing} sums known item variables" );
		}
		modula_animation_catalog_assert_same( true, ( $modula_track['durationMs']['base'] ?? 0 ) > 0, "{$modula_label} has a duration" );
		$modula_keyframe_sets = array( $modula_track['keyframes'] );
		if ( isset( $modula_track['alternate'] ) ) {
			modula_animation_catalog_assert_same( true, in_array( $modula_track['alternate']['by'], array( 'row', 'index' ), true ), "{$modula_label} alternates by row or item" );
			modula_animation_catalog_assert_same( count( $modula_track['keyframes'] ), count( $modula_track['alternate']['keyframes'] ), "{$modula_label} alternate keyframes match its keyframes" );
			$modula_keyframe_sets[] = $modula_track['alternate']['keyframes'];
		}
		foreach ( $modula_keyframe_sets as $modula_keyframes ) {
			modula_animation_catalog_assert_same( true, count( $modula_keyframes ) >= 2, "{$modula_label} has a start and an end keyframe" );
			$modula_json = (string) json_encode( $modula_keyframes );
			preg_match_all( '/\{(\w+)\}/', $modula_json, $modula_tokens );
			modula_animation_catalog_assert_same( array(), array_values( array_diff( $modula_tokens[1], $modula_value_names ) ), "{$modula_label} keyframes name only per-item values the runtime knows" );
		}
	}
}
modula_animation_catalog_assert_same(
	array(
		'slow'   => 1.4,
		'normal' => 1.0,
		'fast'   => 0.65,
	),
	Animation_Catalog::speeds(),
	'the Motion speeds scale entrances as the design does'
);
modula_animation_catalog_assert_same( array_keys( Animation_Catalog::speeds() ), $modula_document['settings']['motion']['speed']['enum'], 'motion.speed values are the catalog speeds' );

$modula_runtime = Animation_Catalog::runtime_data();
modula_animation_catalog_assert_same( array_keys( Animation_Catalog::presets( 'entrance' ) ), $modula_runtime['presetIds']['entrance'], 'the runtime resolves entrance choices against the catalog presets' );
modula_animation_catalog_assert_same( array_keys( $modula_presets ), $modula_runtime['presetIds']['hover'], 'the runtime resolves hover choices against the catalog presets' );
modula_animation_catalog_assert_same( $modula_catalog['menus']['entrance']['recommended'], $modula_runtime['recommended']['entrance'], 'the runtime recommends the catalog\'s entrances' );
modula_animation_catalog_assert_same( array_slice( $modula_runtime['presetIds']['entrance'], 1 ), array_keys( $modula_runtime['entrances'] ), 'the runtime has the tracks of every animated entrance preset, and none for None' );
modula_animation_catalog_assert_same( Animation_Catalog::primitives( 'entrance' )[0]['tracks'], $modula_runtime['entrances']['rise'], 'an entrance preset plays its motion\'s tracks' );
modula_animation_catalog_assert_same( Animation_Catalog::hover_builders(), $modula_runtime['hoverBuilders'], 'the runtime has the builder of every hover preset' );
modula_animation_catalog_assert_same( $modula_presets['zoom']['composition']['builder'], $modula_runtime['hoverBuilders']['zoom'], 'a hover preset plays its composition\'s builder' );
modula_animation_catalog_assert_same( Modula\V2\Motion\Motion_Settings::STORED_BUILDER_KEYS, $modula_runtime['storedBuilderKeys'], 'the runtime keeps the same stored builder keys as the visitor render' );
modula_animation_catalog_assert_same( array( 'tilt', 'pan' ), $modula_runtime['pointerCards'], 'the runtime follows the pointer for the card treatments that ask for it' );
modula_animation_catalog_assert_same( true, in_array( 'social-strip-bottom', $modula_runtime['inlineSocialHovers'], true ), 'Social strip keeps its social icons inline when the gallery folds them on desktop' );
modula_animation_catalog_assert_same( array(), array_values( array_diff( $modula_runtime['inlineSocialHovers'], array_keys( $modula_presets ) ) ), 'only hover presets keep their social icons inline' );
modula_animation_catalog_assert_same( false, strpos( (string) json_encode( $modula_runtime ), 'Rise' ), 'the runtime data carries no labels' );

// The committed runtime file is what the codegen writes today.
$modula_runtime_path = tempnam( sys_get_temp_dir(), 'modula-motion-runtime' );
Settings_Schema_Exporter::write_json_file( $modula_runtime, $modula_runtime_path );
modula_animation_catalog_assert_same(
	(string) file_get_contents( $modula_runtime_path ),
	(string) file_get_contents( dirname( __DIR__ ) . '/' . Settings_Schema_Exporter::MOTION_RUNTIME_RELATIVE ),
	Settings_Schema_Exporter::MOTION_RUNTIME_RELATIVE . ' is up to date (run npm run generate:settings-schemas)'
);
unlink( $modula_runtime_path );

// --- Hover builder policy: catalog ids, fingerprints and Lite locks. ---

foreach ( array_keys( $modula_presets ) as $modula_id ) {
	$modula_applied = Hover_Builder_Policy::applied_builder( $modula_id );
	modula_animation_catalog_assert_same( $modula_id, is_array( $modula_applied ) ? $modula_applied['sourcePresetId'] : null, "policy applies catalog preset {$modula_id}" );
	modula_animation_catalog_assert_same( $modula_id, Hover_Builder_Policy::matching_preset_id( $modula_presets[ $modula_id ]['composition']['builder'] ), "catalog preset {$modula_id} fingerprints to its id" );
}
modula_animation_catalog_assert_same( null, Hover_Builder_Policy::applied_builder( 'not-a-preset' ), 'an id outside the catalog applies nothing' );

/*
 * Stored builders as galleries saved them before the catalog (sanitized: ints,
 * '1' flags, sourcePresetId first), copied from earlier saves.
 */
$modula_stored_cinematic = array(
	'sourcePresetId'         => 'cinematic-dark',
	'cardTreatment'          => 'lift',
	'graphicElement'         => 'none',
	'graphicVisibility'      => 'on-hover',
	'dimOverlay'             => true,
	'titleEnter'             => 'blur-in',
	'captionEnter'           => 'slide-up',
	'socialEnter'            => 'slide-up',
	'titleVisibility'        => 'on-hover',
	'captionVisibility'      => 'on-hover',
	'socialVisibility'       => 'on-hover',
	'cardEnterDurationMs'    => 420,
	'cardEnterDelayMs'       => 50,
	'titleEnterDurationMs'   => 420,
	'captionEnterDurationMs' => 420,
	'socialEnterDurationMs'  => 420,
	'titleEnterDelayMs'      => 50,
	'captionEnterDelayMs'    => 50,
	'socialEnterDelayMs'     => 50,
	'titleEnterStaggerMs'    => 80,
	'captionEnterStaggerMs'  => 80,
	'socialEnterStaggerMs'   => 80,
	'slotPositions'          => array(
		'title'   => array(
			'x' => 50,
			'y' => 60,
		),
		'caption' => array(
			'x' => 50,
			'y' => 74,
		),
		'social'  => array(
			'x' => 50,
			'y' => 88,
		),
	),
);
modula_animation_catalog_assert_same( 'cinematic-dark', Hover_Builder_Policy::matching_preset_id( $modula_stored_cinematic ), 'a stored Cinematic dark builder still fingerprints to its id' );

$modula_stored_balanced = array(
	'sourcePresetId'         => 'balanced-reveal',
	'cardTreatment'          => 'zoom',
	'dimOverlay'             => '1',
	'titleEnter'             => 'fade',
	'captionEnter'           => 'fade',
	'socialEnter'            => 'fade',
	'cardEnterDurationMs'    => '280',
	'titleEnterDurationMs'   => 280,
	'captionEnterDurationMs' => 280,
	'socialEnterDurationMs'  => 280,
	'titleEnterStaggerMs'    => 40,
	'captionEnterStaggerMs'  => 40,
	'socialEnterStaggerMs'   => 40,
	'slotPositions'          => array(
		'title'   => array(
			'x' => '50',
			'y' => 24,
		),
		'caption' => array(
			'x' => 50,
			'y' => 36,
		),
		'social'  => array(
			'x' => 50,
			'y' => 78,
		),
	),
);
modula_animation_catalog_assert_same( 'balanced-reveal', Hover_Builder_Policy::matching_preset_id( $modula_stored_balanced ), 'a stored Balanced reveal builder with string numbers and omitted defaults still fingerprints to its id' );

$modula_customized                         = $modula_stored_cinematic;
$modula_customized['titleEnterDurationMs'] = 500;
modula_animation_catalog_assert_same( '', Hover_Builder_Policy::matching_preset_id( $modula_customized ), 'a customized builder matches no preset' );

modula_animation_catalog_assert_keeps(
	array( 'none', 'none-with-captions', 'balanced-reveal', 'portfolio-lift', 'center-hero', 'captions', 'zoom', 'lift', 'tilt', 'spot', 'pan' ),
	Hover_Builder_Policy::free_ids(),
	'Lite keeps the same five free presets, plus Captions only and the simple moves, from the catalog Pro flags'
);
modula_animation_catalog_assert_keeps(
	array( 'caption-spotlight', 'cinematic-dark', 'editorial-corner-left', 'editorial-corner-right', 'monochrome-frame', 'social-strip-bottom', 'product-card-clean', 'soft-zoom-stack', 'accessible-no-motion' ),
	Animation_Catalog::pro_preset_ids( 'hover' ),
	'the shipped Pro presets stay Pro'
);
modula_animation_catalog_assert_same( true, Hover_Builder_Policy::preset_available_in_editor( 'portfolio-lift' ), 'a free preset is available in Lite' );
modula_animation_catalog_assert_same( false, Hover_Builder_Policy::preset_available_in_editor( 'caption-spotlight' ), 'a Pro preset is locked in Lite' );

// Corner frame: the classic Terry effect as a Pro hover choice, on every gallery type.
$modula_corner_frame = $modula_presets['corner-frame'];
modula_animation_catalog_assert_same( true, $modula_corner_frame['pro'], 'Corner frame is a Pro hover choice' );
modula_animation_catalog_assert_same( false, Hover_Builder_Policy::preset_available_in_editor( 'corner-frame' ), 'Corner frame is locked in Lite' );
modula_animation_catalog_assert_same( Animation_Catalog::ALL_TYPES, $modula_corner_frame['galleryTypes'], 'Corner frame is offered on every gallery type' );
modula_animation_catalog_assert_same(
	array( 'corner-frame', 'on-hover', 'none' ),
	array( $modula_corner_frame['composition']['builder']['graphicElement'], $modula_corner_frame['composition']['builder']['graphicVisibility'], $modula_corner_frame['composition']['builder']['cardTreatment'] ),
	'Corner frame draws its graphic on hover and leaves the image unscaled'
);
modula_animation_catalog_assert_same( true, $modula_corner_frame['composition']['builder']['dimOverlay'], 'Corner frame darkens on hover, so its frame takes the Dim color' );
$modula_corner_frame_slots = $modula_corner_frame['composition']['builder']['slotPositions'];
modula_animation_catalog_assert_same( true, $modula_corner_frame_slots['title']['x'] < 50 && $modula_corner_frame_slots['caption']['x'] < 50 && $modula_corner_frame_slots['title']['y'] < $modula_corner_frame_slots['caption']['y'] && $modula_corner_frame_slots['title']['y'] > 80, 'Corner frame puts the title, then the caption, at the bottom left' );
modula_animation_catalog_assert_same( true, $modula_corner_frame_slots['social']['x'] > 50, 'Corner frame puts the social icons on the right' );
modula_animation_catalog_assert_same(
	array( 'corner-frame' ),
	array_keys(
		array_filter(
			Animation_Catalog::hover_builders(),
			static function ( array $builder ): bool {
				return 'none' !== $builder['graphicElement'];
			}
		)
	),
	'no shipped preset gained a graphic: only Corner frame draws one'
);

// --- Curated Motion menus. ---

$modula_types = $modula_document['settings']['general']['type']['enum'];
foreach ( $modula_catalog['menus'] as $modula_kind => $modula_menu ) {
	$modula_kind_presets = Animation_Catalog::presets( $modula_kind );
	$modula_listed       = array();
	foreach ( $modula_menu['items'] as $modula_item ) {
		$modula_listed[] = $modula_item['id'];
		modula_animation_catalog_assert_same( true, is_string( $modula_item['label'] ) && '' !== $modula_item['label'], "{$modula_kind} menu entry {$modula_item['id']} has a short label" );
		if ( isset( $modula_item['pending'] ) ) {
			// Drop `pending` when the ticket adds the preset; the menu then shows it.
			modula_animation_catalog_assert_same( false, isset( $modula_kind_presets[ $modula_item['id'] ] ), "{$modula_kind} menu entry {$modula_item['id']} is still pending (ticket {$modula_item['pending']})" );
			continue;
		}
		modula_animation_catalog_assert_same( true, isset( $modula_kind_presets[ $modula_item['id'] ] ), "{$modula_kind} menu entry {$modula_item['id']} exists in the catalog" );
	}
	modula_animation_catalog_assert_same( array(), array_values( array_intersect( $modula_listed, $modula_menu['offMenu'] ) ), "{$modula_kind} menu and its off-menu list do not overlap" );
	$modula_unlisted = array_values( array_diff( array_keys( $modula_kind_presets ), $modula_listed, $modula_menu['offMenu'] ) );
	modula_animation_catalog_assert_same( array(), $modula_unlisted, "every {$modula_kind} preset is in the menu or listed off-menu, so none is dropped silently" );
	modula_animation_catalog_assert_same( array(), array_values( array_diff( $modula_menu['offMenu'], array_keys( $modula_kind_presets ) ) ), "every off-menu {$modula_kind} id exists in the catalog" );
	modula_animation_catalog_assert_same( array(), array_values( array_diff( $modula_menu['hiddenForTypes'], $modula_types ) ), "{$modula_kind} menu hides only for real gallery types" );
	modula_animation_catalog_assert_same( array(), array_values( array_diff( array_keys( $modula_menu['recommended'] ), $modula_types, array( Animation_Catalog::OTHER_TYPES ) ) ), "{$modula_kind} recommendations are keyed by real gallery types or others" );
	modula_animation_catalog_assert_same( true, isset( $modula_menu['recommended'][ Animation_Catalog::OTHER_TYPES ] ), "{$modula_kind} recommendations cover every other gallery type" );
	modula_animation_catalog_assert_same( array(), array_values( array_diff( $modula_menu['recommended'], $modula_listed ) ), "every recommended {$modula_kind} is a Motion menu entry" );
}

// The design's entries keep their ids, order and short labels; new entries may join.
$modula_design_hover_menu = array(
	'none'                   => 'None',
	'captions'               => 'Captions only',
	'zoom'                   => 'Zoom',
	'lift'                   => 'Lift',
	'tilt'                   => 'Tilt',
	'spot'                   => 'Spotlight',
	'pan'                    => 'Pan',
	'balanced-reveal'        => 'Balanced reveal',
	'center-hero'            => 'Center hero',
	'caption-spotlight'      => 'Caption spotlight',
	'cinematic-dark'         => 'Cinematic dark',
	'editorial-corner-left'  => 'Corner tag left',
	'editorial-corner-right' => 'Corner tag right',
	'monochrome-frame'       => 'Monochrome',
	'social-strip-bottom'    => 'Social strip',
	'product-card-clean'     => 'Product card',
);
modula_animation_catalog_assert_same(
	$modula_design_hover_menu,
	array_intersect_key( array_column( Animation_Catalog::menu( 'hover' ), 'label', 'id' ), $modula_design_hover_menu ),
	'the Hover menu lists None, Captions only, the simple moves and the existing presets in design order under their short labels'
);
modula_animation_catalog_assert_keeps(
	array( 'none-with-captions', 'portfolio-lift', 'soft-zoom-stack', 'accessible-no-motion' ),
	$modula_catalog['menus']['hover']['offMenu'],
	'the presets the design drops stay extra options, listed while stored'
);
$modula_design_entrance_menu = array(
	'none'      => 'None',
	'rise'      => 'Rise',
	'develop'   => 'Develop',
	'sweep'     => 'Sweep',
	'darkroom'  => 'Darkroom',
	'flip'      => 'Flip wave',
	'drop'      => 'Drop and develop',
	'deal'      => 'Deal the deck',
	'aperture'  => 'Aperture',
	'curtain'   => 'Curtain',
	'letterbox' => 'Letterbox',
);
modula_animation_catalog_assert_same(
	$modula_design_entrance_menu,
	array_intersect_key( array_column( Animation_Catalog::menu( 'entrance' ), 'label', 'id' ), $modula_design_entrance_menu ),
	'the Entrance menu lists None and the design\'s entrances under their short labels'
);
modula_animation_catalog_assert_same( array(), Animation_Catalog::menu( 'unknown' ), 'an unknown menu is empty' );
modula_animation_catalog_assert_same( true, Animation_Catalog::menu_hidden_for_type( 'hover', 'story' ), 'the Hover menu is hidden for Story' );
modula_animation_catalog_assert_same( true, Animation_Catalog::menu_hidden_for_type( 'hover', 'video' ), 'the Hover menu is hidden for Video' );
modula_animation_catalog_assert_same( false, Animation_Catalog::menu_hidden_for_type( 'hover', 'grid' ), 'the Hover menu shows for Masonry' );
modula_animation_catalog_assert_same( true, Animation_Catalog::supports_type( $modula_presets['center-hero'], 'polaroid' ), 'a preset for every gallery type supports Polaroid' );
modula_animation_catalog_assert_same( false, Animation_Catalog::supports_type( array( 'galleryTypes' => array( 'grid' ) ), 'polaroid' ), 'an entry limited to Masonry does not support Polaroid' );

// --- The editor's copy: generated module, labels translatable. ---

$modula_js_path = tempnam( sys_get_temp_dir(), 'modula-animation-catalog' );
Settings_Schema_Exporter::write_animation_catalog_js( $modula_catalog, $modula_js_path );
$modula_js = (string) file_get_contents( $modula_js_path );
unlink( $modula_js_path );
modula_animation_catalog_assert_same( true, false !== strpos( $modula_js, "label: __( \"Corner tag left\", 'modula-best-grid-gallery' )" ), 'menu labels export as translatable strings' );
modula_animation_catalog_assert_same( true, false !== strpos( $modula_js, "label: __( \"Zoom image\", 'modula-best-grid-gallery' )" ), 'primitive labels export as translatable strings' );
modula_animation_catalog_assert_same( true, false !== strpos( $modula_js, 'id: "cinematic-dark"' ), 'preset ids export as plain strings' );

if ( $modula_animation_catalog_failures > 0 ) {
	echo "\n{$modula_animation_catalog_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll animation catalog tests passed.\n";
