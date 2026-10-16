<?php
/**
 * Album role capabilities (Pro ticket album-role-capabilities/01).
 *
 * `album-role-capabilities` runs with Pro skipped, so Pro's one-time album
 * capability migration cannot run during this request. It saves the role
 * table, the roles option and the migration record for restore and cleanup,
 * then puts the editor and author roles back in the state of a site before
 * the update: post capabilities only, migration not recorded. The next
 * request with Pro loaded runs the migration.
 *
 * `album-role-capabilities-state` reports the editor's album access after it.
 */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) {
	exit( 1 );
}

global $wpdb;
$album_caps      = array( 'edit_albums', 'edit_others_albums', 'edit_published_albums', 'edit_private_albums', 'publish_albums', 'read_private_albums', 'delete_albums', 'delete_others_albums', 'delete_published_albums', 'delete_private_albums' );
$roles_option    = $wpdb->get_blog_prefix() . 'user_roles';
$migrated_option = 'modula_album_roles_migrated';

/**
 * @param string   $role       Role key.
 * @param string[] $album_caps Album capabilities.
 * @return string[] Album capabilities the role holds.
 */
function modula_e2e_role_album_caps( $role, $album_caps ) {
	return array_values( array_filter( $album_caps, array( get_role( $role ), 'has_cap' ) ) );
}

if ( 'album-role-capabilities-state' === $action ) {
	$stored = get_option( 'modula_roles', array() );
	modula_e2e_output(
		array(
			'migrated'          => get_option( $migrated_option ),
			'editor_album_caps' => modula_e2e_role_album_caps( 'editor', $album_caps ),
			'author_album_caps' => modula_e2e_role_album_caps( 'author', $album_caps ),
			'editor_can'        => array(
				'edit_galleries'       => get_role( 'editor' )->has_cap( 'edit_galleries' ),
				'edit_other_galleries' => get_role( 'editor' )->has_cap( 'edit_other_galleries' ),
			),
			'stored_roles'      => $stored,
		)
	);
	return;
}

if ( class_exists( '\Modula_Pro\Extensions\Roles\Album_Roles', false ) ) {
	WP_CLI::error( 'Run album-role-capabilities with Pro skipped, so the migration waits for a real request.' );
}
$extensions = (array) get_option( 'modula_pro_active_extensions', array() );
if ( ! in_array( 'modula-roles', $extensions, true ) || ! in_array( 'modula-albums', $extensions, true ) ) {
	WP_CLI::error( 'The dev site needs the Roles and Albums extensions active.' );
}

// Save the originals before any mutation; restore and cleanup put them back.
foreach ( array( $roles_option, 'modula_roles', $migrated_option ) as $option ) {
	if ( ! isset( $state['ability_site_options'][ $option ] ) ) {
		$value                                    = get_option( $option, null );
		$state['ability_site_options'][ $option ] = array(
			'exists' => null !== $value,
			'value'  => $value,
		);
	}
}
update_option( $key, $state, false );

foreach ( array( 'editor', 'author' ) as $role ) {
	foreach ( $album_caps as $cap ) {
		get_role( $role )->remove_cap( $cap );
	}
}
delete_option( $migrated_option );

$admin = get_user_by( 'login', $run );
if ( ! $admin || get_user_meta( $admin->ID, $marker, true ) !== $run ) {
	WP_CLI::error( 'Owned primary actor required.' );
}
$editor = wp_insert_user(
	array(
		'user_login' => $run . '-album-editor',
		'user_pass'  => wp_generate_password( 32, true, true ),
		'user_email' => $run . '-album-editor@example.invalid',
		'role'       => 'editor',
		'meta_input' => array( $marker => $run ),
	)
);
if ( is_wp_error( $editor ) ) {
	WP_CLI::error( $editor );
}

// Copy a seeded classic album's meta, so the albums read like real ones.
$catalog = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
$source  = get_post_meta( $catalog['album_id'] );
$albums  = array();
foreach ( array( 'admin' => $admin->ID, 'editor' => $editor ) as $owner => $author ) {
	$id = modula_e2e_insert(
		array(
			'post_type'   => 'modula-album',
			'post_status' => 'publish',
			'post_author' => $author,
			'post_title'  => 'Album roles ' . $owner,
		)
	);
	foreach ( $source as $meta_key => $values ) {
		if ( $marker !== $meta_key && 0 !== strpos( $meta_key, '_edit_' ) ) {
			update_post_meta( $id, $meta_key, maybe_unserialize( $values[0] ) );
		}
	}
	$albums[ $owner ] = $id;
}

$before = array(
	'migrated'          => get_option( $migrated_option ),
	'editor_album_caps' => modula_e2e_role_album_caps( 'editor', $album_caps ),
	'editor_post_caps'  => get_role( 'editor' )->has_cap( 'edit_posts' ) && get_role( 'editor' )->has_cap( 'edit_others_posts' ),
);

// Real WordPress session credentials for the editor; the runner keeps them
// private and removes the owned user at cleanup.
wp_set_current_user( $editor );
$expires                     = time() + HOUR_IN_SECONDS;
$token                       = WP_Session_Tokens::get_instance( $editor )->create( $expires );
$cookie                      = wp_generate_auth_cookie( $editor, $expires, 'logged_in', $token );
$_COOKIE[ LOGGED_IN_COOKIE ] = $cookie;
modula_e2e_output(
	array(
		'before'         => $before,
		'albums'         => $albums,
		'gallery'        => $catalog['galleries']['classic']['id'],
		'editor_headers' => array(
			'Cookie'     => LOGGED_IN_COOKIE . '=' . $cookie,
			'X-WP-Nonce' => wp_create_nonce( 'wp_rest' ),
		),
	)
);
