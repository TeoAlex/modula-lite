<?php
/** Modula Settings page fixture: own the options the settings-page spec saves. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) {
	exit( 1 ); }
// `settings-page-roles-state`: the contributor's capabilities after a Roles save.
if ( 'settings-page-roles-state' === $action ) {
	if ( null === get_role( 'contributor' ) ) {
		WP_CLI::error( 'The Roles cases need the contributor role.' );
	}
	$modula_e2e_caps = array( 'edit_galleries', 'edit_other_galleries', 'publish_galleries', 'delete_galleries', 'delete_others_galleries', 'read_private_galleries', 'upload_files', 'edit_albums', 'edit_others_albums', 'publish_albums', 'delete_albums', 'delete_others_albums', 'read_private_albums' );
	modula_e2e_output( array_combine( $modula_e2e_caps, array_map( array( get_role( 'contributor' ), 'has_cap' ), $modula_e2e_caps ) ) );
	return;
}
// `settings-page-debug-log-seed`: one entry in the run's own Modula Debug Log
// storage (the visitor fixture's), while the Debug case has logging on.
if ( 'settings-page-debug-log-seed' === $action ) {
	if ( ! function_exists( 'modula_e2e_settings_debug_uploads' ) ) {
		WP_CLI::error( 'The visitor fixture is not loaded.' );
	}
	$modula_e2e_uploads = modula_e2e_settings_debug_uploads( $state['run'] );
	add_filter( 'upload_dir', $modula_e2e_uploads );
	$modula_e2e_log = Modula_Debug_Log::get_instance();
	if ( ! $modula_e2e_log->is_active() ) {
		WP_CLI::error( 'The Debug log case seeds only while logging is on.' );
	}
	$modula_e2e_message = 'E2E Debug log entry ' . $state['run'];
	$modula_e2e_log->write( 'error', Modula_Debug_Log::CHANNEL_SETTINGS_REST, $modula_e2e_message );
	$modula_e2e_size = $modula_e2e_log->get_status()['size'];
	remove_filter( 'upload_dir', $modula_e2e_uploads );
	if ( $modula_e2e_size < 1 ) {
		WP_CLI::error( 'The Debug log entry was not written.' );
	}
	modula_e2e_output( array( 'message' => $modula_e2e_message ) );
	return;
}
// `settings-page-connections-seed`: YouTube and Vimeo connected with stand-in
// tokens (Disconnect only deletes them; nothing calls Google or Vimeo), and
// Instagram not connected. A stored Instagram token would schedule Pro's sync
// cron, so it is never seeded. The far expiry keeps Pro from refreshing the
// token. Seeded by the Connections case itself, not by the setup step: the
// setup checks that run later in the mode (abilities-watermark-video) call
// YouTube with the site's real token. Restore puts the real tokens back.
if ( 'settings-page-connections-seed' === $action ) {
	if ( ! isset( $state['ability_site_options']['modula_video_google_access_token'] ) ) {
		WP_CLI::error( 'Run the settings-page setup first, so restore keeps the real tokens.' );
	}
	delete_option( 'modula_instagram_access_token' );
	delete_option( 'modula_instagram_expiry_date' );
	update_option( 'modula_video_google_access_token', 'modula-e2e-token' );
	update_option( 'modula_video_google_refresh_token', 'modula-e2e-token' );
	update_option( 'modula_video_google_expiry_date', time() + 30 * DAY_IN_SECONDS );
	update_option( 'modula_video_vimeo_access_token', 'modula-e2e-token' );
	update_option(
		'modula_video_vimeo_creds',
		array(
			'client_id'     => 'modula-e2e-client',
			'client_secret' => 'modula-e2e-secret',
		)
	);
	modula_e2e_output( array( 'seeded' => true ) );
	return;
}
// `settings-page-notification-seed`: one WPChill notification owned by the
// run, for the header bell. Cleanup deletes it if the case did not dismiss it.
if ( 'settings-page-notification-seed' === $action ) {
	$modula_e2e_notice = array(
		'id'    => 'settings-bell-' . $state['run'],
		'title' => 'E2E notice ' . $state['run'],
	);
	WPChill_Notifications::add_notification(
		$modula_e2e_notice['id'],
		array(
			'title'   => $modula_e2e_notice['title'],
			'message' => '<p>Seeded by the settings-page run.</p>',
			'status'  => 'info',
			'source'  => array(
				'slug' => 'modula',
				'name' => 'Modula',
			),
			'actions' => array(
				array(
					'label'  => 'Read the E2E guide',
					'url'    => 'https://example.com/modula-e2e',
					'target' => '_blank',
				),
			),
		)
	);
	if ( false === get_option( WPChill_Notifications::$notification_prefix . $modula_e2e_notice['id'], false ) ) {
		WP_CLI::error( 'The WPChill notification was not stored.' );
	}
	modula_e2e_output( $modula_e2e_notice );
	return;
}
global $wpdb;
// Save the originals before any mutation; restore and cleanup put them back.
// A Roles save changes the role table (`{prefix}user_roles`) too. The
// Connections case seeds and removes the social account tokens
// (`settings-page-connections-seed`).
foreach ( array( 'modula_image_licensing_option', 'modula_debug_log', 'modula_standalone', 'mas_gallery_link', 'modula_new_galleries', 'modula_speedup', 'modula_watermark', 'modula_image_guardian', 'modula_roles', $wpdb->get_blog_prefix() . 'user_roles', 'modula_video_vimeo_creds', 'modula_video_vimeo_access_token', 'modula_video_google_access_token', 'modula_video_google_refresh_token', 'modula_video_google_expiry_date', 'modula_instagram_access_token', 'modula_instagram_expiry_date', 'modula_image_proofing_emails' ) as $option ) {
	if ( ! isset( $state['ability_site_options'][ $option ] ) ) {
		$value                                    = get_option( $option, null );
		$state['ability_site_options'][ $option ] = array(
			'exists' => null !== $value,
			'value'  => $value,
		);
	}
}
update_option( $key, $state, false );
// A known starting point. A chosen license shows the License details (Author),
// so every test can edit them; the save test switches to another license.
update_option(
	'modula_image_licensing_option',
	array(
		'image_licensing'          => 'by',
		'image_licensing_author'   => '',
		'image_licensing_company'  => '',
		'display_with_description' => false,
	)
);
modula_e2e_output(
	array(
		'debugLogEnabled'      => ! empty( Modula_Debug_Log::get_instance()->get_status()['active'] ),
		// The settings class's own check: false on a local (non-production) site.
		'compressionAvailable' => (bool) apply_filters( 'modula_speedup_run_local_compression', 'production' === wp_get_environment_type() ),
		// Roles matrix rows: every role but administrator.
		'matrixRoleCount'      => count( wp_roles()->roles ) - 1,
	)
);
