<?php
/**
 * CLI tests: per-image hover effect and CSS class (`Modula\V2\Images\Item_Fields`).
 *
 * Covers the item whitelist and sanitization the item saves run, the classes
 * the item gets on the frontend, the hover fallback for a preset the site may
 * not use, and the classic `effect-*` class an image's own hover replaces.
 *
 * php tests/test-item-fields.php
 *
 * @package Modula
 */

$modula_item_fields_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_item_fields_assert_same( $expected, $actual, $msg ) {
	global $modula_item_fields_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_item_fields_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

// Minimal WordPress stubs.
$GLOBALS['modula_item_fields_filters'] = array();
$GLOBALS['modula_item_fields_pro']     = false;

function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	$GLOBALS['modula_item_fields_filters'][ $hook ][] = $callback;
}

function apply_filters( $hook, $value, ...$args ) {
	if ( empty( $GLOBALS['modula_item_fields_filters'][ $hook ] ) ) {
		return $value;
	}
	foreach ( $GLOBALS['modula_item_fields_filters'][ $hook ] as $callback ) {
		$value = $callback( $value, ...$args );
	}
	return $value;
}

function sanitize_key( $key ) {
	return preg_replace( '/[^a-z0-9_\-]/', '', strtolower( (string) $key ) );
}

function sanitize_text_field( $value ) {
	return is_scalar( $value ) ? trim( preg_replace( '/<[^>]*>/', '', (string) $value ) ) : '';
}

function absint( $value ) {
	return abs( (int) $value );
}

/**
 * The scheme check of WordPress `esc_url_raw()`: control characters and spaces
 * are dropped, then a URL with a scheme outside `$protocols` becomes ''.
 */
function esc_url_raw( $url, $protocols = null ) {
	$url = preg_replace( '/[\x00-\x20]+/', '', (string) $url );
	if ( preg_match( '/^([^:\/?#]+):/', $url, $match ) && ! in_array( strtolower( $match[1] ), (array) $protocols, true ) ) {
		return '';
	}
	return $url;
}

function modula_is_compatible_pro() {
	return $GLOBALS['modula_item_fields_pro'];
}

/** Classic effects show every overlay slot here; only the effect class matters. */
class Modula_Helper {
	public static function hover_effects_elements( $effect ) {
		return array(
			'title'       => true,
			'description' => true,
			'social'      => true,
		);
	}
}

require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-hover-builder-policy.php';
require dirname( __DIR__ ) . '/includes/v2/images/class-item-fields.php';
require dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';

use Modula\V2\Images\Item_Fields;

Item_Fields::init();

// --- Item saves: whitelist and sanitization (the `sanitize_image` loop). ---

$attributes = apply_filters( 'modula_gallery_image_attributes', array( 'id', 'title' ) );
modula_item_fields_assert_same( array( 'id', 'title', 'hover_preset', 'css_class' ), $attributes, 'both keys join the item whitelist once' );
modula_item_fields_assert_same( $attributes, apply_filters( 'modula_gallery_image_attributes', $attributes ), 'adding them again keeps one of each' );

$sanitize = static function ( $attribute, $raw ) {
	return apply_filters( 'modula_image_field_sanitization', sanitize_text_field( $raw ), $raw, $attribute );
};
modula_item_fields_assert_same( 'hero-image featured wide_shot', $sanitize( 'css_class', 'hero-image, featured  wide_shot featured' ), 'CSS class keeps valid tokens, once, space-separated' );
modula_item_fields_assert_same( 'ok -fine _x', $sanitize( 'css_class', '9lives -2x ok "><script> -fine _x' ), 'CSS class drops invalid tokens and markup' );
modula_item_fields_assert_same( '', $sanitize( 'css_class', array( 'a' ) ), 'CSS class that is not a string is empty' );
modula_item_fields_assert_same( 'balanced-reveal', $sanitize( 'hover_preset', 'balanced-reveal' ), 'a catalog preset id is kept' );
modula_item_fields_assert_same( '', $sanitize( 'hover_preset', 'not-a-preset' ), 'an unknown preset id becomes the gallery default' );
modula_item_fields_assert_same( 'Kept', $sanitize( 'title', 'Kept' ), 'other keys pass through' );

// --- Merged saves (v2 store): rows are sanitized without the whitelist. ---

modula_item_fields_assert_same(
	array(
		'id'           => 3,
		'css_class'    => 'ok',
		'hover_preset' => '',
	),
	Item_Fields::sanitize_row(
		array(
			'id'           => 3,
			'css_class'    => 'ok "><b>',
			'hover_preset' => 'nope',
		)
	),
	'a merged row keeps only valid classes and catalog presets'
);
modula_item_fields_assert_same( array( 'id' => 3 ), Item_Fields::sanitize_row( array( 'id' => 3 ) ), 'a row without the keys is unchanged' );

// --- Merged saves: the image's link keeps only safe schemes. ---

$modula_link_of = static function ( $raw ) {
	$row = Item_Fields::sanitize_row(
		array(
			'id'   => 3,
			'link' => $raw,
		)
	);
	return $row['link'];
};
foreach ( array( 'javascript:alert(1)', 'JavaScript:alert(1)', " \tjavascript:alert(1)", "java\x00script:alert(1)", 'data:text/html,<b>x</b>', 'vbscript:msgbox(1)' ) as $modula_unsafe ) {
	modula_item_fields_assert_same( '', $modula_link_of( $modula_unsafe ), 'an unsafe link is cleaned to empty: ' . addcslashes( $modula_unsafe, "\0..\37" ) );
}
foreach ( array( 'https://example.com/a?b=1&c=2', 'http://example.com/', 'mailto:a@b.c', 'tel:+123', '/relative/path' ) as $modula_safe ) {
	modula_item_fields_assert_same( $modula_safe, $modula_link_of( $modula_safe ), 'a safe link is kept: ' . $modula_safe );
}
modula_item_fields_assert_same( '', $modula_link_of( array( 'https://example.com/' ) ), 'a link that is not a string is empty' );
modula_item_fields_assert_same( '', $modula_link_of( '' ), 'an empty link stays empty' );

// --- Frontend: the item's classes. ---

modula_item_fields_assert_same( array(), Item_Fields::item_classes( array( 'id' => 1 ) ), 'an item without the key adds no class' );
modula_item_fields_assert_same( array( 'hero-image', 'featured' ), Item_Fields::item_classes( array( 'css_class' => 'hero-image featured' ) ), 'stored classes go on the item' );

// --- Frontend: the image's own hover, and its fallback. ---

modula_item_fields_assert_same( null, Item_Fields::hover_builder_for_item( array( 'hover_preset' => '' ) ), 'no preset: the gallery hover applies' );

$free = Item_Fields::hover_builder_for_item( array( 'hover_preset' => 'balanced-reveal' ) );
modula_item_fields_assert_same( 'balanced-reveal', is_array( $free ) ? $free['sourcePresetId'] : null, 'a free preset applies without Pro' );

modula_item_fields_assert_same( null, Item_Fields::hover_builder_for_item( array( 'hover_preset' => 'cinematic-dark' ) ), 'a premium preset without Compatible Pro falls back to the gallery hover' );

$GLOBALS['modula_item_fields_pro'] = true;
$premium                           = Item_Fields::hover_builder_for_item( array( 'hover_preset' => 'cinematic-dark' ) );
modula_item_fields_assert_same( 'cinematic-dark', is_array( $premium ) ? $premium['sourcePresetId'] : null, 'a premium preset applies with Compatible Pro' );
$GLOBALS['modula_item_fields_pro'] = false;

// --- Classic hover galleries: the image's own hover replaces `effect-*`. ---

$classic   = array( 'effect' => 'pufrobo' );
$item_data = array( 'item_classes' => array( 'modula-item' ) );

$plain = modula_check_hover_effect( $item_data, array( 'id' => 1 ), $classic );
modula_item_fields_assert_same( array( 'modula-item', 'effect-pufrobo' ), $plain['item_classes'], 'an image without its own hover keeps the classic effect class' );

$own = modula_check_hover_effect( $item_data, array( 'hover_preset' => 'none' ), $classic );
modula_item_fields_assert_same( array( 'modula-item' ), $own['item_classes'], 'an image with its own hover gets no classic effect class' );

$locked = modula_check_hover_effect( $item_data, array( 'hover_preset' => 'cinematic-dark' ), $classic );
modula_item_fields_assert_same( array( 'modula-item', 'effect-pufrobo' ), $locked['item_classes'], 'a locked preset keeps the gallery classic effect' );

if ( $modula_item_fields_failures > 0 ) {
	echo "\n{$modula_item_fields_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll item field tests passed.\n";
