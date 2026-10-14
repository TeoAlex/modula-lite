<?php
/** Admission regression at native WordPress. Public provider contribution loss occurs at the SQL mutex. */
use Modula\V2\Abilities\Requests;
use Modula\V2\Abilities\Revision;
use Modula\V2\Abilities\Storage;
use Modula\V2\Abilities\Transfers;

function modula_e2e_assert_storage_admission( string $run ): void {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Owned local fixture JSON is not a URL.
	$fixture   = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/pro/abilities-cloud-jobs-native-only.json' ), true );
	$operation = getenv( 'MODULA_E2E_STORAGE_OPERATION' );
	$inputs    = array(
		Storage::INGEST    => array(
			'connection_id' => $fixture['connection_id'],
			'key'           => $fixture['http_items'][0]['key'],
			'revision'      => Revision::organization(),
		),
		Transfers::START   => array(
			'folder_id'     => $fixture['folder_id'],
			'connection_id' => $fixture['connection_id'],
			'direction'     => 'offload',
			'revision'      => Revision::organization(),
		),
		Transfers::LIBRARY => array(
			'scope'         => 'entire_library',
			'connection_id' => $fixture['connection_id'],
			'revision'      => Revision::organization(),
		),
		Transfers::CANCEL  => array( 'job_id' => $fixture['transfer']['id'] ),
	);
	if ( ! isset( $inputs[ $operation ] ) ) {
		WP_CLI::error( 'Unknown admission regression operation.' );
	}
	$input   = $inputs[ $operation ] + array( 'request_id' => $run . '-admission-native-' . str_replace( '/', '-', $operation ) );
	$before  = array( get_option( \WPChill\Folders\Storage\Folder_Transfer_State::OPTION_KEY ), get_option( \WPChill\Folders\Storage\Option_Provider_Map_Repository::OPTION_KEY ) );
	$outcome = wp_get_ability( $operation )->execute( $input );
	if ( 'rejected' !== ( $outcome['status'] ?? '' ) || 'feature_unavailable' !== $outcome['code'] || empty( $outcome['blockers'] ) ) {
		WP_CLI::error( 'Protected admission must finish an explanatory rejection: ' . wp_json_encode( $outcome ) );
	}
	if ( 'rejected' !== Requests::record( $input['request_id'] )['status'] || wp_get_ability( Requests::RECOVER )->execute( array( 'request_id' => $input['request_id'] ) ) !== $outcome ) {
		WP_CLI::error( 'Protected admission rejection must be terminal and recoverable.' );
	}
	if ( array( get_option( \WPChill\Folders\Storage\Folder_Transfer_State::OPTION_KEY ), get_option( \WPChill\Folders\Storage\Option_Provider_Map_Repository::OPTION_KEY ) ) !== $before ) {
		WP_CLI::error( 'Rejected admission changed queue or mappings.' );
	}
	modula_e2e_output(
		array(
			'passed'          => true,
			'input'           => $input,
			'outcome'         => $outcome,
			'state_unchanged' => true,
		)
	);
}
modula_e2e_assert_storage_admission( $run );
