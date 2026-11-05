<?php
/**
 * Item link XSS fixtures within the shared WordPress fixture lock.
 * Invoked only by wordpress.php; all content belongs to this run.
 *
 * Per click mode it makes two Beta galleries with one catalog image:
 * - saved:  its `javascript:` link went through the merged-items save, which
 *           must store '' (checked here).
 * - legacy: the payload is written into the stored rows directly, as a link
 *           saved before the fix; the visitor must still never get it as an
 *           href or a lightbox follow URL (checked by the spec).
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! isset( $state['run'] ) || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) {
	exit( 1 );
}

function modula_e2e_link_assert( $condition, $message ) {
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
modula_e2e_link_assert( 1 === count( $users ), 'Expected one test-owned actor.' );
wp_set_current_user( $users[0] );
rest_get_server();

$catalog       = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
$attachment_id = $catalog['attachments'][0]['id'];
$payload       = 'javascript:window.__modulaItemLinkXss=1';
// Same length and no slash, so it can replace the payload inside serialized and JSON meta.
$placeholder = 'mailto:' . str_repeat( 'a', strlen( $payload ) - strlen( 'mailto:' ) );

/**
 * @param string $title Gallery title suffix.
 * @param string $mode  Lightbox click mode.
 * @param string $link  Item link to save.
 * @return int Gallery id.
 */
function modula_e2e_link_gallery( $title, $mode, $link, $author, $attachment_id ) {
	$id = modula_e2e_insert(
		array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'post_title'  => 'item link ' . $title . ' ' . getenv( 'MODULA_E2E_MODE' ),
			'post_author' => $author,
			'meta_input'  => array( '_modula_beta' => '1' ),
		)
	);
	\Modula\V2\Meta_Sync::ensure_default_settings( $id );
	$patched = \Modula\V2\Settings\Writer::patch( $id, array( 'lightbox' => array( 'lightbox' => $mode ) ) );
	modula_e2e_link_assert( ! is_wp_error( $patched ) && $mode === $patched['lightbox']['lightbox'], "Click mode {$mode} must save." );
	$saved = \Modula\V2\Meta_Sync::persist_merged_gallery_items(
		$id,
		array(
			array(
				'id'   => $attachment_id,
				'link' => $link,
			),
		),
		false
	);
	modula_e2e_link_assert( true === $saved, "Gallery {$title} items must save." );
	return $id;
}

$galleries = array();
foreach ( array( 'external-url', 'fancybox', 'lightbox-prefer-url' ) as $mode ) {
	$saved_id = modula_e2e_link_gallery( 'saved ' . $mode, $mode, $payload, $users[0], $attachment_id );
	$rows     = \Modula\V2\Meta_Sync::get_images_v2( $saved_id );
	modula_e2e_link_assert( 1 === count( $rows ) && '' === $rows[0]['link'], "The merged save must store '' for an unsafe link ({$mode})." );

	$legacy_id = modula_e2e_link_gallery( 'legacy ' . $mode, $mode, $placeholder, $users[0], $attachment_id );
	global $wpdb;
	$wpdb->query(
		$wpdb->prepare(
			"UPDATE {$wpdb->postmeta} SET meta_value = REPLACE( meta_value, %s, %s ) WHERE post_id = %d AND meta_key IN ( 'modula-images', 'modula_images_v2' )",
			$placeholder,
			$payload,
			$legacy_id
		)
	);
	wp_cache_delete( $legacy_id, 'post_meta' );
	$legacy_rows = \Modula\V2\Meta_Sync::get_images_v2( $legacy_id );
	$classic     = get_post_meta( $legacy_id, 'modula-images', true );
	modula_e2e_link_assert( 1 === count( $legacy_rows ) && $payload === $legacy_rows[0]['link'], "The legacy gallery must hold the payload in its v2 rows ({$mode})." );
	modula_e2e_link_assert( is_array( $classic ) && $payload === $classic[0]['link'], "The legacy gallery must hold the payload in modula-images ({$mode})." );

	$galleries[] = array(
		'mode'   => $mode,
		'saved'  => $saved_id,
		'legacy' => $legacy_id,
	);
}

$content = '';
foreach ( $galleries as $gallery ) {
	$content .= '[modula id="' . $gallery['saved'] . '"]' . "\n\n" . '[modula id="' . $gallery['legacy'] . '"]' . "\n\n";
}
$page_id = modula_e2e_insert(
	array(
		'post_type'    => 'page',
		'post_status'  => 'publish',
		'post_title'   => 'item link visitor',
		'post_content' => $content,
	)
);

modula_e2e_output(
	array(
		'payload'       => $payload,
		'galleries'     => $galleries,
		'attachment_id' => $attachment_id,
		'page'          => get_permalink( $page_id ),
		'editor_url'    => admin_url( 'post.php?post=' . $galleries[0]['saved'] . '&action=edit' ),
	)
);
