<?php
/** Remove the executor at protected transaction admission, retaining a refusal with no product effect. */
use Modula\V2\Abilities\Bound;
use Modula\V2\Abilities\Collections;
use Modula\V2\Abilities\Requests;
use Modula\V2\Abilities\Revision;

function modula_e2e_organization_admission( string $run ): void {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	$family = getenv( 'MODULA_E2E_ORGANIZATION_FAMILY' );
	if ( ! in_array( $family, array( 'bound', 'collections' ), true ) ) {
		WP_CLI::error( 'Known organization family required.' );
	}
	// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local run-owned JSON supplies admitted input.
	$fixture             = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/pro/' . $family . '-retained-inputs.json' ), true );
	$input               = $fixture[0]['input'];
	$input['request_id'] = $run . '-' . $family . '-admission';
	if ( 'bound' === $family ) {
		$input['title']    = $input['request_id'];
		$input['revision'] = wp_get_ability( Bound::SOURCE )->execute( array( 'target' => $input['target'] ) )['revision'];
		$operation         = Bound::CREATE;
	} else {
		$input     = array(
			'request_id' => $input['request_id'],
			'name'       => $input['request_id'],
			'revision'   => Revision::collections(),
		);
		$operation = Collections::CREATE;
	}
	$before  = array( Revision::organization(), Revision::collections(), (array) wp_count_posts( 'modula-gallery' ) );
	$outcome = wp_get_ability( $operation )->execute( $input );
	if ( 'rejected' !== ( $outcome['status'] ?? '' ) || empty( $outcome['blockers'] ) ) {
		WP_CLI::error( 'Protected gate must refuse terminally: ' . wp_json_encode( $outcome ) );
	}
	$recovered = wp_get_ability( Requests::RECOVER )->execute( array( 'request_id' => $input['request_id'] ) );
	$after     = array( Revision::organization(), Revision::collections(), (array) wp_count_posts( 'modula-gallery' ) );
	if ( $outcome !== $recovered || $before !== $after ) {
		WP_CLI::error( 'Protected rejection changed product state or was not recoverable.' );
	}
	modula_e2e_output(
		array(
			'passed'          => true,
			'outcome'         => $outcome,
			'state_unchanged' => true,
		)
	);
}
modula_e2e_organization_admission( $run );
