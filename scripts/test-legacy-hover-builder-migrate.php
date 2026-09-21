<?php
/**
 * CLI seam: classic effect → Hover Effect Builder family approximate migrate.
 *
 * php scripts/test-legacy-hover-builder-migrate.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_legacy_hover_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param string $key Key.
	 * @return string
	 */
	function sanitize_key( $key ) {
		$key = strtolower( (string) $key );
		return (string) preg_replace( '/[^a-z0-9_\-]/', '', $key );
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		unset( $hook );
		return $value;
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function esc_html__( $text, $domain = '' ) {
		unset( $domain );
		return (string) $text;
	}
}

if ( ! class_exists( 'Modula_Helper', false ) ) {
	/**
	 * Minimal stub for slot paint lists used by Adapter migrate.
	 */
	class Modula_Helper {
		/**
		 * @param string $effect Effect slug.
		 * @return array{title: bool, description: bool, social: bool, scripts: bool}
		 */
		public static function hover_effects_elements( $effect ) {
			$with_title = array( 'pufrobo', 'lily', 'quiet', 'greyscale', 'tilt_1', 'under' );
			$with_desc  = array( 'pufrobo', 'lily', 'greyscale', 'tilt_1', 'under' );
			$with_soc   = array( 'pufrobo', 'lily', 'quiet', 'catinelle', 'greyscale', 'under' );
			return array(
				'title'       => in_array( $effect, $with_title, true ),
				'description' => in_array( $effect, $with_desc, true ),
				'social'      => in_array( $effect, $with_soc, true ),
				'scripts'     => 0 === strpos( (string) $effect, 'tilt' ),
			);
		}
	}
}

$root = dirname( __DIR__ );
require_once $root . '/includes/v2/settings/class-field-registry.php';
require_once $root . '/includes/v2/settings/class-sanitizer.php';
require_once $root . '/includes/v2/settings/class-adapter.php';

use Modula\V2\Settings\Adapter;

modula_legacy_hover_assert(
	'reveal-center' === Adapter::hover_effect_family_for_slug( 'pufrobo' ),
	'pufrobo family is reveal-center'
);
modula_legacy_hover_assert(
	'title-only' === Adapter::hover_effect_family_for_slug( 'quiet' ),
	'quiet family is title-only'
);
modula_legacy_hover_assert(
	'social-forward' === Adapter::hover_effect_family_for_slug( 'catinelle' ),
	'catinelle family is social-forward'
);
modula_legacy_hover_assert(
	'grayscale' === Adapter::hover_effect_family_for_slug( 'greyscale' ),
	'greyscale family is grayscale'
);
modula_legacy_hover_assert(
	'tilt' === Adapter::hover_effect_family_for_slug( 'tilt_3' ),
	'tilt_3 family is tilt'
);
modula_legacy_hover_assert(
	'under' === Adapter::hover_effect_family_for_slug( 'under' ),
	'under family is under'
);
modula_legacy_hover_assert(
	'none' === Adapter::hover_effect_family_for_slug( 'none' ),
	'none family is none'
);
modula_legacy_hover_assert(
	'fallback' === Adapter::hover_effect_family_for_slug( 'unknown-effect-xyz' ),
	'unknown slug uses fallback family'
);

$pufrobo = Adapter::hover_builder_from_legacy_effect_slug( 'pufrobo' );
modula_legacy_hover_assert(
	'legacy-pufrobo' === $pufrobo['sourcePresetId'],
	'pufrobo stamps legacy-pufrobo'
);
modula_legacy_hover_assert(
	'zoom' === $pufrobo['cardTreatment'],
	'pufrobo cardTreatment zoom'
);
modula_legacy_hover_assert(
	'on-hover' === $pufrobo['titleVisibility']
		&& 'on-hover' === $pufrobo['captionVisibility']
		&& 'on-hover' === $pufrobo['socialVisibility'],
	'pufrobo paints title/caption/social on-hover'
);
modula_legacy_hover_assert(
	! empty( $pufrobo['slotPositions']['title'] ),
	'pufrobo has slot positions'
);

$quiet = Adapter::hover_builder_from_legacy_effect_slug( 'quiet' );
modula_legacy_hover_assert(
	'hidden' === $quiet['captionVisibility'] && 'on-hover' === $quiet['titleVisibility'],
	'quiet hides caption, shows title on-hover'
);

$none = Adapter::hover_builder_from_legacy_effect_slug( 'none' );
modula_legacy_hover_assert(
	'none' === $none['cardTreatment'] && 'legacy-none' === $none['sourcePresetId'],
	'none maps to card none with legacy-none stamp'
);

// ensure_hover_builder via to_grouped: generic builder (empty stamp) overwritten from effect.
if ( ! function_exists( 'wp_get_attachment_url' ) ) {
	/**
	 * @param int $id Attachment ID.
	 * @return false
	 */
	function wp_get_attachment_url( $id ) {
		unset( $id );
		return false;
	}
}

$grouped = Adapter::to_grouped(
	array(
		'effect'        => 'pufrobo',
		'hover_builder' => Adapter::default_hover_builder(),
		'type'          => 'creative-gallery',
	)
);
modula_legacy_hover_assert(
	isset( $grouped['hover']['builder']['sourcePresetId'] )
		&& 'legacy-pufrobo' === $grouped['hover']['builder']['sourcePresetId'],
	'to_grouped overwrites empty-stamp builder from effect'
);
modula_legacy_hover_assert(
	true === (bool) $grouped['hover']['builder']['dimOverlay'],
	'migrated pufrobo enables dimOverlay'
);

// Sticky: stamped builder not overwritten when effect changes.
$sticky_flat = array(
	'effect'        => 'lily',
	'hover_builder' => $pufrobo,
	'type'          => 'creative-gallery',
);
$sticky      = Adapter::to_grouped( $sticky_flat );
modula_legacy_hover_assert(
	'legacy-pufrobo' === $sticky['hover']['builder']['sourcePresetId'],
	'stamped builder is sticky when flat effect changes'
);

// Visitor helper: stamped builder with slots owns chrome (suppresses classic effect-* path).
require_once $root . '/includes/public/helpers/modula-helper-functions.php';

modula_legacy_hover_assert(
	modula_settings_use_hover_builder(
		array(
			'hover_builder' => $pufrobo,
			'effect'        => 'pufrobo',
		)
	),
	'stamped builder with slots owns Hover Effect Builder chrome'
);
modula_legacy_hover_assert(
	! modula_settings_use_hover_builder(
		array(
			'effect' => 'pufrobo',
		)
	),
	'settings without builder do not use hover builder'
);

$item             = array(
	'item_classes' => array( 'modula-item' ),
);
$out              = modula_check_hover_effect(
	$item,
	array(),
	array(
		'hover_builder' => $pufrobo,
		'effect'        => 'pufrobo',
	)
);
$has_effect_class = false;
foreach ( $out['item_classes'] as $class ) {
	if ( 0 === strpos( (string) $class, 'effect-' ) ) {
		$has_effect_class = true;
		break;
	}
}
modula_legacy_hover_assert( ! $has_effect_class, 'stamped builder-owned: no effect-* class stacked' );
modula_legacy_hover_assert( empty( $out['hide_title'] ), 'stamped builder-owned: no legacy hide_title' );

$classic_out = modula_check_hover_effect(
	array( 'item_classes' => array( 'modula-item' ) ),
	array(),
	array( 'effect' => 'pufrobo' )
);
modula_legacy_hover_assert(
	in_array( 'effect-pufrobo', $classic_out['item_classes'], true ),
	'classic without builder still gets effect-pufrobo'
);

/*
 * Classic shortcode merges CPT defaults (hover_builder with slot positions, no ownership stamp)
 * onto meta that only had flat effect. That fill-in must not own visitor chrome.
 */
$defaults_merged_under = array(
	'effect'        => 'under',
	'hover_builder' => Adapter::default_hover_builder(),
);
modula_legacy_hover_assert(
	! modula_settings_use_hover_builder( $defaults_merged_under ),
	'defaults-merged classic under: hover_builder slots alone do not own chrome'
);
$under_out = modula_check_hover_effect(
	array( 'item_classes' => array( 'modula-item' ) ),
	array(),
	$defaults_merged_under
);
modula_legacy_hover_assert(
	in_array( 'effect-under', $under_out['item_classes'], true ),
	'defaults-merged classic under still gets effect-under'
);

$defaults_merged_pufrobo = array(
	'effect'        => 'pufrobo',
	'hover_builder' => Adapter::default_hover_builder(),
);
modula_legacy_hover_assert(
	! modula_settings_use_hover_builder( $defaults_merged_pufrobo ),
	'defaults-merged classic pufrobo: hover_builder slots alone do not own chrome'
);
$pufrobo_defaults_out = modula_check_hover_effect(
	array( 'item_classes' => array( 'modula-item' ) ),
	array(),
	$defaults_merged_pufrobo
);
modula_legacy_hover_assert(
	in_array( 'effect-pufrobo', $pufrobo_defaults_out['item_classes'], true ),
	'defaults-merged classic pufrobo still gets effect-pufrobo'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll legacy hover builder migrate tests passed.\n";
exit( 0 );
