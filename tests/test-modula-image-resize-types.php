<?php
/**
 * CLI tests: Modula_Image sizes exactly the gallery types whose tiles are
 * resized to the grid image size (Modula_Item_Data_Processor::RESIZED_GALLERY_TYPES),
 * so the resizer and the item processor cannot disagree on a type such as Bento.
 *
 * Seam: Modula_Image::get_image_size() with stub attachment sources.
 *
 * php tests/test-modula-image-resize-types.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.PHP.DevelopmentFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.

$modula_image_types_failures = 0;

/**
 * Strict equality assertion that prints both values on failure.
 *
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_image_types_assert_same( $expected, $actual, $msg ) {
	global $modula_image_types_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_image_types_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound, Generic.CodeAnalysis.UnusedFunctionParameter -- WordPress core functions the plugin calls, with their signatures.
/**
 * @param int    $id   Attachment ID.
 * @param string $size Size slug.
 * @return array{0: string, 1: int, 2: int}
 */
function wp_get_attachment_image_src( $id, $size ) {
	return array( "https://example.test/full-{$id}.jpg", 1600, 1200 );
}

/**
 * @param string $hook  Hook name.
 * @param mixed  $value Filtered value.
 * @return mixed
 */
function apply_filters( $hook, $value ) {
	return $value;
}

/**
 * @param mixed $value Value.
 * @return int
 */
function absint( $value ) {
	return abs( (int) $value );
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound, Generic.CodeAnalysis.UnusedFunctionParameter

require dirname( __DIR__ ) . '/includes/admin/media/class-modula-image.php';
require dirname( __DIR__ ) . '/includes/public/shortcode/class-modula-item-data-processor.php';

$modula_image_types_requested = array(
	'width'  => 400,
	'height' => 300,
);
$modula_image_types_resizer   = new Modula_Image();

foreach ( Modula_Item_Data_Processor::RESIZED_GALLERY_TYPES as $modula_image_types_type ) {
	$modula_image_types_size = $modula_image_types_resizer->get_image_size( 3, $modula_image_types_type, $modula_image_types_requested, false );
	modula_image_types_assert_same( 400, $modula_image_types_size['width'] ?? null, "{$modula_image_types_type}: sized to the grid image size" );
}

$modula_image_types_size = $modula_image_types_resizer->get_image_size( 3, 'slider', $modula_image_types_requested, false );
modula_image_types_assert_same( 1600, $modula_image_types_size['width'] ?? null, 'slider: left to its own size filter (full size here)' );

echo 0 === $modula_image_types_failures ? "\nAll Modula_Image resize type tests passed.\n" : "\n{$modula_image_types_failures} failure(s).\n";
exit( 0 === $modula_image_types_failures ? 0 : 1 );
