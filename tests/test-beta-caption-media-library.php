<?php
/**
 * CLI tests: a Beta gallery caption is the Media Library Caption (`post_excerpt`).
 *
 * Covers the write (per-row patch and full-list save share it), the row built when
 * an image joins a gallery, and the overlay that reloads a row after a write.
 * The Media Library Description (`post_content`) is never read or written.
 *
 * php tests/test-beta-caption-media-library.php
 *
 * @package Modula
 */

$modula_caption_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_caption_assert_same( $expected, $actual, $msg ) {
	global $modula_caption_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_caption_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

// In-memory attachments and minimal WordPress stubs.
$GLOBALS['modula_caption_posts'] = array();
$GLOBALS['modula_caption_meta']  = array();

/**
 * Reset the in-memory Media Library to one attachment.
 *
 * @param int    $id      Attachment ID.
 * @param string $caption Media Library Caption (post_excerpt).
 * @param string $content Media Library Description (post_content).
 * @return void
 */
function modula_caption_seed_attachment( $id, $caption, $content ) {
	$GLOBALS['modula_caption_posts'] = array(
		$id => array(
			'ID'           => $id,
			'post_type'    => 'attachment',
			'post_title'   => 'Attachment ' . $id,
			'post_excerpt' => $caption,
			'post_content' => $content,
		),
	);
	$GLOBALS['modula_caption_meta']  = array();
}

function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
}

function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
}

function apply_filters( $hook, $value, ...$args ) {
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

function wp_kses_post( $value ) {
	return $value;
}

function wp_slash( $value ) {
	return $value;
}

function wp_unslash( $value ) {
	return $value;
}

function esc_url_raw( $value ) {
	return $value;
}

function __( $text, $domain = 'default' ) {
	return $text;
}

function esc_html__( $text, $domain = 'default' ) {
	return $text;
}

function _n( $single, $plural, $number, $domain = 'default' ) {
	return 1 === $number ? $single : $plural;
}

function wp_get_current_user() {
	return (object) array( 'ID' => 1 );
}

function current_user_can( $capability, ...$args ) {
	return true;
}

function is_wp_error( $thing ) {
	return false;
}

function get_post( $id ) {
	$id = (int) $id;
	return isset( $GLOBALS['modula_caption_posts'][ $id ] ) ? (object) $GLOBALS['modula_caption_posts'][ $id ] : null;
}

function get_post_type( $id ) {
	$post = get_post( $id );
	return $post ? $post->post_type : false;
}

function wp_update_post( $data, $wp_error = false ) {
	$id = (int) $data['ID'];
	foreach ( $data as $key => $value ) {
		$GLOBALS['modula_caption_posts'][ $id ][ $key ] = $value;
	}
	return $id;
}

function get_post_meta( $id, $key = '', $single = false ) {
	return $GLOBALS['modula_caption_meta'][ (int) $id ][ $key ] ?? '';
}

function update_post_meta( $id, $key, $value ) {
	$GLOBALS['modula_caption_meta'][ (int) $id ][ $key ] = $value;
	return true;
}

require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-attachment-text-write.php';
require_once dirname( __DIR__ ) . '/includes/admin/helpers/class-modula-gallery-upload.php';

$modula_caption_upload = Modula_Gallery_Upload::get_instance();

// Write: a gallery caption lands in Caption; Description is untouched.
modula_caption_seed_attachment( 105, '', 'Old description' );
$modula_caption_upload->apply_modula_media_fields_to_attachment( 105, array( 'description' => '<h3>Project</h3><p>Text</p>' ) );
modula_caption_assert_same( '<h3>Project</h3><p>Text</p>', get_post( 105 )->post_excerpt, 'a saved caption lands in the Media Library Caption' );
modula_caption_assert_same( 'Old description', get_post( 105 )->post_content, 'a saved caption leaves the Media Library Description unchanged' );

// Write: an empty caption never clears a non-empty Caption.
modula_caption_seed_attachment( 105, 'Kept caption', '' );
$modula_caption_upload->apply_modula_media_fields_to_attachment( 105, array( 'description' => '' ) );
modula_caption_assert_same( 'Kept caption', get_post( 105 )->post_excerpt, 'an empty caption does not clear the Media Library Caption' );

// Add: a row joining a gallery takes its caption from Caption, never from Description.
modula_caption_seed_attachment( 106, 'Library caption', 'Library description' );
$modula_caption_row = $modula_caption_upload->build_attachment_image_row( 116, 106, false );
modula_caption_assert_same( 'Library caption', $modula_caption_row['description'], 'build_attachment_image_row fills the row caption from Caption' );

$modula_caption_rows = $modula_caption_upload->rest_add_images_payload( 116, array( 106 ) );
modula_caption_assert_same( 'Library caption', $modula_caption_rows[106]['description'] ?? null, 'rest_add_images_payload fills the row caption from Caption' );

// Overlay: after a write, the row reloads its caption from Caption.
modula_caption_seed_attachment( 107, 'Saved caption', 'Unrelated description' );
$modula_caption_row = $modula_caption_upload->overlay_modula_row_attachment_text_from_post(
	array(
		'id'          => 107,
		'description' => 'Typed',
	),
	107
);
modula_caption_assert_same( 'Saved caption', $modula_caption_row['description'], 'the overlay reloads the row caption from Caption' );

// Overlay: an explicit gallery clear stays empty although Caption keeps its text.
$modula_caption_row = $modula_caption_upload->overlay_modula_row_attachment_text_from_post(
	array(
		'id'          => 107,
		'description' => '',
	),
	107,
	array( 'description' )
);
modula_caption_assert_same( '', $modula_caption_row['description'], 'an explicit gallery clear keeps the row caption empty' );

// Full-list save: every row's caption lands in Caption; Description is untouched.
// Loaded here: once Meta_Sync exists, the add-row cases above would read v2 settings.
require_once dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';
require_once dirname( __DIR__ ) . '/includes/v2/class-meta-sync.php';
modula_caption_seed_attachment( 108, '', 'Customer description' );
$modula_caption_saved = \Modula\V2\Meta_Sync::sync_merged_items_attachment_text_fields(
	array(
		array(
			'id'          => 108,
			'title'       => 'Attachment 108',
			'description' => 'Customer description',
		),
	),
	116
);
modula_caption_assert_same( 'Customer description', get_post( 108 )->post_excerpt, 'a full-list save moves the row caption into Caption' );
modula_caption_assert_same( 'Customer description', get_post( 108 )->post_content, 'a full-list save leaves Description unchanged' );
modula_caption_assert_same( 'Customer description', $modula_caption_saved[0]['description'], 'the saved row keeps its caption' );

if ( $modula_caption_failures ) {
	echo "\n{$modula_caption_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
