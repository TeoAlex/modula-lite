<?php
/**
 * CLI tests: which gallery types get the grid image size on their tiles.
 *
 * Seam: Modula_Item_Data_Processor's image size and grid settings steps
 * (through reflection, as test-hover-scrim-style.php does), with a stub
 * Modula_Image that reports the requested size. Bento tiles are resized and
 * flagged like Masonry (`grid`); a type outside the list (Slider) is not.
 *
 * php tests/test-item-data-grid-resize-types.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions, Universal.Files.SeparateFunctionsFromOO, WordPress.Files.FileName -- CLI test: one self-contained file of WordPress stubs (functions and a Modula_Image stub) and output.

$modula_resize_types_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_resize_types_assert_same( $expected, $actual, $msg ) {
	global $modula_resize_types_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_resize_types_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// Minimal WordPress stubs.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
/**
 * Filter stub: returns the value unchanged.
 *
 * @param string $hook  Hook name.
 * @param mixed  $value Filtered value.
 * @return mixed
 */
function apply_filters( $hook, $value ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundBeforeLastUsed -- Matches the core signature.
	return $value;
}

/**
 * Error stub: the stub resizer never fails.
 *
 * @return bool
 */
function is_wp_error() {
	return false;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

// phpcs:disable Generic.CodeAnalysis.UnusedFunctionParameter -- The stub keeps Modula_Image's signatures.
/**
 * Stub resizer: the size it is asked for becomes the tile URL.
 */
class Modula_Image {
	public function get_image_size( $id, $type, $grid_sizes, $crop ) {
		return array(
			'url'    => "https://example.test/full-{$id}.jpg",
			'width'  => 800,
			'height' => 600,
		);
	}

	public function resize_image( $url, $width, $height, $crop ) {
		return array(
			'resized_url' => "https://example.test/resized-{$width}x{$height}.jpg",
			'image_info'  => array( 'width' => $width ),
		);
	}
}
// phpcs:enable Generic.CodeAnalysis.UnusedFunctionParameter

require dirname( __DIR__ ) . '/includes/public/shortcode/class-modula-item-data-processor.php';

/**
 * Run one private processor step for a gallery type.
 *
 * @param string $step Method name.
 * @param string $type Gallery type.
 * @return array Item data after the step.
 */
function modula_resize_types_run( $step, $type ) {
	$settings = array(
		'type'                   => $type,
		'grid_image_size'        => 'custom',
		'grid_image_dimensions'  => array(
			'width'  => 800,
			'height' => 600,
		),
		'grid_image_crop'        => '1',
		'modula_display_context' => 'public',
	);
	$method   = new ReflectionMethod( 'Modula_Item_Data_Processor', $step );
	$method->setAccessible( true );
	return $method->invoke(
		new Modula_Item_Data_Processor(),
		array( 'img_attributes' => array() ),
		array( 'id' => 42 ),
		$settings
	);
}

$modula_resize_types_resized = 'https://example.test/resized-800x600.jpg';

foreach ( array( 'grid', 'bento' ) as $modula_resize_types_type ) {
	$modula_resize_types_item = modula_resize_types_run( 'process_image_sizes', $modula_resize_types_type );
	modula_resize_types_assert_same(
		$modula_resize_types_resized,
		$modula_resize_types_item['img_attributes']['src'] ?? null,
		"{$modula_resize_types_type}: the tile shows the grid image size"
	);

	$modula_resize_types_item = modula_resize_types_run( 'process_grid_settings', $modula_resize_types_type );
	modula_resize_types_assert_same(
		array( true, true ),
		array( $modula_resize_types_item['custom_grid'] ?? false, $modula_resize_types_item['crop'] ?? false ),
		"{$modula_resize_types_type}: custom grid size and crop flags are set"
	);
}

$modula_resize_types_item = modula_resize_types_run( 'process_image_sizes', 'slider' );
modula_resize_types_assert_same(
	null,
	$modula_resize_types_item['img_attributes']['src'] ?? null,
	'slider: not resized to the grid image size'
);

if ( $modula_resize_types_failures ) {
	echo "\n{$modula_resize_types_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
