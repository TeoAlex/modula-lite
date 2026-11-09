<?php
/**
 * CLI tests: gallery types without filter/pagination chrome match the shared JS runtime.
 *
 * php tests/test-modern-gallery-chrome-types.php
 *
 * @package Modula
 */

$modula_chrome_types_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_chrome_types_test_assert( $ok, $msg ) {
	global $modula_chrome_types_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_chrome_types_failures;
	echo "FAIL - {$msg}\n";
}

/**
 * Members of a `new Set([...])` constant in a JS source file.
 *
 * @param string $source JS source.
 * @param string $name   Constant name.
 * @return array<int, string>|null Sorted members, or null when the constant is missing.
 */
function modula_chrome_types_test_js_set( $source, $name ) {
	$pattern = '/export const ' . preg_quote( $name, '/' ) . '\s*=\s*new Set\(\s*\[([^\]]*)\]/';
	if ( ! preg_match( $pattern, $source, $match ) ) {
		return null;
	}
	preg_match_all( "/'([^']+)'/", $match[1], $members );
	$types = $members[1];
	sort( $types );
	return $types;
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require dirname( __DIR__ ) . '/includes/v2/class-modern-gallery.php';

use Modula\V2\Modern_Gallery;

$modula_server_types = Modern_Gallery::TYPES_WITHOUT_FILTER_PAGINATION_CHROME;
sort( $modula_server_types );

foreach ( array( 'slider', 'story', 'showcase', 'template', 'freeform', 'parallax-masonry', 'bnb', 'video' ) as $modula_type ) {
	modula_chrome_types_test_assert(
		Modern_Gallery::is_type_without_filter_pagination_chrome( $modula_type ),
		"{$modula_type} has no filter/pagination chrome"
	);
}

foreach ( array( 'grid', 'custom-grid', 'creative-gallery', 'justified-grid', 'polaroid', 'bento', '' ) as $modula_type ) {
	modula_chrome_types_test_assert(
		! Modern_Gallery::is_type_without_filter_pagination_chrome( $modula_type ),
		"'{$modula_type}' keeps filter/pagination chrome"
	);
}

// Local repo file read by a CLI test; no WordPress filesystem API is loaded here.
$modula_js_source = file_get_contents( dirname( __DIR__ ) . '/apps/gallery-shared/constants/galleryLayoutDefaults.js' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
foreach ( array( 'GALLERY_TYPES_WITHOUT_FILTERS', 'GALLERY_TYPES_WITHOUT_PAGINATION' ) as $modula_js_name ) {
	modula_chrome_types_test_assert(
		modula_chrome_types_test_js_set( (string) $modula_js_source, $modula_js_name ) === $modula_server_types,
		"server list matches {$modula_js_name}"
	);
}

exit( $modula_chrome_types_failures > 0 ? 1 : 0 );
