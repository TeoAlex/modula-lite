<?php
/**
 * CLI tests: the visitor pagination mode per gallery type, the PHP mirror of
 * isInfiniteScrollSupportedForGalleryType() in galleryLayoutEditorSupport.js
 * (Bento spec, ticket 04).
 *
 * Seam: Shortcode::resolve_pagination_mode(), which picks the mode the visitor
 * bootstrap sends. Bento allows infinite scroll and load more; Creative on
 * Classic tiles still refuses infinite scroll.
 *
 * php tests/test-gallery-type-editor-support.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.PHP.DevelopmentFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.

$modula_support_failures = 0;

/**
 * Strict equality assertion that prints both values on failure.
 *
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_support_assert_same( $expected, $actual, $msg ) {
	global $modula_support_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_support_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

require dirname( __DIR__ ) . '/includes/v2/shortcode/class-shortcode.php';

/**
 * The visitor pagination mode for a gallery type, through the private resolver
 * (the constructor registers WordPress hooks, so it is skipped).
 *
 * @param string               $type       Gallery type.
 * @param array<string, mixed> $pagination Grouped pagination settings.
 * @param array<string, mixed> $grouped    Grouped settings.
 * @return string
 */
function modula_support_pagination_mode( $type, array $pagination, array $grouped = array() ) {
	$class     = new ReflectionClass( \Modula\V2\Shortcode\Shortcode::class );
	$shortcode = $class->newInstanceWithoutConstructor();
	$resolve   = $class->getMethod( 'resolve_pagination_mode' );
	$resolve->setAccessible( true );
	return $resolve->invoke( $shortcode, true, $type, $pagination, $grouped, array() );
}

modula_support_assert_same(
	'infinite-scroll',
	modula_support_pagination_mode( 'bento', array( 'enableInfiniteScroll' => true ) ),
	'Bento allows infinite scroll'
);
modula_support_assert_same(
	'load-more',
	modula_support_pagination_mode( 'bento', array( 'enableLoadMore' => true ) ),
	'Bento allows load more'
);
modula_support_assert_same(
	'page',
	modula_support_pagination_mode(
		'creative-gallery',
		array( 'enableInfiniteScroll' => true ),
		array( 'general' => array( 'creativeEngine' => 'packery' ) )
	),
	'Creative on Classic tiles still refuses infinite scroll'
);

echo 0 === $modula_support_failures ? "\nAll gallery type editor support tests passed.\n" : "\n{$modula_support_failures} failure(s).\n";
exit( 0 === $modula_support_failures ? 0 : 1 );
