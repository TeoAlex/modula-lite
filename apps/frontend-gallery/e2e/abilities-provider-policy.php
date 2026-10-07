<?php
/** Native provider/policy acceptance inside the shared owned Local lifecycle. */
use Modula\V2\Abilities\Albums;
use Modula\V2\Abilities\Album_Presets;
use Modula\V2\Abilities\Availability;
use Modula\V2\Abilities\Integration;
use Modula\V2\Abilities\Providers;
use Modula\V2\Abilities\Pro_Dependency;
use Modula\V2\Abilities\Storage;

/** Actor and fixture state are supplied only by wordpress.php after lock validation. */
function modula_e2e_provider_policy( array $state, string $marker, string $run ): void {
	if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! isset( $state['run'] ) || getenv( 'MODULA_E2E_RUN' ) !== $state['run'] ) {
		exit( 1 );
	}
	$actor = get_user_by( 'login', $run );
	if ( ! $actor || get_user_meta( $actor->ID, $marker, true ) !== $run ) {
		WP_CLI::error( 'The owned policy actor is missing.' );
	}
	wp_set_current_user( $actor->ID );
	$catalog = wp_json_file_decode( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json', array( 'associative' => true ) );
	if ( ! is_array( $catalog ) || ! isset( $catalog['galleries']['visible']['id'] ) ) {
		WP_CLI::error( 'The owned policy catalog is missing.' );
	}
	$id       = $catalog['galleries']['visible']['id'];
	$before   = get_post_meta( $id );
	$effects  = 0;
	$observer = static function ( $pre ) use ( &$effects ) {
		++$effects;
		return $pre;
	};
	add_filter( 'pre_http_request', $observer );
	add_filter( 'pre_wp_mail', $observer );
	$discovery = array();
	$page      = 1;
	do {
		$projection = wp_get_ability( Integration::DISCOVER )->execute(
			array(
				'page'     => $page++,
				'per_page' => 100,
			)
		);
		if ( is_wp_error( $projection ) ) {
			WP_CLI::error( $projection->get_error_message() );
		}
		$discovery = array_merge( $discovery, $projection['operations'] );
	} while ( $page <= $projection['total_pages'] );
	$rejections = Providers::rejected();
	Providers::callbacks();
	Providers::callbacks();
	$read    = wp_get_ability( Integration::READ_GALLERY )->execute( array( 'id' => $id ) );
	$listing = wp_get_ability( Albums::LIST )->execute( array() );
	if ( is_wp_error( $read ) || is_wp_error( $listing ) || 0 !== $effects || get_post_meta( $id ) !== $before || Providers::rejected() !== $rejections ) {
		WP_CLI::error( 'Provider resolution must remain stable; discovery and reads must stay pure and schema-valid.' );
	}
	$deny_target = static function ( $caps, $cap, $user_id, $args ) use ( $id ) {
		if ( 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $id ) {
			return array( 'do_not_allow' );
		}
		return $caps;
	};
	add_filter( 'map_meta_cap', $deny_target, 100, 4 );
	$revoked = wp_get_ability( Integration::READ_GALLERY )->execute( array( 'id' => $id ) );
	remove_filter( 'map_meta_cap', $deny_target, 100 );
	if ( ! is_wp_error( $revoked ) ) {
		WP_CLI::error( 'Revoked object permissions must refuse a known operation after discovery.' );
	}
	$unknown = 'modula/e2e-unknown-operation';
	if ( Pro_Dependency::host_executor_ready( $unknown ) || Integration::currently_executable( $unknown ) || ! Availability::blockers( $unknown ) ) {
		WP_CLI::error( 'Unknown operations must fail closed.' );
	}
	remove_filter( 'pre_http_request', $observer );
	remove_filter( 'pre_wp_mail', $observer );
	modula_e2e_output(
		array(
			'profile'         => getenv( 'MODULA_E2E_POLICY' ),
			'operations'      => $discovery,
			'listing'         => $listing,
			'read'            => $read,
			'rejected'        => $rejections,
			'pure'            => true,
			'revoked_refused' => true,
			'unknown_refused' => true,
			'compound'        => Availability::blockers( Album_Presets::name( 'list' ) ),
			'storage'         => Availability::blockers( Storage::LISTING ),
		)
	);
}

modula_e2e_provider_policy( $state, $marker, $run );
