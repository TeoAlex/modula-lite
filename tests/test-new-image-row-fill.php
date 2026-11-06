<?php
/**
 * CLI tests: a row joining a gallery goes through `modula_image_properties`.
 *
 * Extensions fill a new row from its attachment through that filter (Pro's EXIF
 * fills the camera, lens and the rest). They fill only the empty keys sanitizing
 * adds, so the filter must see the sanitized row.
 *
 * php tests/test-new-image-row-fill.php
 *
 * @package Modula
 */

$modula_new_row_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_new_row_assert_same( $expected, $actual, $msg ) {
	global $modula_new_row_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_new_row_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

// Minimal WordPress stubs.
$GLOBALS['modula_new_row_filters'] = array();

function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
}

function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	$GLOBALS['modula_new_row_filters'][ $hook ][] = $callback;
}

function apply_filters( $hook, $value, ...$args ) {
	if ( empty( $GLOBALS['modula_new_row_filters'][ $hook ] ) ) {
		return $value;
	}
	foreach ( $GLOBALS['modula_new_row_filters'][ $hook ] as $callback ) {
		$value = $callback( $value, ...$args );
	}
	return $value;
}

function absint( $value ) {
	return abs( (int) $value );
}

function sanitize_text_field( $value ) {
	return trim( (string) $value );
}

function wp_filter_post_kses( $value ) {
	return $value;
}

function esc_url_raw( $value ) {
	return $value;
}

function get_post( $id ) {
	return (object) array(
		'post_title'   => 'Attachment ' . $id,
		'post_excerpt' => '',
	);
}

function get_post_meta( $id, $key, $single = false ) {
	return '';
}

require_once dirname( __DIR__ ) . '/includes/admin/helpers/class-modula-gallery-upload.php';

$modula_new_row_upload = Modula_Gallery_Upload::get_instance();

// Without an extension, the row stays what sanitizing built.
$modula_new_row = $modula_new_row_upload->build_attachment_image_row( 7, 83, false );
modula_new_row_assert_same( 'Attachment 83', $modula_new_row['title'], 'the row keeps its attachment title' );
modula_new_row_assert_same( false, isset( $modula_new_row['exif_camera'] ), 'nothing is added without an extension' );

// An extension whitelists a key and fills it only when sanitizing left it empty.
add_filter(
	'modula_gallery_image_attributes',
	function ( $attributes ) {
		$attributes[] = 'exif_camera';
		return $attributes;
	}
);
add_filter(
	'modula_image_properties',
	function ( $image ) {
		if ( isset( $image['exif_camera'] ) && '' === $image['exif_camera'] ) {
			$image['exif_camera'] = 'Canon EOS R5';
		}
		return $image;
	}
);

$modula_new_row = $modula_new_row_upload->build_attachment_image_row( 7, 83, false );
modula_new_row_assert_same( 'Canon EOS R5', $modula_new_row['exif_camera'] ?? null, 'build_attachment_image_row fills from the extension' );

$modula_new_row_filled = apply_filters( 'modula_image_properties', array( 'exif_camera' => 'Typed by hand' ) );
modula_new_row_assert_same( 'Typed by hand', $modula_new_row_filled['exif_camera'], 'a value already on the row stays' );

if ( $modula_new_row_failures ) {
	echo "\n{$modula_new_row_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
