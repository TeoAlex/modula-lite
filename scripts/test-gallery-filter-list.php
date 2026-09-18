<?php
/**
 * CLI seam tests: gallery filter name list preserve + refill.
 *
 * php scripts/test-gallery-filter-list.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_gallery_filter_list_assert( $ok, $msg ) {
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

require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-gallery-filter-list.php';

modula_gallery_filter_list_assert(
	function_exists( 'modula_gallery_filter_list_is_placeholder_only' ),
	'modula_gallery_filter_list_is_placeholder_only is loadable'
);
modula_gallery_filter_list_assert(
	function_exists( 'modula_gallery_filter_list_from_images' ),
	'modula_gallery_filter_list_from_images is loadable'
);
modula_gallery_filter_list_assert(
	function_exists( 'modula_resolve_gallery_filter_list_save' ),
	'modula_resolve_gallery_filter_list_save is loadable'
);
modula_gallery_filter_list_assert(
	function_exists( 'modula_maybe_repair_gallery_filter_list' ),
	'modula_maybe_repair_gallery_filter_list is loadable'
);

// Placeholder detection.
modula_gallery_filter_list_assert(
	modula_gallery_filter_list_is_placeholder_only( array() ),
	'empty array is placeholder-only'
);
modula_gallery_filter_list_assert(
	modula_gallery_filter_list_is_placeholder_only( array( '' ) ),
	"[''] is placeholder-only"
);
modula_gallery_filter_list_assert(
	modula_gallery_filter_list_is_placeholder_only( array( '  ', '' ) ),
	'whitespace-only entries are placeholder-only'
);
modula_gallery_filter_list_assert(
	! modula_gallery_filter_list_is_placeholder_only( array( 'hello', 'world' ) ),
	'non-empty names are not placeholder-only'
);

/*
 * #2086-shaped fixture: gallery list wiped to [''], images still tagged.
 * Unique first-seen order across items.
 */
$wiped_images = array(
	array( 'id' => 1, 'filters' => 'hello,world' ),
	array( 'id' => 2, 'filters' => 'world' ),
	array( 'id' => 3, 'filters' => '' ),
	array( 'id' => 4, 'filters' => 'hello' ),
	array( 'id' => 5, 'filters' => 'extra' ),
);

$from_images = modula_gallery_filter_list_from_images( $wiped_images );
modula_gallery_filter_list_assert(
	array( 'hello', 'world', 'extra' ) === $from_images,
	'refill from image tags keeps unique first-seen order'
);

// Decode &#44; the same way Pro stores commas inside a filter name.
$comma_images = array(
	array( 'id' => 1, 'filters' => 'foo&#44;bar,baz' ),
);
modula_gallery_filter_list_assert(
	array( 'foo,bar', 'baz' ) === modula_gallery_filter_list_from_images( $comma_images ),
	'refill decodes &#44; inside image filter tags'
);

// Never had filters: empty list + no image tags → stay empty.
$never = modula_maybe_repair_gallery_filter_list( array( '' ), array( array( 'id' => 1, 'filters' => '' ) ) );
modula_gallery_filter_list_assert(
	false === $never['repaired'],
	'never-had-filters does not repair'
);
modula_gallery_filter_list_assert(
	modula_gallery_filter_list_is_placeholder_only( $never['list'] ),
	'never-had-filters list stays placeholder/empty'
);

// Automatic repair for wiped gallery.
$repaired = modula_maybe_repair_gallery_filter_list( array( '' ), $wiped_images );
modula_gallery_filter_list_assert(
	true === $repaired['repaired'],
	'wiped list with image tags is repaired'
);
modula_gallery_filter_list_assert(
	array( 'hello', 'world', 'extra' ) === $repaired['list'],
	'repaired list matches unique image tags'
);

// Healthy list is left alone.
$healthy = modula_maybe_repair_gallery_filter_list( array( 'hello', 'world' ), $wiped_images );
modula_gallery_filter_list_assert(
	false === $healthy['repaired'],
	'non-empty gallery list is not repaired'
);
modula_gallery_filter_list_assert(
	array( 'hello', 'world' ) === $healthy['list'],
	'healthy list is returned unchanged'
);

// Protect on save: missing key leaves existing non-empty list.
$existing = array( 'hello', 'world' );
$missing  = modula_resolve_gallery_filter_list_save( null, $existing, false );
modula_gallery_filter_list_assert(
	array( 'hello', 'world' ) === $missing,
	'missing filters POST keeps existing non-empty list'
);

// Placeholder overwrite of non-empty → protect.
$placeholder = modula_resolve_gallery_filter_list_save( array( '' ), $existing, true );
modula_gallery_filter_list_assert(
	array( 'hello', 'world' ) === $placeholder,
	"placeholder [''] does not wipe existing non-empty list"
);

// Explicit empty [] clears when key is present (intentional Beta clear).
$empty_arr = modula_resolve_gallery_filter_list_save( array(), $existing, true );
modula_gallery_filter_list_assert(
	array() === $empty_arr,
	'explicit empty [] clears when key is present (intentional)'
);

// Schema-default placeholder must not be confused with intentional [] clear.
$schema_default_vs_clear = modula_resolve_gallery_filter_list_save( array( '' ), $existing, true );
modula_gallery_filter_list_assert(
	array( 'hello', 'world' ) === $schema_default_vs_clear,
	"schema default [''] is not treated as intentional clear"
);

// Valid non-empty replaces.
$replaced = modula_resolve_gallery_filter_list_save( array( 'a', 'b' ), $existing, true );
modula_gallery_filter_list_assert(
	array( 'a', 'b' ) === $replaced,
	'valid non-empty list replaces stored list'
);

// Empty existing + placeholder incoming allowed (new gallery / never had).
$new_gallery = modula_resolve_gallery_filter_list_save( array( '' ), array( '' ), true );
modula_gallery_filter_list_assert(
	modula_gallery_filter_list_is_placeholder_only( $new_gallery ),
	'placeholder on empty existing is allowed'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll gallery filter list tests passed.\n";
exit( 0 );
