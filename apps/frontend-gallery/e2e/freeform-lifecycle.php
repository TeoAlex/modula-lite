<?php
/** Focused lifecycle checks using the shared run's owned gallery and actor. */

use Modula\V2\Beta_Settings;
use Modula\V2\Meta_Sync;
use Modula\V2\Settings\Writer;
use Modula\Bound_Gallery\Bound_Gallery;
use WPChill\Folders\Rest\Folders_Controller;
use Modula_Pro\Extensions\Defaults\Utils\Preset_Storage;

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( 1 );
}

$gallery_id = absint( getenv( 'MODULA_E2E_GALLERY' ) );
if ( ! $gallery_id || get_post_meta( $gallery_id, $marker, true ) !== $run ) {
	WP_CLI::error( 'Owned gallery required.' );
}
if ( 'freeform-snapshot' === $action ) {
	modula_e2e_output( array(
		'settings' => get_post_meta( $gallery_id, Meta_Sync::SETTINGS_V2_META_KEY, true ),
		'flat' => get_post_meta( $gallery_id, 'modula-settings', true ),
		'rows' => Meta_Sync::get_images_v2( $gallery_id ),
		'imagesMeta' => get_post_meta( $gallery_id, Meta_Sync::IMAGES_V2_META_KEY, true ),
	) );
	return;
}
$actor = get_user_by( 'login', $run );
if ( ! $actor ) {
	WP_CLI::error( 'Owned actor required.' );
}
wp_set_current_user( $actor->ID );
$settings = Meta_Sync::get_settings_v2( $gallery_id, false );

// Duplication uses the real operation and copies the ownership marker for cleanup.
$duplicate = modula_duplicate_gallery_create_duplicate( get_post( $gallery_id ) );
if ( is_wp_error( $duplicate ) || ! $duplicate ) {
	WP_CLI::error( 'Could not duplicate the owned gallery.' );
}
$copied           = Meta_Sync::get_settings_v2( $duplicate, false );
$edited_duplicate = Writer::patch( $duplicate, array( 'freeform' => array( 'placements' => array() ) ) );
if ( is_wp_error( $edited_duplicate ) || array() !== $edited_duplicate['freeform']['placements'] ) {
	WP_CLI::error( 'Could not edit the duplicate composition.' );
}
$original_after_duplicate_edit = Meta_Sync::get_settings_v2( $gallery_id, false );

// Reuse the real media-folder membership/derived catalog seam; all attachments are run-owned.
$source_rows = Meta_Sync::get_images_v2( $gallery_id );
$folder      = Folders_Controller::service()->create( array( 'name' => $run . '-freeform-source' ) );
if ( is_wp_error( $folder ) || empty( $folder['id'] ) ) {
	WP_CLI::error( 'Could not create the owned source folder.' );
}
$folder_id = (int) $folder['id'];
foreach ( array( $source_rows[0], $source_rows[1] ) as $row ) {
	if ( get_post_meta( $row['id'], $marker, true ) !== $run ) {
		WP_CLI::error( 'Owned source attachment required.' );
	}
}
$assigned = Folders_Controller::membership_service()->assign( array( 'folder_id' => $folder_id, 'object_id' => $source_rows[0]['id'] ) );
if ( is_wp_error( $assigned ) ) {
	WP_CLI::error( $assigned );
}
$bound_id = Bound_Gallery::create_from_media_folder( $folder_id );
if ( is_wp_error( $bound_id ) ) {
	WP_CLI::error( $bound_id );
}
update_post_meta( $bound_id, $marker, $run );
$source_placement = array( 'id' => $source_rows[0]['id'] . ':0', 'x' => 3, 'y' => 11, 'w' => 9, 'h' => 5, 'z' => 6 );
$initial_source   = Writer::patch( $bound_id, array( 'general' => array( 'type' => 'freeform' ), 'freeform' => array( 'placements' => array( $source_placement ) ) ) );
if ( is_wp_error( $initial_source ) ) {
	WP_CLI::error( $initial_source );
}
$assigned = Folders_Controller::membership_service()->assign( array( 'folder_id' => $folder_id, 'object_id' => $source_rows[1]['id'] ) );
if ( is_wp_error( $assigned ) ) {
	WP_CLI::error( $assigned );
}
// Ability placements address the stored catalog; an unsynchronized source item cannot be fabricated.
$bound_read = wp_get_ability( 'modula/read-gallery' )->execute( array( 'id' => $bound_id ) );
if ( ! is_array( $bound_read ) ) {
	WP_CLI::error( 'Could not read the owned source-backed gallery.' );
}
$bound_before = wp_json_encode( get_post_meta( $bound_id ) );
$fabricated   = wp_get_ability( 'modula/update-gallery' )->execute(
	array(
		'request_id' => $run . '-freeform-source-fabricated',
		'id'         => $bound_id,
		'revision'   => $bound_read['gallery']['revision'],
		'settings'   => array(
			'freeform' => array(
				'placements' => array_merge(
					$initial_source['freeform']['placements'],
					array(
						array(
							'id' => $source_rows[1]['id'] . ':0',
							'x'  => 0,
							'y'  => 0,
							'w'  => 8,
							'h'  => 6,
							'z'  => 9,
						),
					)
				),
			),
		),
	)
);
if ( ! is_array( $fabricated ) ) {
	WP_CLI::error( 'Fabricated source placement must return a public outcome.' );
}
$source_fabricated = array(
	'status'         => $fabricated['status'],
	'recommendation' => isset( $fabricated['recommendation'] ),
	'unchanged'      => wp_json_encode( get_post_meta( $bound_id ) ) === $bound_before,
);

$source_synced = Writer::patch( $bound_id, array( 'freeform' => array( 'placements' => $initial_source['freeform']['placements'] ) ) );
if ( is_wp_error( $source_synced ) ) {
	WP_CLI::error( $source_synced );
}

// A preset deliberately carries foreign tile IDs. Its layout maps by catalog order
// (ADR 0051), so slots holding the saved geometry give each target item its own.
$preset  = modula_e2e_insert( array( 'post_type' => Preset_Storage::PRESET_POST_TYPE, 'post_status' => 'publish', 'post_title' => 'Freeform preset' ) );
$foreign = $settings;
foreach ( $foreign['freeform']['placements'] as $slot => $placement ) {
	$foreign['freeform']['placements'][ $slot ]['id'] = 'foreign:' . $slot;
}
$saved = Preset_Storage::save_preset_grouped( $preset, $foreign );
if ( is_wp_error( $saved ) ) {
	WP_CLI::error( $saved );
}
$applied = Preset_Storage::apply_preset_to_gallery( $gallery_id, $preset );
if ( is_wp_error( $applied ) ) {
	WP_CLI::error( $applied );
}
$after_preset = Meta_Sync::get_settings_v2( $gallery_id, false );
$fresh_preset = Preset_Storage::apply_preset_to_gallery( $duplicate, $preset );
if ( is_wp_error( $fresh_preset ) ) {
	WP_CLI::error( $fresh_preset );
}

// Restore a genuinely older Custom Grid backup and then convert back to Beta.
update_post_meta( $gallery_id, Beta_Settings::CLASSIC_SETTINGS_BACKUP_META_KEY, array( 'type' => 'custom-grid', 'gutter' => 10 ) );
if ( ! Beta_Settings::restore_classic_settings_from_backup( $gallery_id ) ) {
	WP_CLI::error( 'Could not restore owned classic settings.' );
}
$classic = get_post_meta( $gallery_id, 'modula-settings', true );
// Match Classic's actual whitelist output: an ordinary save omits Beta-only fields.
update_post_meta( $gallery_id, 'modula-settings', array( 'type' => 'custom-grid', 'gutter' => 10, 'width' => '99%' ) );
update_post_meta( $gallery_id, Beta_Settings::META_KEY, 1 );
Meta_Sync::ensure_settings_v2_from_flat( $gallery_id );
$reconverted = Writer::patch( $gallery_id, array( 'general' => array( 'type' => 'freeform' ) ) );
if ( is_wp_error( $reconverted ) ) {
	WP_CLI::error( $reconverted );
}
modula_e2e_output( array(
	'duplicate' => $copied['freeform']['placements'],
	'original' => $original_after_duplicate_edit['freeform']['placements'],
	'preset' => $after_preset['freeform']['placements'],
	'classicType' => $classic['type'],
	'classic' => $classic['freeform_placements'] ?? array(),
	'reconverted' => $reconverted['freeform']['placements'],
	'freshPreset' => $fresh_preset['settings']['freeform']['placements'],
	'sourceInitial' => $source_placement,
	'sourceSynced' => $source_synced['freeform']['placements'],
	'sourceFabricated' => $source_fabricated,
) );
