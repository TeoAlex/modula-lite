<?php
/**
 * Beta caption fixtures (beta-caption-media-library ticket 06) within the shared
 * WordPress fixture lock. Invoked only by wordpress.php; all content belongs to this run.
 *
 * Two attachments of its own (their text is changed by the spec, so the shared catalog's
 * stay untouched), both with no alt text:
 * - edited: in the `edited` Beta gallery; the spec types its caption in the gallery editor.
 * - legacy: in the `legacy` Beta gallery, saved as before the caption remap: the row
 *           caption is also the Media Library Description, and the Caption is empty.
 *
 * With Pro, a classic album and a Beta album (Album visitor frontend) hold both galleries,
 * with Lightbox, Show title and Show caption on. The setup doesn't call the code under
 * test, so the same fixture runs on the code from before the remap (red, then green).
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! isset( $state['run'] ) || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) {
	exit( 1 );
}

function modula_e2e_beta_caption_assert( $condition, $message ) {
	if ( ! $condition ) {
		WP_CLI::error( $message );
	}
}

$users = get_users(
	array(
		'meta_key'   => $marker,
		'meta_value' => $run,
		'login__in'  => array( $run ),
		'fields'     => 'ID',
	)
);
modula_e2e_beta_caption_assert( 1 === count( $users ), 'Expected one test-owned actor.' );
wp_set_current_user( $users[0] );

$mode    = getenv( 'MODULA_E2E_MODE' );
$catalog = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
$source  = get_attached_file( $catalog['attachments'][0]['id'] );
$folder  = wp_upload_dir()['basedir'] . '/' . $run;
$legacy  = '<strong>Legacy</strong> caption ' . $mode;

/**
 * @param string $name   File and title suffix.
 * @param string $source Catalog image to copy.
 * @param string $folder Run upload folder.
 * @return int Attachment id, with no alt text, Caption or Description.
 */
function modula_e2e_beta_caption_attachment( $name, $source, $folder ) {
	$run    = getenv( 'MODULA_E2E_RUN' );
	$marker = '_modula_wordpress_e2e_run';
	$file   = $folder . '/beta-caption-' . $name . '-' . getenv( 'MODULA_E2E_MODE' ) . '.jpg';
	modula_e2e_beta_caption_assert( copy( $source, $file ), "Could not copy the {$name} image." );
	$id = wp_insert_attachment(
		array(
			'post_title'     => 'Beta caption ' . $name . ' ' . getenv( 'MODULA_E2E_MODE' ),
			'post_status'    => 'inherit',
			'post_mime_type' => 'image/jpeg',
			'meta_input'     => array( $marker => $run ),
		),
		$file,
		0,
		true
	);
	modula_e2e_beta_caption_assert( ! is_wp_error( $id ), "Could not insert the {$name} attachment." );
	wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $file ) );
	return $id;
}

/**
 * @param string $name          Title suffix.
 * @param int    $attachment_id The gallery's one image.
 * @param string $caption       Row caption (`description`), stored without touching the attachment.
 * @return int Beta gallery id, with the Fancybox lightbox showing captions.
 */
function modula_e2e_beta_caption_gallery( $name, $attachment_id, $caption ) {
	$id = modula_e2e_insert(
		array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'post_title'  => 'Beta caption ' . $name . ' gallery ' . getenv( 'MODULA_E2E_MODE' ),
			'meta_input'  => array( '_modula_beta' => '1' ),
		)
	);
	\Modula\V2\Meta_Sync::ensure_default_settings( $id );
	$patched = \Modula\V2\Settings\Writer::patch(
		$id,
		array(
			'lightbox' => array(
				'lightbox'    => 'fancybox',
				'showCaption' => true,
			),
		)
	);
	modula_e2e_beta_caption_assert( ! is_wp_error( $patched ), "The {$name} gallery lightbox must save." );
	$saved = \Modula\V2\Meta_Sync::persist_merged_gallery_items(
		$id,
		array(
			array(
				'id'          => $attachment_id,
				'title'       => get_post_field( 'post_title', $attachment_id ),
				'alt'         => '',
				'description' => $caption,
			),
		),
		false
	);
	modula_e2e_beta_caption_assert( true === $saved, "The {$name} gallery items must save." );
	return $id;
}

$edited_id  = modula_e2e_beta_caption_attachment( 'edited', $source, $folder );
$legacy_id  = modula_e2e_beta_caption_attachment( 'legacy', $source, $folder );
$galleries  = array(
	'edited' => modula_e2e_beta_caption_gallery( 'edited', $edited_id, '' ),
	'legacy' => modula_e2e_beta_caption_gallery( 'legacy', $legacy_id, $legacy ),
);
$legacy_row = \Modula\V2\Meta_Sync::get_images_v2( $galleries['legacy'] );
modula_e2e_beta_caption_assert( 1 === count( $legacy_row ) && '' !== $legacy_row[0]['description'], 'The legacy row must keep its caption.' );
// What the gallery editor stored before the remap: the row copy in the Description, no Caption.
$updated = wp_update_post(
	array(
		'ID'           => $legacy_id,
		'post_excerpt' => '',
		'post_content' => $legacy_row[0]['description'],
	),
	true
);
modula_e2e_beta_caption_assert( ! is_wp_error( $updated ), 'The legacy Description must save.' );
clean_post_cache( $legacy_id );
modula_e2e_beta_caption_assert( '' === get_post_field( 'post_excerpt', $legacy_id ) && get_post_field( 'post_content', $legacy_id ) === $legacy_row[0]['description'], 'The legacy attachment must hold its caption in the Description only.' );

$pages = array(
	'legacyGallery' => modula_e2e_insert(
		array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_title'   => 'Beta caption legacy gallery ' . $mode,
			'post_content' => '[modula id="' . $galleries['legacy'] . '"]',
		)
	),
);

$albums = array();
if ( 'pro' === $mode ) {
	$members = array();
	foreach ( $galleries as $name => $gallery_id ) {
		$members[] = array(
			'id'           => $gallery_id,
			'itemType'     => 'modula-gallery',
			'title'        => 'Beta caption ' . $name,
			'cover'        => 'edited' === $name ? $edited_id : $legacy_id,
			'shuffleCover' => '0',
			'width'        => 4,
			'height'       => 3,
		);
	}
	// The repro's album settings: Lightbox, Show title and Show caption on.
	$album_settings = array(
		'album_type'         => 'grid',
		'type'               => '2',
		'gutter'             => 10,
		'merge_items'        => '1',
		'enable_lightbox'    => '1',
		'show_image_title'   => '1',
		'show_image_caption' => '1',
		'lightbox_toolbar'   => '1',
		'lightbox_close'     => '1',
		'enable_thumbs'      => '0',
	);
	foreach ( array( 'classic' => array(), 'beta' => array( '_modula_beta' => 1 ) ) as $kind => $flags ) {
		$album_id = modula_e2e_insert(
			array(
				'post_type'   => 'modula-album',
				'post_status' => 'publish',
				'post_title'  => 'Beta caption ' . $kind . ' album',
				'meta_input'  => array_merge( array( 'modula-album-galleries' => $members ), $flags ),
			)
		);
		// After the insert, as the Album visitor seed does: the save hooks store no grouped settings.
		update_post_meta( $album_id, 'modula-album-settings', $album_settings );
		$albums[ $kind ]          = $album_id;
		$pages[ $kind . 'Album' ] = modula_e2e_insert(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => 'Beta caption ' . $kind . ' album',
				'post_content' => '[modula-album id="' . $album_id . '"]',
			)
		);
	}
}

$editor = static function ( $gallery_id ) {
	return admin_url( 'post.php?post=' . $gallery_id . '&action=edit' );
};
modula_e2e_output(
	array(
		'attachments' => array(
			'edited' => array(
				'id'    => $edited_id,
				'title' => get_post_field( 'post_title', $edited_id ),
			),
			'legacy' => array(
				'id'          => $legacy_id,
				'title'       => get_post_field( 'post_title', $legacy_id ),
				'description' => $legacy_row[0]['description'],
			),
		),
		'galleries'   => array(
			'edited' => array(
				'id'     => $galleries['edited'],
				'editor' => $editor( $galleries['edited'] ),
			),
			'legacy' => array(
				'id'     => $galleries['legacy'],
				'editor' => $editor( $galleries['legacy'] ),
			),
		),
		'albums'      => $albums,
		'pages'       => array_map( 'get_permalink', $pages ),
	)
);
