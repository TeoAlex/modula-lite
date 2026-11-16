<?php
/**
 * CLI tests: Beta crop srcset when the item has no `image_full`.
 *
 * Seam: Modula_Item_Data_Processor::process_srcset_sizes (through reflection,
 * as test-item-data-grid-resize-types.php does). Items whose resize step was
 * skipped (a Pro video item, SpeedUp turning resizing off) reach the Beta crop
 * srcset without `image_full`. The crop candidates must come from the full
 * image URL that process_srcset_sizes resolves, without an undefined-key
 * warning.
 *
 * php tests/test-beta-crop-srcset-full-url.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions, Universal.Files.SeparateFunctionsFromOO, WordPress.Files.FileName -- CLI test: one self-contained file of WordPress stubs (functions and a Modula_Image stub) and output.

$modula_crop_srcset_failures = 0;
$modula_crop_srcset_warnings = array();
$modula_crop_srcset_resized  = array();

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_crop_srcset_assert_same( $expected, $actual, $msg ) {
	global $modula_crop_srcset_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_crop_srcset_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

// Record PHP warnings and notices instead of printing them.
set_error_handler(
	static function ( $errno, $errstr ) {
		global $modula_crop_srcset_warnings;
		$modula_crop_srcset_warnings[] = $errstr;
		return true;
	}
);

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// Minimal WordPress stubs.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound, Generic.CodeAnalysis.UnusedFunctionParameter -- WordPress core functions the plugin calls, with their signatures.
function apply_filters( $hook, $value ) {
	return $value;
}

function get_option( $name, $default_value = false ) {
	return $default_value;
}

function is_wp_error() {
	return false;
}

function absint( $value ) {
	return abs( (int) $value );
}

function wp_get_attachment_metadata( $attachment_id ) {
	return array(
		'width'  => 1200,
		'height' => 800,
		'file'   => '2026/11/photo.jpg',
		'sizes'  => array(
			'medium' => array(
				'file'   => 'photo-300x200.jpg',
				'width'  => 300,
				'height' => 200,
			),
		),
	);
}

function wp_image_matches_ratio( $source_width, $source_height, $target_width, $target_height ) {
	return abs( $source_width / $source_height - $target_width / $target_height ) < 0.01;
}

function wp_basename( $path ) {
	return basename( $path );
}

function wp_parse_url( $url, $component = -1 ) {
	return parse_url( $url, $component );
}

function get_post_mime_type( $attachment_id ) {
	return 'image/jpeg';
}

function wp_get_original_image_url( $attachment_id ) {
	return 'https://example.test/uploads/2026/11/photo.jpg';
}

function modula_resolve_image_sizes_attr( $args ) {
	return '';
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound, Generic.CodeAnalysis.UnusedFunctionParameter

// phpcs:disable Generic.CodeAnalysis.UnusedFunctionParameter -- The stub keeps Modula_Image's signatures.
/**
 * Stub resizer: records the source URL of each crop candidate.
 */
class Modula_Image {
	public function resize_image( $url, $width, $height, $crop = false, $align = 'c', $quality = null ) {
		global $modula_crop_srcset_resized;
		$modula_crop_srcset_resized[] = $url;
		return array( 'resized_url' => "https://example.test/uploads/2026/11/photo-{$width}x{$height}_{$align}.jpg" );
	}
}
// phpcs:enable Generic.CodeAnalysis.UnusedFunctionParameter

require dirname( __DIR__ ) . '/includes/public/shortcode/class-modula-item-data-processor.php';

$modula_crop_srcset_method = new ReflectionMethod( 'Modula_Item_Data_Processor', 'process_srcset_sizes' );
$modula_crop_srcset_method->setAccessible( true );

// A square Modula crop of a 3:2 attachment, with no `image_full` on the item.
$modula_crop_srcset_item = $modula_crop_srcset_method->invoke(
	new Modula_Item_Data_Processor(),
	array(
		'img_attributes' => array(
			'src'    => 'https://example.test/uploads/2026/11/photo-400x400_c.jpg',
			'width'  => 400,
			'height' => 400,
		),
	),
	array( 'id' => 42 ),
	array(
		'type'                   => 'grid',
		'grid_image_size'        => 'custom',
		'grid_image_crop'        => '1',
		'modula_display_context' => 'public',
	)
);

modula_crop_srcset_assert_same( array(), $modula_crop_srcset_warnings, 'no PHP warning when the item has no image_full' );
modula_crop_srcset_assert_same(
	array( 'https://example.test/uploads/2026/11/photo.jpg' ),
	array_values( array_unique( $modula_crop_srcset_resized ) ),
	'crop candidates are resized from the resolved full image URL'
);
modula_crop_srcset_assert_same(
	'https://example.test/uploads/2026/11/photo-400x400_c.jpg 400w, https://example.test/uploads/2026/11/photo-640x640_c.jpg 640w, https://example.test/uploads/2026/11/photo-800x800_c.jpg 800w',
	$modula_crop_srcset_item['img_attributes']['srcset'] ?? null,
	'srcset adds the larger crops of the same alignment'
);

restore_error_handler();

if ( $modula_crop_srcset_failures ) {
	echo "\n{$modula_crop_srcset_failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll Beta crop srcset tests passed.\n";
