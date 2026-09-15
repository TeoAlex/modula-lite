<?php
/**
 * WP integration seam: empty gallery sync must not wipe Media Library text.
 * Explicit gallery clears must persist '' on the gallery row after overlay.
 *
 * Run via Local / wp-cli:
 *   wp eval-file scripts/test-attachment-text-write-writers.php
 *
 * @package Modula
 */

if ( ! defined( 'ABSPATH' ) ) {
	fwrite( STDERR, "Run with: wp eval-file scripts/test-attachment-text-write-writers.php\n" );
	exit( 1 );
}

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_attachment_writers_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

require_once MODULA_PATH . 'includes/core/helpers/modula-attachment-text-write.php';
require_once MODULA_PATH . 'includes/admin/helpers/class-modula-gallery-upload.php';
require_once MODULA_PATH . 'includes/admin/cpt/class-modula-cpt.php';

$admins = get_users(
	array(
		'role'   => 'administrator',
		'number' => 1,
	)
);
if ( empty( $admins ) ) {
	fwrite( STDERR, "Need an administrator user.\n" );
	exit( 1 );
}
wp_set_current_user( $admins[0]->ID );

$ids = get_posts(
	array(
		'post_type'      => 'attachment',
		'post_mime_type' => 'image',
		'post_status'    => 'inherit',
		'posts_per_page' => 1,
		'fields'         => 'ids',
	)
);
if ( empty( $ids ) ) {
	fwrite( STDERR, "Need at least one image attachment.\n" );
	exit( 1 );
}

$attachment_id = (int) $ids[0];
$orig_alt      = get_post_meta( $attachment_id, '_wp_attachment_image_alt', true );
$orig_excerpt  = get_post_field( 'post_excerpt', $attachment_id );
$orig_content  = get_post_field( 'post_content', $attachment_id );
$orig_title    = get_the_title( $attachment_id );

$marker_alt     = 'WRITER_ALT_' . time();
$marker_caption = 'WRITER_CAP_' . time();
$marker_desc    = 'WRITER_DESC_' . time();

update_post_meta( $attachment_id, '_wp_attachment_image_alt', $marker_alt );
wp_update_post(
	array(
		'ID'           => $attachment_id,
		'post_excerpt' => $marker_caption,
		'post_content' => $marker_desc,
	)
);

$upload = Modula_Gallery_Upload::get_instance();
$upload->apply_modula_media_fields_to_attachment(
	$attachment_id,
	array(
		'alt'         => '',
		'description' => '',
		'title'       => $orig_title,
	)
);

modula_attachment_writers_assert(
	get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) === $marker_alt,
	'v2 writer leaves non-empty alt when sync sends empty'
);
modula_attachment_writers_assert(
	get_post_field( 'post_content', $attachment_id ) === $marker_desc,
	'v2 writer leaves non-empty post_content when sync sends empty description'
);

$ref = new ReflectionClass( 'Modula_CPT' );
$cpt = $ref->newInstanceWithoutConstructor();
$m   = $ref->getMethod( 'process_chunk' );
$m->setAccessible( true );
$m->invoke(
	$cpt,
	array(
		array(
			'id'          => $attachment_id,
			'title'       => $orig_title,
			'alt'         => '',
			'description' => '',
		),
	)
);

modula_attachment_writers_assert(
	get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) === $marker_alt,
	'classic process_chunk leaves non-empty alt when sync sends empty'
);
modula_attachment_writers_assert(
	get_post_field( 'post_excerpt', $attachment_id ) === $marker_caption,
	'classic process_chunk leaves non-empty caption when sync sends empty description'
);

$upload->apply_modula_media_fields_to_attachment(
	$attachment_id,
	array(
		'alt' => 'WRITER_NEW_ALT',
	)
);
modula_attachment_writers_assert(
	get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) === 'WRITER_NEW_ALT',
	'v2 writer still applies non-empty alt'
);

// Gallery clear + ML protect: empty sync leaves ML, overlay keeps gallery row empty.
$clear_marker_alt  = 'CLEAR_ALT_' . time();
$clear_marker_desc = 'CLEAR_DESC_' . time();
update_post_meta( $attachment_id, '_wp_attachment_image_alt', $clear_marker_alt );
wp_update_post(
	array(
		'ID'           => $attachment_id,
		'post_content' => $clear_marker_desc,
	)
);

$media_subset = array(
	'title'       => '',
	'alt'         => '',
	'description' => '',
);
$upload->apply_modula_media_fields_to_attachment( $attachment_id, $media_subset );
$row = $upload->overlay_modula_row_attachment_text_from_post(
	array(
		'id'          => $attachment_id,
		'title'       => 'stale',
		'alt'         => 'stale',
		'description' => 'stale',
	),
	$attachment_id,
	modula_attachment_text_keys_explicitly_cleared( $media_subset )
);

modula_attachment_writers_assert(
	get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) === $clear_marker_alt,
	'gallery clear leaves non-empty ML alt intact'
);
modula_attachment_writers_assert(
	get_post_field( 'post_content', $attachment_id ) === $clear_marker_desc,
	'gallery clear leaves non-empty ML description intact'
);
modula_attachment_writers_assert(
	isset( $row['title'] ) && '' === $row['title'],
	'overlay keeps explicit empty gallery title'
);
modula_attachment_writers_assert(
	isset( $row['alt'] ) && '' === $row['alt'],
	'overlay keeps explicit empty gallery alt'
);
modula_attachment_writers_assert(
	isset( $row['description'] ) && '' === $row['description'],
	'overlay keeps explicit empty gallery description'
);

update_post_meta( $attachment_id, '_wp_attachment_image_alt', $orig_alt );
wp_update_post(
	array(
		'ID'           => $attachment_id,
		'post_excerpt' => $orig_excerpt,
		'post_content' => $orig_content,
	)
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll attachment text writer integration tests passed.\n";
exit( 0 );
