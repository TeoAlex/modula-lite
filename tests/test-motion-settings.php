<?php
/**
 * CLI tests: the stored Motion settings (`motion.*`, Motion tab ticket 02).
 *
 * Seams: Sanitizer::sanitize_grouped() with the real v2 schema (save round
 * trip, unknown values, defaults, enums from the animation catalog),
 * Adapter::to_grouped() and Motion_Settings::with_existing_gallery_values()
 * (migration of galleries saved before the Motion settings),
 * Motion_Settings::resolve() (`auto` per gallery type),
 * Motion_Settings::with_hover_choice_from_builder_write() (a hover builder save keeps
 * the hover choice true) and Motion_Settings::played_hover_builder() (the
 * builder a hover choice plays, at the Motion speed). Data checks only, no
 * animation output.
 *
 * php tests/test-motion-settings.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_motion_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_motion_assert_same( $expected, $actual, $msg ) {
	global $modula_motion_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_motion_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

/**
 * Stored settings name the shipped values, so none may go or move past
 * another; a new catalog preset may join without editing this test.
 *
 * @param array<int,string> $shipped Shipped values, in order.
 * @param array<int,string> $actual  Current values.
 * @param string            $msg     Label.
 * @return void
 */
function modula_motion_assert_keeps( array $shipped, array $actual, $msg ) {
	modula_motion_assert_same( $shipped, array_values( array_intersect( $actual, $shipped ) ), $msg );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

// Minimal WordPress stubs: no filters registered, so the stock schema applies.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
function apply_filters( $hook, $value ) {
	return $value;
}

function sanitize_key( $key ) {
	return preg_replace( '/[^a-z0-9_\-]/', '', strtolower( (string) $key ) );
}

function sanitize_text_field( $value ) {
	return trim( preg_replace( '/\s+/', ' ', strip_tags( (string) $value ) ) );
}

function rest_sanitize_boolean( $value ) {
	return (bool) $value;
}

function absint( $value ) {
	return abs( (int) $value );
}

function wp_unslash( $value ) {
	return $value;
}

function __( $text ) {
	return $text;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

function modula_is_compatible_pro() {
	return false;
}

require dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-motion-settings.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-hover-builder-policy.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-settings-schema-document.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-registry.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-field-registry.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-watermark-scale.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-adapter.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-sanitizer.php';

use Modula\V2\Motion\Animation_Catalog;
use Modula\V2\Motion\Motion_Settings;
use Modula\V2\Settings\Registry;
use Modula\V2\Settings\Sanitizer;
use Modula\V2\Settings\Settings_Schema_Document;

/**
 * Saves `$motion` as the gallery's `motion` group and returns what is stored.
 *
 * @param array<string,mixed> $motion Raw `motion` group.
 * @return mixed
 */
function modula_motion_saved( array $motion ) {
	$saved = Sanitizer::sanitize_grouped( array( 'motion' => $motion ) );
	return $saved['motion'];
}

// --- Defaults: a gallery with no motion values gets the new-gallery defaults. ---

modula_motion_assert_same(
	array(
		'entrance'   => 'auto',
		'speed'      => 'normal',
		'hover'      => 'auto',
		'phones'     => true,
		'widen'      => true,
		'movePrints' => false,
	),
	modula_motion_saved( array() ),
	'a save without motion values stores the defaults: auto entrance and hover, normal speed, motion on phones, widen on, prints fixed'
);

// --- Allowed values: auto, the catalog's presets in catalog order, custom. ---

$modula_motion_schema = Registry::get_schema()['motion'];

modula_motion_assert_keeps(
	array( 'auto', 'none', 'rise', 'develop', 'sweep', 'darkroom', 'flip', 'drop', 'deal', 'aperture', 'curtain', 'letterbox', 'custom' ),
	$modula_motion_schema['entrance']['enum'],
	'entrance values keep auto, the shipped catalog entrances and custom'
);
modula_motion_assert_same(
	array_merge( array( 'auto' ), array_keys( Animation_Catalog::presets( 'entrance' ) ), array( 'custom' ) ),
	$modula_motion_schema['entrance']['enum'],
	'the entrance enum is generated from the catalog'
);
modula_motion_assert_keeps(
	array( 'auto', 'none', 'none-with-captions', 'balanced-reveal', 'portfolio-lift', 'center-hero', 'caption-spotlight', 'cinematic-dark', 'editorial-corner-left', 'editorial-corner-right', 'monochrome-frame', 'social-strip-bottom', 'product-card-clean', 'soft-zoom-stack', 'accessible-no-motion', 'captions', 'zoom', 'lift', 'tilt', 'spot', 'pan', 'custom' ),
	$modula_motion_schema['hover']['enum'],
	'hover values keep auto, every stored hover preset id, Captions only and the simple moves, and custom'
);
modula_motion_assert_same(
	array_merge( array( 'auto' ), array_keys( Animation_Catalog::presets( 'hover' ) ), array( 'custom' ) ),
	$modula_motion_schema['hover']['enum'],
	'the hover enum is generated from the catalog, so PHP and the generated JS schema cannot list different presets'
);
modula_motion_assert_same(
	array( 'caption-spotlight', 'cinematic-dark', 'editorial-corner-left', 'editorial-corner-right', 'monochrome-frame', 'social-strip-bottom', 'product-card-clean', 'soft-zoom-stack', 'accessible-no-motion', 'corner-frame' ),
	Settings_Schema_Document::get_settings_tree_raw()['motion']['hover']['proEnhancements']['base'],
	'Pro hover presets lock in Lite through proEnhancements, the same presets the builder locks'
);

// Every key is writable: the runtime plays them all.
foreach ( array_keys( $modula_motion_schema ) as $modula_motion_key ) {
	$modula_motion_read_only = Settings_Schema_Document::get_settings_tree_raw()['motion'][ $modula_motion_key ]['abilityReadOnly'] ?? false;
	modula_motion_assert_same( false, $modula_motion_read_only, "abilities can write motion.{$modula_motion_key}: the runtime plays it" );
}

// --- Save round trip: every allowed value is stored as sent. ---

$modula_motion_explicit = array(
	'entrance'   => 'none',
	'speed'      => 'fast',
	'hover'      => 'center-hero',
	'phones'     => false,
	'widen'      => false,
	'movePrints' => true,
);
modula_motion_assert_same( $modula_motion_explicit, modula_motion_saved( $modula_motion_explicit ), 'explicit motion values survive a save unchanged' );
modula_motion_assert_same( $modula_motion_explicit, modula_motion_saved( modula_motion_saved( $modula_motion_explicit ) ), 'a second save of stored values changes nothing' );
foreach ( array( 'custom', 'auto' ) as $modula_motion_choice ) {
	$modula_motion_saved = modula_motion_saved(
		array(
			'entrance' => $modula_motion_choice,
			'hover'    => $modula_motion_choice,
		)
	);
	modula_motion_assert_same( array( $modula_motion_choice, $modula_motion_choice ), array( $modula_motion_saved['entrance'], $modula_motion_saved['hover'] ), "{$modula_motion_choice} is stored for entrance and hover" );
}
foreach ( array( 'slow', 'normal', 'fast' ) as $modula_motion_speed ) {
	modula_motion_assert_same( $modula_motion_speed, modula_motion_saved( array( 'speed' => $modula_motion_speed ) )['speed'], "speed {$modula_motion_speed} is stored" );
}

// --- Unknown values fall back to the default instead of being stored. ---

$modula_motion_unknown = modula_motion_saved(
	array(
		'entrance' => 'warp',
		'speed'    => 'warp',
		'hover'    => 'spotlight',
		'extra'    => 'x',
	)
);
modula_motion_assert_same( 'auto', $modula_motion_unknown['entrance'], 'an entrance the catalog does not have is rejected' );
modula_motion_assert_same( 'normal', $modula_motion_unknown['speed'], 'an unknown speed is rejected' );
modula_motion_assert_same( 'auto', $modula_motion_unknown['hover'], 'a card treatment id is not a hover choice (Spotlight is stored as spot)' );
modula_motion_assert_same( 'zoom', modula_motion_saved( array( 'hover' => 'zoom' ) )['hover'], 'a simple move is stored' );
modula_motion_assert_same( false, array_key_exists( 'extra', $modula_motion_unknown ), 'an unknown motion key is dropped' );
modula_motion_assert_same( 'auto', modula_motion_saved( array( 'hover' => 'Center-Hero' ) )['hover'], 'hover ids match exactly, not case-insensitively' );

// --- auto: the design's per-layout recommendation, from the catalog. ---

$modula_motion_recommended = array(
	'grid'             => array( 'develop', 'zoom' ),
	'justified-grid'   => array( 'sweep', 'zoom' ),
	'fit-grid'         => array( 'darkroom', 'zoom' ),
	'uniform-grid'     => array( 'flip', 'tilt' ),
	'polaroid'         => array( 'drop', 'none' ),
	'story'            => array( 'rise', 'none' ),
	'slider'           => array( 'curtain', 'none' ),
	'creative-gallery' => array( 'deal', 'lift' ),
	'bnb'              => array( 'curtain', 'zoom' ),
	'custom-grid'      => array( 'aperture', 'pan' ),
	'video'            => array( 'letterbox', 'none' ),
	'showcase'         => array( 'deal', 'captions' ),
	'parallax-masonry' => array( 'sweep', 'zoom' ),
	'template'         => array( 'rise', 'zoom' ),
	'freeform'         => array( 'rise', 'zoom' ),
);
foreach ( $modula_motion_recommended as $modula_motion_type => $modula_motion_pair ) {
	modula_motion_assert_same(
		$modula_motion_pair,
		array( Animation_Catalog::recommended( 'entrance', $modula_motion_type ), Animation_Catalog::recommended( 'hover', $modula_motion_type ) ),
		"{$modula_motion_type} recommends {$modula_motion_pair[0]} / {$modula_motion_pair[1]} (the design's table)"
	);
}

modula_motion_assert_same( 'none', Motion_Settings::resolve( 'hover', 'auto', 'polaroid' ), 'auto hover on Polaroid plays None, which the catalog has' );
foreach ( $modula_motion_recommended as $modula_motion_type => $modula_motion_pair ) {
	modula_motion_assert_same( $modula_motion_pair[0], Motion_Settings::resolve( 'entrance', 'auto', $modula_motion_type ), "auto entrance on {$modula_motion_type} plays {$modula_motion_pair[0]}" );
	modula_motion_assert_same( $modula_motion_pair[1], Motion_Settings::resolve( 'hover', 'auto', $modula_motion_type ), "auto hover on {$modula_motion_type} plays {$modula_motion_pair[1]}" );
}
modula_motion_assert_same( 'rise', modula_motion_saved( array( 'entrance' => 'rise' ) )['entrance'], 'an explicit entrance is stored' );
modula_motion_assert_same( 'zoom', Motion_Settings::resolve( 'hover', 'auto', 'freeform' ), 'a type without its own row follows the others row' );
modula_motion_assert_same( 'center-hero', Motion_Settings::resolve( 'hover', 'center-hero', 'polaroid' ), 'an explicit hover is used as stored, whatever the gallery type' );
modula_motion_assert_same( 'none', Motion_Settings::resolve( 'entrance', 'none', 'grid' ), 'an explicit entrance is used as stored' );
modula_motion_assert_same( 'custom', Motion_Settings::resolve( 'hover', 'custom', 'polaroid' ), 'custom stays custom' );

// --- Migration: a gallery saved before the Motion settings keeps what it plays. ---

/*
 * A stored Cinematic dark builder as galleries saved it (sanitized ints, the
 * preset's own dim overlay), copied from an earlier save.
 */
$modula_motion_cinematic = array(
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

$modula_motion_with_effects = Motion_Settings::with_existing_gallery_values(
	array(
		'general'        => array( 'type' => 'justified-grid' ),
		'loadingEffects' => array(
			'enableScale' => true,
			'loadedScale' => 80,
			'inView'      => true,
		),
		'hover'          => array( 'builder' => $modula_motion_cinematic ),
	)
);
// Key order is not part of the contract: the sanitizer stores schema order.
$modula_motion_migrated = $modula_motion_with_effects['motion'];
ksort( $modula_motion_migrated );
modula_motion_assert_same(
	array(
		'entrance'   => 'custom',
		'hover'      => 'cinematic-dark',
		'movePrints' => false,
		'phones'     => true,
		'speed'      => 'normal',
		'widen'      => false,
	),
	$modula_motion_migrated,
	'a Justified gallery with a scale loading effect and Cinematic dark keeps them: custom entrance, the preset as hover, no widening it never had'
);
modula_motion_assert_same( $modula_motion_cinematic, $modula_motion_with_effects['hover']['builder'], 'the migration leaves the stored hover builder as it is' );

$modula_motion_rotate_value_only = Motion_Settings::with_existing_gallery_values(
	array( 'loadingEffects' => array( 'loadedRotate' => 15 ) )
);
modula_motion_assert_same( 'custom', $modula_motion_rotate_value_only['motion']['entrance'], 'a classic rotate value without its enable flag still counts as a loading effect' );

$modula_motion_plain = Motion_Settings::with_existing_gallery_values(
	array(
		'loadingEffects' => array(
			'enableScale' => false,
			'loadedScale' => 100,
			'inView'      => true,
		),
		'hover'          => array( 'builder' => array_merge( $modula_motion_cinematic, array( 'titleEnterDurationMs' => 500 ) ) ),
	)
);
modula_motion_assert_same( array( 'none', 'custom' ), array( $modula_motion_plain['motion']['entrance'], $modula_motion_plain['motion']['hover'] ), 'no loading effect migrates to entrance None; a customized builder to hover custom' );

$modula_motion_undimmed = Motion_Settings::with_existing_gallery_values(
	array( 'hover' => array( 'builder' => array_merge( $modula_motion_cinematic, array( 'dimOverlay' => false ) ) ) )
);
modula_motion_assert_same( 'cinematic-dark', $modula_motion_undimmed['motion']['hover'], 'Darken on hover turned off does not make a preset custom: the overlay is its own control' );

$modula_motion_default_builder = Modula\V2\Settings\Adapter::default_hover_builder();
$modula_motion_zoom_on_hover   = Motion_Settings::with_existing_gallery_values(
	array( 'hover' => array( 'builder' => array_merge( $modula_motion_default_builder, array( 'cardTreatment' => 'zoom' ) ) ) )
);
modula_motion_assert_same( 'zoom', $modula_motion_zoom_on_hover['motion']['hover'], 'Zoom on hover (the zoom card treatment on the default builder) migrates to the Zoom move, which plays it with the text at the bottom' );
$modula_motion_default_hover = Motion_Settings::with_existing_gallery_values( array( 'hover' => array( 'builder' => $modula_motion_default_builder ) ) );
modula_motion_assert_same( 'captions', $modula_motion_default_hover['motion']['hover'], 'the default hover (copy fades in, the image stays still) migrates to Captions only' );
$modula_motion_unstamped_default = array_diff_key( $modula_motion_default_builder, array( 'sourcePresetId' => true ) );
$modula_motion_bottom_slots      = array(
	'title'   => array(
		'x' => 50,
		'y' => 70,
	),
	'caption' => array(
		'x' => 50,
		'y' => 84,
	),
	'social'  => array(
		'x' => 50,
		'y' => 94,
	),
);
foreach ( array( 'captions', 'zoom', 'lift', 'tilt', 'spot', 'pan' ) as $modula_motion_move ) {
	$modula_motion_move_builder = Animation_Catalog::hover_builders()[ $modula_motion_move ];
	modula_motion_assert_same(
		array_merge(
			$modula_motion_unstamped_default,
			array(
				'cardTreatment' => $modula_motion_move_builder['cardTreatment'],
				'slotPositions' => $modula_motion_bottom_slots,
			)
		),
		$modula_motion_move_builder,
		"the {$modula_motion_move} preset is the default hover with its card treatment and the text at the bottom (editor-qa 2026-10-29 ticket 15)"
	);
	modula_motion_assert_same(
		$modula_motion_move,
		Motion_Settings::hover_choice_for_builder( array_merge( $modula_motion_default_builder, array( 'cardTreatment' => $modula_motion_move_builder['cardTreatment'] ) ) ),
		"the {$modula_motion_move} move still stands for its card treatment on the default builder's slots"
	);
}
modula_motion_assert_same(
	Motion_Settings::CUSTOM,
	Motion_Settings::hover_choice_for_builder(
		array_merge(
			$modula_motion_default_builder,
			array(
				'slotPositions' => array_merge(
					$modula_motion_bottom_slots,
					array(
						'title' => array(
							'x' => 50,
							'y' => 60,
						),
					)
				),
			)
		)
	),
	'other positions are still the gallery own hover'
);

$modula_motion_partial = Motion_Settings::with_existing_gallery_values(
	array(
		'motion' => array(
			'hover' => 'auto',
			'widen' => true,
		),
		'hover'  => array( 'builder' => $modula_motion_cinematic ),
	)
);
modula_motion_assert_same( array( 'auto', true, 'none' ), array( $modula_motion_partial['motion']['hover'], $modula_motion_partial['motion']['widen'], $modula_motion_partial['motion']['entrance'] ), 'stored motion values win; only missing keys are migrated' );

foreach ( Animation_Catalog::presets( 'hover' ) as $modula_motion_id => $modula_motion_preset ) {
	modula_motion_assert_same( $modula_motion_id, Motion_Settings::hover_choice_for_builder( $modula_motion_preset['composition']['builder'] ), "a gallery on hover preset {$modula_motion_id} migrates to that preset, not to a look-alike" );
}

// Classic (flat) settings: the first import and every classic save.
$modula_motion_flat = Modula\V2\Settings\Adapter::to_grouped(
	array(
		'type'          => 'grid',
		'loadedScale'   => 80,
		'hover_builder' => $modula_motion_cinematic,
	),
	array( 'legacy_import' => true )
);
modula_motion_assert_same(
	array( 'custom', 'cinematic-dark', false ),
	array( $modula_motion_flat['motion']['entrance'], $modula_motion_flat['motion']['hover'], $modula_motion_flat['motion']['widen'] ),
	'a classic gallery imported from flat settings gets explicit motion values from its loading effect and hover builder'
);
modula_motion_assert_same( false, Sanitizer::sanitize_grouped( $modula_motion_flat )['motion']['widen'], 'the migrated values survive the save that follows the import' );

// --- The classic Terry effect is the Corner frame hover choice. ---

$modula_motion_terry_import = Modula\V2\Settings\Adapter::to_grouped(
	array(
		'type'   => 'grid',
		'effect' => 'terry',
	),
	array( 'legacy_import' => true )
);
$modula_motion_corner_frame = Animation_Catalog::presets( 'hover' )['corner-frame']['composition'];
modula_motion_assert_same( 'corner-frame', $modula_motion_terry_import['motion']['hover'], 'a classic Terry gallery imports with the Corner frame hover choice' );
modula_motion_assert_same(
	modula_motion_by_key( array_merge( $modula_motion_corner_frame['builder'], array( 'sourcePresetId' => 'legacy-terry' ) ) ),
	modula_motion_by_key( $modula_motion_terry_import['hover']['builder'] ),
	'its builder is the Corner frame preset, stamped as imported from Terry'
);
modula_motion_assert_same(
	array( $modula_motion_corner_frame['hover']['hoverColor'], $modula_motion_corner_frame['hover']['hoverOpacity'], true ),
	array( $modula_motion_terry_import['hover']['hoverColor'], $modula_motion_terry_import['hover']['hoverOpacity'], $modula_motion_terry_import['hover']['dimOverlay'] ),
	'a Terry gallery without a hover colour takes the preset\'s, and darkens on hover'
);
$modula_motion_terry_colored = Modula\V2\Settings\Adapter::to_grouped(
	array(
		'type'       => 'grid',
		'effect'     => 'terry',
		'hoverColor' => '#c2255c',
	),
	array( 'legacy_import' => true )
);
modula_motion_assert_same( '#c2255c', $modula_motion_terry_colored['hover']['hoverColor'], 'a Terry gallery keeps its own hover colour, which the frame takes' );
modula_motion_assert_same( 'corner-frame', Sanitizer::sanitize_grouped( $modula_motion_terry_import )['hover']['builder']['graphicElement'], 'the Corner frame graphic survives the save that follows the import' );
modula_motion_assert_same(
	'none',
	Sanitizer::sanitize_grouped( array( 'hover' => array( 'builder' => array_merge( $modula_motion_corner_frame['builder'], array( 'graphicElement' => 'not-a-graphic' ) ) ) ) )['hover']['builder']['graphicElement'],
	'an unknown graphic element is still rejected'
);
modula_motion_assert_same( 'title-only', Modula\V2\Settings\Adapter::hover_effect_family_for_slug( 'phoebe' ), 'the other title-only effects keep their family' );
$modula_motion_terry_moved = Motion_Settings::with_existing_gallery_values(
	array(
		'motion' => array( 'hover' => 'custom' ),
		'hover'  => array( 'builder' => array_merge( $modula_motion_default_builder, array( 'sourcePresetId' => 'legacy-terry' ) ) ),
	)
);
modula_motion_assert_same( 'custom', $modula_motion_terry_moved['motion']['hover'], 'a Terry gallery already moved keeps its stored hover choice' );

// --- A classic Terry gallery mirrored before Corner frame gets it when it moves to the new editor. ---

$modula_motion_terry_earlier = array(
	'motion' => array( 'hover' => 'custom' ),
	'hover'  => array(
		'hoverColor' => '#c2255c',
		'dimOverlay' => false,
		'builder'    => array_merge( Modula\V2\Settings\Adapter::hover_builder_from_terry_before_corner_frame(), array( 'dimOverlay' => false ) ),
	),
);
modula_motion_assert_same( 'legacy-terry', $modula_motion_terry_earlier['hover']['builder']['sourcePresetId'], 'the earlier Terry import is stamped as imported from Terry' );
modula_motion_assert_same( 'none', $modula_motion_terry_earlier['hover']['builder']['graphicElement'], 'the earlier Terry import had no frame' );
$modula_motion_terry_upgraded = Motion_Settings::with_earlier_terry_import_as_corner_frame( $modula_motion_terry_earlier );
modula_motion_assert_same( 'corner-frame', $modula_motion_terry_upgraded['motion']['hover'], 'an untouched earlier Terry import becomes the Corner frame hover choice' );
modula_motion_assert_same(
	modula_motion_by_key( $modula_motion_terry_import['hover']['builder'] ),
	modula_motion_by_key( $modula_motion_terry_upgraded['hover']['builder'] ),
	'its builder is the one a Terry gallery imports with today'
);
modula_motion_assert_same(
	array( '#c2255c', true ),
	array( $modula_motion_terry_upgraded['hover']['hoverColor'], $modula_motion_terry_upgraded['hover']['dimOverlay'] ),
	'it keeps its hover colour and darkens on hover, so the frame takes that colour'
);
modula_motion_assert_same(
	$modula_motion_terry_upgraded,
	Motion_Settings::with_earlier_terry_import_as_corner_frame( $modula_motion_terry_upgraded ),
	'the upgrade applies once'
);
$modula_motion_terry_edited = $modula_motion_terry_earlier;
$modula_motion_terry_edited['hover']['builder']['titleEnter'] = 'slide-up';
modula_motion_assert_same( $modula_motion_terry_edited, Motion_Settings::with_earlier_terry_import_as_corner_frame( $modula_motion_terry_edited ), 'a Terry import edited since is left alone' );
$modula_motion_terry_chosen                    = $modula_motion_terry_earlier;
$modula_motion_terry_chosen['motion']['hover'] = 'zoom';
modula_motion_assert_same( $modula_motion_terry_chosen, Motion_Settings::with_earlier_terry_import_as_corner_frame( $modula_motion_terry_chosen ), 'a hover chosen since the import stays' );
$modula_motion_phoebe_earlier = array(
	'motion' => array( 'hover' => 'custom' ),
	'hover'  => array( 'builder' => Modula\V2\Settings\Adapter::hover_builder_from_legacy_effect_slug( 'phoebe' ) ),
);
modula_motion_assert_same( $modula_motion_phoebe_earlier, Motion_Settings::with_earlier_terry_import_as_corner_frame( $modula_motion_phoebe_earlier ), 'another title-only effect is left alone' );

// --- Under Image is "Under the image" in Where it sits, not a hover (ticket 105). ---

$modula_motion_under_import = Modula\V2\Settings\Adapter::to_grouped(
	array(
		'type'   => 'grid',
		'effect' => 'under',
	),
	array( 'legacy_import' => true )
);
modula_motion_assert_same(
	array( 'none-with-captions', 'below-image', false ),
	array( $modula_motion_under_import['motion']['hover'], $modula_motion_under_import['captions']['contentPlacement'], $modula_motion_under_import['hover']['dimOverlay'] ),
	'a classic Under Image gallery imports as None - with captions, its text under the image, with no darkening'
);
$modula_motion_under_builder = Modula\V2\Settings\Adapter::hover_builder_from_legacy_effect_slug( 'under' );
modula_motion_assert_same( $modula_motion_under_builder, $modula_motion_under_import['hover']['builder'], 'the import keeps the builder it made from Under Image, so the step can be recomputed' );
$modula_motion_under_played = Motion_Settings::played_hover_builder( $modula_motion_under_import['motion']['hover'], 'normal', 'grid', $modula_motion_under_import['hover']['builder'] );
modula_motion_assert_same(
	array( 'always', 'always', false ),
	array( $modula_motion_under_played['titleVisibility'], $modula_motion_under_played['captionVisibility'], $modula_motion_under_played['dimOverlay'] ),
	'its hover keeps the title and caption visible when Where it sits puts them on the image, without darkening'
);

$modula_motion_under_stored = array(
	'motion'   => array( 'hover' => 'custom' ),
	'captions' => array( 'contentPlacement' => 'inside-image' ),
	'hover'    => array(
		'dimOverlay' => false,
		'builder'    => $modula_motion_under_builder,
	),
);
$modula_motion_under_read   = Motion_Settings::with_existing_gallery_values( $modula_motion_under_stored );
modula_motion_assert_same(
	array( 'none-with-captions', 'inside-image', $modula_motion_under_builder ),
	array( $modula_motion_under_read['motion']['hover'], $modula_motion_under_read['captions']['contentPlacement'], $modula_motion_under_read['hover']['builder'] ),
	'a gallery imported earlier as custom with the untouched Under Image builder reads None - with captions; Where it sits and the stored builder stay'
);
$modula_motion_under_dimmed = Motion_Settings::with_existing_gallery_values(
	array(
		'motion' => array( 'hover' => 'custom' ),
		'hover'  => array(
			'dimOverlay' => true,
			'builder'    => array_merge( $modula_motion_under_builder, array( 'dimOverlay' => true ) ),
		),
	)
);
modula_motion_assert_same( array( 'none-with-captions', true ), array( $modula_motion_under_dimmed['motion']['hover'], $modula_motion_under_dimmed['hover']['dimOverlay'] ), 'Darken on hover turned on since the import stays on: the import never darkened' );

$modula_motion_under_edited = Motion_Settings::with_existing_gallery_values(
	array(
		'motion' => array( 'hover' => 'custom' ),
		'hover'  => array( 'builder' => array_merge( $modula_motion_under_builder, array( 'titleVisibility' => 'on-hover' ) ) ),
	)
);
modula_motion_assert_same( 'custom', $modula_motion_under_edited['motion']['hover'], 'a builder the user edited after the import stays custom' );
$modula_motion_under_restamped = Motion_Settings::with_existing_gallery_values(
	array(
		'motion' => array( 'hover' => 'custom' ),
		'hover'  => array( 'builder' => array_merge( $modula_motion_under_builder, array( 'sourcePresetId' => 'legacy-none' ) ) ),
	)
);
modula_motion_assert_same( 'custom', $modula_motion_under_restamped['motion']['hover'], 'only the builder imported from Under Image maps, not another classic effect\'s look-alike' );
$modula_motion_under_chosen = Motion_Settings::with_existing_gallery_values(
	array(
		'motion' => array( 'hover' => 'zoom' ),
		'hover'  => array( 'builder' => $modula_motion_under_builder ),
	)
);
modula_motion_assert_same( 'zoom', $modula_motion_under_chosen['motion']['hover'], 'a hover chosen since the import stays' );

$modula_motion_under_saved = Motion_Settings::without_imported_under_hover( Sanitizer::sanitize_grouped( $modula_motion_under_stored ) );
modula_motion_assert_same( 'none-with-captions', $modula_motion_under_saved['motion']['hover'], 'the settings writer applies the same rule, so the next save stores None - with captions' );
// The builder's legacy-under stamp writes `effect = under` back to the flat copy, which the save syncs from.
$modula_motion_under_on_image = Modula\V2\Settings\Adapter::to_grouped( Modula\V2\Settings\Adapter::to_flat( $modula_motion_under_saved ) );
modula_motion_assert_same( 'inside-image', $modula_motion_under_on_image['captions']['contentPlacement'], 'On the image survives the flat copy\'s round trip: Where it sits decides, not the classic effect' );

$modula_motion_flat_round_trip = Modula\V2\Settings\Adapter::to_grouped( Modula\V2\Settings\Adapter::to_flat( Sanitizer::sanitize_grouped( array( 'motion' => array( 'entrance' => 'auto' ) ) ) ) );
modula_motion_assert_same( 'auto', $modula_motion_flat_round_trip['motion']['entrance'], 'motion values round-trip through the flat compatibility copy, so a classic save keeps auto' );

// --- A hover builder save keeps the stored hover choice true. ---

$modula_motion_center_hero = Modula\V2\Abilities\Hover_Builder_Policy::applied_builder( 'center-hero' );
$modula_motion_existing    = array(
	'motion' => array( 'hover' => 'cinematic-dark' ),
	'hover'  => array( 'builder' => $modula_motion_cinematic ),
);

modula_motion_assert_same(
	array(
		'hover'  => array( 'builder' => $modula_motion_center_hero ),
		'motion' => array( 'hover' => 'center-hero' ),
	),
	Motion_Settings::with_hover_choice_from_builder_write( $modula_motion_existing, array( 'hover' => array( 'builder' => $modula_motion_center_hero ) ) ),
	'applying a preset through the builder (today\'s preset menu, abilities) makes it the hover choice'
);
$modula_motion_edited = Motion_Settings::with_hover_choice_from_builder_write(
	$modula_motion_existing,
	array( 'hover' => array( 'builder' => array_merge( $modula_motion_cinematic, array( 'cardTreatment' => 'zoom' ) ) ) )
);
modula_motion_assert_same( 'custom', $modula_motion_edited['motion']['hover'] ?? null, 'editing the builder (Customize, Zoom on hover) makes the hover choice custom' );

$modula_motion_dim_only = array( 'hover' => array( 'builder' => array_merge( $modula_motion_cinematic, array( 'dimOverlay' => false ) ) ) );
modula_motion_assert_same(
	$modula_motion_dim_only,
	Motion_Settings::with_hover_choice_from_builder_write( array_merge( $modula_motion_existing, array( 'motion' => array( 'hover' => 'auto' ) ) ), $modula_motion_dim_only ),
	'Darken on hover, which also writes builder.dimOverlay, leaves an auto hover choice alone'
);

$modula_motion_named = array(
	'hover'  => array( 'builder' => $modula_motion_center_hero ),
	'motion' => array( 'hover' => 'auto' ),
);
modula_motion_assert_same( $modula_motion_named, Motion_Settings::with_hover_choice_from_builder_write( $modula_motion_existing, $modula_motion_named ), 'a save that names the hover choice keeps it' );

$modula_motion_other = array( 'motion' => array( 'speed' => 'fast' ) );
modula_motion_assert_same( $modula_motion_other, Motion_Settings::with_hover_choice_from_builder_write( $modula_motion_existing, $modula_motion_other ), 'a save without a builder changes no choice' );

// The Motion Hover menu's rule (ticket 03): a choice that still plays the builder's preset stays.
$modula_motion_none      = Modula\V2\Abilities\Hover_Builder_Policy::applied_builder( 'none' );
$modula_motion_polaroid  = array(
	'general' => array( 'type' => 'polaroid' ),
	'motion'  => array( 'hover' => 'auto' ),
	'hover'   => array( 'builder' => $modula_motion_cinematic ),
);
$modula_motion_auto_none = array( 'hover' => array( 'builder' => $modula_motion_none ) );
modula_motion_assert_same(
	$modula_motion_auto_none,
	Motion_Settings::with_hover_choice_from_builder_write( $modula_motion_polaroid, $modula_motion_auto_none ),
	'a builder save that plays the recommendation of an auto choice keeps auto'
);
$modula_motion_auto_grid = Motion_Settings::with_hover_choice_from_builder_write(
	array_merge( $modula_motion_polaroid, array( 'general' => array( 'type' => 'grid' ) ) ),
	$modula_motion_auto_none
);
modula_motion_assert_same( 'none', $modula_motion_auto_grid['motion']['hover'] ?? null, 'the same save on a type that recommends another hover names the preset' );
$modula_motion_auto_retyped = Motion_Settings::with_hover_choice_from_builder_write(
	$modula_motion_polaroid,
	array_merge( $modula_motion_auto_none, array( 'general' => array( 'type' => 'grid' ) ) )
);
modula_motion_assert_same( 'none', $modula_motion_auto_retyped['motion']['hover'] ?? null, 'the gallery type the save writes decides what auto plays' );
$modula_motion_auto_custom = Motion_Settings::with_hover_choice_from_builder_write(
	array_merge( $modula_motion_polaroid, array( 'general' => array( 'type' => 'grid' ) ) ),
	array( 'hover' => array( 'builder' => array_merge( $modula_motion_center_hero, array( 'titleEnter' => 'none' ) ) ) )
);
modula_motion_assert_same( 'custom', $modula_motion_auto_custom['motion']['hover'] ?? null, 'an own effect saved under an auto choice becomes custom' );
$modula_motion_zoom_write = array( 'hover' => array( 'builder' => Modula\V2\Abilities\Hover_Builder_Policy::applied_builder( 'zoom' ) ) );
modula_motion_assert_same(
	$modula_motion_zoom_write,
	Motion_Settings::with_hover_choice_from_builder_write( array_merge( $modula_motion_polaroid, array( 'general' => array( 'type' => 'grid' ) ) ), $modula_motion_zoom_write ),
	'Zoom on hover switched on in a Masonry gallery on auto keeps auto: auto plays Zoom there'
);

$modula_motion_first = Motion_Settings::with_hover_choice_from_builder_write( array(), array( 'hover' => array( 'builder' => $modula_motion_center_hero ) ) );
modula_motion_assert_same( 'center-hero', $modula_motion_first['motion']['hover'] ?? null, 'the first builder save of a gallery without a stored builder sets the choice too' );

// --- What a hover choice plays (frontend items; the preview mirrors it). ---

/**
 * @param array<string,mixed> $builder `hover.builder`.
 * @return array<string,mixed> The builder in key order: key order is not part of the contract.
 */
function modula_motion_by_key( array $builder ): array {
	ksort( $builder );
	return $builder;
}

$modula_motion_own = array_merge(
	$modula_motion_cinematic,
	array(
		'sourcePresetId' => 'cinematic-dark',
		'dimOverlay'     => false,
		'titleEnter'     => 'scale',
	)
);
modula_motion_assert_same( $modula_motion_own, Motion_Settings::played_hover_builder( 'custom', 'slow', 'grid', $modula_motion_own ), 'custom plays the stored builder as it is, at its own timings' );
modula_motion_assert_same( $modula_motion_own, Motion_Settings::played_hover_builder( 'not-a-preset', 'normal', 'grid', $modula_motion_own ), 'a value the catalog has no preset for plays the stored builder' );

$modula_motion_played_zoom = Motion_Settings::played_hover_builder( 'auto', 'normal', 'grid', $modula_motion_own );
modula_motion_assert_same(
	modula_motion_by_key(
		array_merge(
			Animation_Catalog::hover_builders()['zoom'],
			array(
				'dimOverlay'     => false,
				'sourcePresetId' => 'cinematic-dark',
			)
		)
	),
	modula_motion_by_key( $modula_motion_played_zoom ),
	'auto on Masonry plays the Zoom preset at normal pace; Darken on hover and the seed stamp stay the stored builder\'s'
);
modula_motion_assert_same( 'tilt', Motion_Settings::played_hover_builder( 'auto', 'normal', 'uniform-grid', $modula_motion_own )['cardTreatment'], 'switching the gallery type changes what auto plays, with the same stored choice' );

$modula_motion_played_slow = Motion_Settings::played_hover_builder( 'cinematic-dark', 'slow', 'grid', $modula_motion_cinematic );
modula_motion_assert_same(
	array( 588, 70, 112, 'lift' ),
	array( $modula_motion_played_slow['cardEnterDurationMs'], $modula_motion_played_slow['titleEnterDelayMs'], $modula_motion_played_slow['socialEnterStaggerMs'], $modula_motion_played_slow['cardTreatment'] ),
	'Slow scales every timing of the preset by 1.4 (420, 50, 80 ms) and nothing else'
);
$modula_motion_played_fast = Motion_Settings::played_hover_builder( 'cinematic-dark', 'fast', 'grid', $modula_motion_cinematic );
modula_motion_assert_same( array( 273, 33 ), array( $modula_motion_played_fast['cardEnterDurationMs'], $modula_motion_played_fast['cardEnterDelayMs'] ), 'Fast scales them by 0.65, rounded to whole milliseconds' );
modula_motion_assert_same( modula_motion_by_key( $modula_motion_cinematic ), modula_motion_by_key( Motion_Settings::played_hover_builder( 'cinematic-dark', 'normal', 'grid', $modula_motion_cinematic ) ), 'a migrated gallery on its preset at normal pace plays exactly its stored builder' );
modula_motion_assert_same( 420, Motion_Settings::played_hover_builder( 'cinematic-dark', 'warp', 'grid', $modula_motion_cinematic )['cardEnterDurationMs'], 'an unknown speed plays at normal pace' );

// The visitor render reads flat settings.
$modula_motion_flat_render = Motion_Settings::with_played_hover_builder(
	array(
		'type'          => 'uniform-grid',
		'motion_hover'  => 'auto',
		'motion_speed'  => 'fast',
		'hover_builder' => $modula_motion_own,
	)
);
modula_motion_assert_same( array( 'tilt', 182 ), array( $modula_motion_flat_render['hover_builder']['cardTreatment'], $modula_motion_flat_render['hover_builder']['cardEnterDurationMs'] ), 'flat settings render the builder the choice plays, at the Motion speed' );
$modula_motion_unmigrated = array(
	'type'          => 'grid',
	'hover_builder' => $modula_motion_own,
);
modula_motion_assert_same( $modula_motion_unmigrated, Motion_Settings::with_played_hover_builder( $modula_motion_unmigrated ), 'flat settings without a Motion hover choice render their own builder' );
modula_motion_assert_same( array( 'motion_hover' => 'zoom' ), Motion_Settings::with_played_hover_builder( array( 'motion_hover' => 'zoom' ) ), 'flat settings without a builder get none' );

// --- A loading effects save makes the entrance the gallery's own. ---

$modula_motion_rise = array(
	'motion'         => array( 'entrance' => 'rise' ),
	'loadingEffects' => array(
		'enableScale' => true,
		'loadedScale' => 80,
	),
);

$modula_motion_scaled = Motion_Settings::with_entrance_choice_from_loading_write( $modula_motion_rise, array( 'loadingEffects' => array( 'loadedScale' => 90 ) ) );
modula_motion_assert_same( 'custom', $modula_motion_scaled['motion']['entrance'] ?? null, 'a loading effect edit under Rise makes the entrance custom, so the effect plays' );

$modula_motion_same = array( 'loadingEffects' => array( 'loadedScale' => '80' ) );
modula_motion_assert_same( $modula_motion_same, Motion_Settings::with_entrance_choice_from_loading_write( $modula_motion_rise, $modula_motion_same ), 'a loading effects save that changes no value (string "80" for 80) keeps the entrance' );
$modula_motion_entrance_named = array(
	'motion'         => array( 'entrance' => 'develop' ),
	'loadingEffects' => array( 'loadedScale' => 90 ),
);
modula_motion_assert_same( $modula_motion_entrance_named, Motion_Settings::with_entrance_choice_from_loading_write( $modula_motion_rise, $modula_motion_entrance_named ), 'a save that names the entrance keeps it' );
modula_motion_assert_same( $modula_motion_other, Motion_Settings::with_entrance_choice_from_loading_write( $modula_motion_rise, $modula_motion_other ), 'a save without loading effects changes no entrance' );

if ( $modula_motion_failures > 0 ) {
	echo "\n{$modula_motion_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll motion settings checks passed.\n";
