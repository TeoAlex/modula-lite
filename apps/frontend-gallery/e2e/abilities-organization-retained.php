<?php
/** Fresh-process retained inspection; the shared runner owns actors, activation and fixtures. */
use Modula\V2\Abilities\Requests;
use Modula\V2\Abilities\Revision;

function modula_e2e_organization_retained( string $run ): void {
	$family = getenv( 'MODULA_E2E_ORGANIZATION_FAMILY' );
	if ( ! in_array( $family, array( 'bound', 'collections' ), true ) ) {
		WP_CLI::error( 'Known organization family required.' );
	}
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- The runner supplies an owned local fixture, never a URL.
	$fixture  = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/pro/' . $family . '-retained-inputs.json' ), true );
	$before   = modula_e2e_organization_snapshot( $fixture );
	$outcomes = array();
	foreach ( $fixture as $entry ) {
		$recovered = wp_get_ability( Requests::RECOVER )->execute( array( 'request_id' => $entry['input']['request_id'] ) );
		$expected  = 'denied' === getenv( 'MODULA_E2E_ORGANIZATION_PROFILE' ) && $entry['deny'] ? 'forbidden' : $entry['outcome']['status'];
		if ( is_wp_error( $recovered ) || $recovered['status'] !== $expected ) {
			WP_CLI::error( 'Retained authorization/status mismatch: ' . wp_json_encode( $recovered ) );
		}
		$replayed = wp_get_ability( $entry['operation'] )->execute( $entry['input'] );
		if ( $replayed !== $recovered ) {
			WP_CLI::error( 'Replay must preserve retained outcome/current permission denial.' );
		}
		$outcomes[] = $recovered;
	}
	if ( modula_e2e_organization_snapshot( $fixture ) !== $before ) {
		WP_CLI::error( 'Retained inspection or replay changed product/request state.' );
	}
	modula_e2e_output(
		array(
			'passed'          => true,
			'pro_loaded'      => class_exists( '\Modula_Pro\Abilities\Bound_Executor' ) || class_exists( '\Modula_Pro\Abilities\Collection_Executor' ),
			'outcomes'        => $outcomes,
			'state_unchanged' => true,
		)
	);
}

/** Compare effect state and exact request records; never expose protected source content. */
function modula_e2e_organization_snapshot( array $fixture ): string {
	$records = array();
	foreach ( $fixture as $entry ) {
		$record    = Requests::record( $entry['input']['request_id'] );
		$target    = (int) ( $record['target'] ?? 0 );
		$records[] = array( $record, Requests::stored_result( $entry['input']['request_id'] ), $target ? get_post_meta( $target ) : array() );
	}
	return hash( 'sha256', wp_json_encode( array( $records, Revision::organization(), Revision::collections() ) ) );
}

modula_e2e_organization_retained( $run );
