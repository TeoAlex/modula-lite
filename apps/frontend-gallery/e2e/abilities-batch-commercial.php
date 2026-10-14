<?php
/** Public batch calls and owned resource snapshots inside the shared Local runner. */
use Modula\V2\Abilities\Integration;
use Modula\V2\Abilities\Hover_Builder_Policy;

function modula_e2e_batch_commercial_assert( bool $condition, string $message ): void {
	if ( ! $condition ) {
		throw new RuntimeException( esc_html( $message ) );
	}
}

function modula_e2e_batch_commercial_call( string $operation, array $input ): array {
	$outcome = wp_get_ability( $operation )->execute( $input );
	modula_e2e_batch_commercial_assert( is_array( $outcome ), 'Native batch calls must return an outcome.' );
	$valid = rest_validate_value_from_schema( $outcome, wp_get_ability( $operation )->get_output_schema(), 'output' );
	modula_e2e_batch_commercial_assert( true === $valid, 'Native aggregate and child outcomes must satisfy the declared schema.' );
	return $outcome;
}

function modula_e2e_batch_commercial_prepare( string $run ): array {
	$catalog = wp_json_file_decode( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json', array( 'associative' => true ) );
	$ids     = array();
	foreach ( array( 'locked-one', 'locked-two', 'free', 'invalid' ) as $name ) {
		$id = modula_e2e_insert(
			array(
				'post_type'   => 'modula-gallery',
				'post_status' => 'draft',
				'post_title'  => $run . '-aggregate-' . $name,
				'post_author' => get_current_user_id(),
				'meta_input'  => array( '_modula_beta' => '1' ),
			)
		);
		\Modula\V2\Meta_Sync::apply_new_beta_gallery_create_defaults( $id );
		$persisted = \Modula\V2\Meta_Sync::persist_merged_gallery_items( $id, array( array( 'id' => $catalog['attachments'][0]['id'] ) ), false );
		modula_e2e_batch_commercial_assert( true === $persisted, 'Owned batch fixture item persistence must succeed.' );
		$ids[] = $id;
	}
	return array(
		'ids'             => $ids,
		'premium_builder' => Hover_Builder_Policy::applied_builder( 'cinematic-dark' ),
	);
}

/** Snapshot post/meta and shared source bytes, beyond caller-visible projections. */
function modula_e2e_batch_commercial_snapshot( array $ids ): array {
	$galleries = array();
	foreach ( $ids as $id ) {
		modula_e2e_batch_commercial_assert( getenv( 'MODULA_E2E_RUN' ) === get_post_meta( $id, '_modula_wordpress_e2e_run', true ), 'Snapshot may inspect only owned galleries.' );
		$read             = modula_e2e_batch_commercial_call( Integration::READ_GALLERY, array( 'id' => $id ) );
		$galleries[ $id ] = array(
			'read'     => $read,
			'resource' => hash( 'sha256', wp_json_encode( array( get_post( $id ), get_post_meta( $id ) ) ) ),
		);
	}
	$catalog = wp_json_file_decode( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json', array( 'associative' => true ) );
	$id      = $catalog['attachments'][0]['id'];
	$file    = get_attached_file( $id );
	modula_e2e_batch_commercial_assert( is_string( $file ) && is_file( $file ), 'The shared owned attachment must exist.' );
	$hash = hash_file( 'sha256', $file );
	modula_e2e_batch_commercial_assert( false !== $hash, 'The shared attachment bytes must be inspectable.' );
	return array(
		'galleries'  => $galleries,
		'attachment' => hash( 'sha256', wp_json_encode( array( get_post( $id ), get_post_meta( $id ), $hash ) ) ),
	);
}

function modula_e2e_batch_commercial( string $run, string $action ): void {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	if ( 'abilities-batch-commercial-prepare' === $action ) {
		modula_e2e_output( modula_e2e_batch_commercial_prepare( $run ) );
		return;
	}
	$fixture = wp_json_file_decode( getenv( 'MODULA_E2E_BATCH_FILE' ), array( 'associative' => true ) );
	if ( 'abilities-batch-commercial-snapshot' === $action ) {
		modula_e2e_output( modula_e2e_batch_commercial_snapshot( $fixture['ids'] ) );
		return;
	}
	$deny_id = (int) ( $fixture['deny_id'] ?? 0 );
	$deny    = static function ( $caps, $cap, $user_id, $args ) use ( $deny_id ) {
		if ( 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $deny_id ) {
			return array( 'do_not_allow' );
		}
		return $caps;
	};
	$advance = static function () use ( $fixture ) {
		return $fixture['expires_at'];
	};
	add_filter( 'map_meta_cap', $deny, 100, 4 );
	if ( isset( $fixture['expires_at'] ) ) {
		add_filter( 'modula_abilities_time', $advance );
	}
	try {
		modula_e2e_output( modula_e2e_batch_commercial_call( $fixture['operation'], $fixture['input'] ) );
	} finally {
		remove_filter( 'map_meta_cap', $deny, 100 );
		remove_filter( 'modula_abilities_time', $advance );
	}
}

try {
	modula_e2e_batch_commercial( $run, $action );
} catch ( RuntimeException $modula_batch_commercial_error ) {
	WP_CLI::error( $modula_batch_commercial_error->getMessage() );
}
