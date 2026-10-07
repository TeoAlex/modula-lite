<?php
/** Fresh-process native retained reads; the shared runner owns activation and fixtures. */
use Modula\V2\Abilities\Requests;
use Modula\V2\Abilities\Storage;
use Modula\V2\Abilities\Transfers;

function modula_e2e_assert_storage_retained( string $run ): void {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- The shared runner supplies an owned local JSON file, not a URL.
	$fixture  = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/pro/abilities-cloud-jobs-native-only.json' ), true );
	$retained = $fixture['retained'];
	$before   = array( Requests::record( $retained['delete_input']['request_id'] ), Requests::record( $retained['transfer_request'] ), get_option( \WPChill\Folders\Storage\Folder_Transfer_State::OPTION_KEY ) );
	$deleted  = wp_get_ability( Requests::RECOVER )->execute( array( 'request_id' => $retained['delete_input']['request_id'] ) );
	$transfer = wp_get_ability( Requests::RECOVER )->execute( array( 'request_id' => $retained['transfer_request'] ) );
	if ( is_wp_error( $deleted ) || 'succeeded' !== $deleted['status'] || is_wp_error( $transfer ) || ( 'denied' === getenv( 'MODULA_E2E_STORAGE_PROFILE' ) ? 'forbidden' : 'partial' ) !== $transfer['status'] ) {
		WP_CLI::error( 'Authorized retained outcomes must survive Pro/entitlement loss; revoked resource reads must fail.' );
	}
	$replayed = wp_get_ability( Storage::DELETE )->execute( $retained['delete_input'] );
	if ( $replayed !== $deleted ) {
		WP_CLI::error( 'Deleted-target replay repeated or changed the retained result.' );
	}
	$blocked = wp_get_ability( Transfers::CANCEL )->execute(
		array(
			'request_id' => $run . '-retained-blocked-' . getenv( 'MODULA_E2E_STORAGE_PROFILE' ),
			'job_id'     => $transfer['transfer']['id'] ?? $retained['transfer']['transfer']['id'],
		)
	);
	if ( 'rejected' !== ( $blocked['status'] ?? '' ) || ! $blocked['blockers'] ) {
		WP_CLI::error( 'Unavailable job-control must remain explanatory.' );
	}
	$after = array( Requests::record( $retained['delete_input']['request_id'] ), Requests::record( $retained['transfer_request'] ), get_option( \WPChill\Folders\Storage\Folder_Transfer_State::OPTION_KEY ) );
	if ( $before !== $after ) {
		WP_CLI::error( 'Read/replay or refused cancellation changed retained identity/job state.' );
	}
	modula_e2e_output(
		array(
			'passed'          => true,
			'pro_loaded'      => class_exists( '\Modula_Pro\Abilities\Storage_Executor' ),
			'deleted'         => $deleted,
			'transfer'        => $transfer,
			'blocked'         => $blocked,
			'state_unchanged' => true,
		)
	);
}

modula_e2e_assert_storage_retained( $run );
