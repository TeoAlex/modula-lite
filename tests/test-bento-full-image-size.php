<?php
/**
 * CLI tests: which bootstrap items carry their attachment's Full size
 * (`fullImageSize`).
 *
 * Bento shapes a tile from the photo's proportions. The tile file can be cropped
 * to the grid image size (custom size with crop, or a hard-cropped registered
 * size), so Bento visitor items carry the Full size as settings-editor preview
 * items already do; other visitor items do not.
 *
 * Seam: Shortcode's private item steps through reflection (the constructor
 * registers WordPress hooks, so it is skipped), with a stub attachment
 * metadata source.
 *
 * php tests/test-bento-full-image-size.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.PHP.DevelopmentFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.

$modula_full_size_failures = 0;

/**
 * Strict equality assertion that prints both values on failure.
 *
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_full_size_assert_same( $expected, $actual, $msg ) {
	global $modula_full_size_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_full_size_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

/**
 * Attachment metadata stub: attachment 7 is a 1000×1500 portrait.
 *
 * @param int $attachment_id Attachment ID.
 * @return array<string, int>|false
 */
function wp_get_attachment_metadata( $attachment_id ) {
	return 7 === $attachment_id ? array(
		'width'  => 1000,
		'height' => 1500,
	) : false;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

require dirname( __DIR__ ) . '/includes/v2/shortcode/class-shortcode.php';

/**
 * Run the bootstrap Full size step for one display context and gallery type.
 *
 * @param string $context `public` or `settings_editor`.
 * @param string $type    Gallery type.
 * @return array<int, mixed> Items after the step.
 */
function modula_full_size_items( $context, $type ) {
	$class     = new ReflectionClass( \Modula\V2\Shortcode\Shortcode::class );
	$shortcode = $class->newInstanceWithoutConstructor();
	$step      = $class->getMethod( 'with_full_image_size' );
	$step->setAccessible( true );
	$items = array(
		array(
			'id'            => 7,
			'imgAttributes' => array(
				'width'  => 800,
				'height' => 600,
			),
		),
		array( 'id' => 'block-1' ),
	);
	return $step->invoke( $shortcode, $items, array( 'type' => $type ), $context );
}

$modula_full_size_portrait = array(
	'width'  => 1000,
	'height' => 1500,
);

$modula_full_size_items = modula_full_size_items( 'public', 'bento' );
modula_full_size_assert_same( $modula_full_size_portrait, $modula_full_size_items[0]['fullImageSize'] ?? null, 'Bento visitor items carry the Full size' );
modula_full_size_assert_same( false, isset( $modula_full_size_items[1]['fullImageSize'] ), 'an item without an attachment gets no Full size' );

$modula_full_size_items = modula_full_size_items( 'settings_editor', 'slider' );
modula_full_size_assert_same( $modula_full_size_portrait, $modula_full_size_items[0]['fullImageSize'] ?? null, 'settings-editor preview items still carry the Full size' );

$modula_full_size_items = modula_full_size_items( 'public', 'grid' );
modula_full_size_assert_same( false, isset( $modula_full_size_items[0]['fullImageSize'] ), 'other visitor items do not' );

echo 0 === $modula_full_size_failures ? "\nAll Full size tests passed.\n" : "\n{$modula_full_size_failures} failure(s).\n";
exit( 0 === $modula_full_size_failures ? 0 : 1 );
