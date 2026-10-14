<?php
/** Native provider/policy acceptance inside the shared owned Local lifecycle. */
use Modula\V2\Abilities\Albums;
use Modula\V2\Abilities\Album_Presets;
use Modula\V2\Abilities\Availability;
use Modula\V2\Abilities\Integration;
use Modula\V2\Abilities\Providers;
use Modula\V2\Abilities\Pro_Dependency;
use Modula\V2\Abilities\Storage;
use Modula\V2\Abilities\Watermark;
use Modula\V2\Abilities\Requests;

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
	$writes         = 0;
	$observe_writes = static function ( $query ) use ( &$writes ) {
		if ( preg_match( '/^\s*(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE|DROP)\b/i', $query ) ) {
			++$writes;
		}
		return $query;
	};
	add_filter( 'query', $observe_writes );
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
	$read              = wp_get_ability( Integration::READ_GALLERY )->execute( array( 'id' => $id ) );
	$validated_listing = null;
	$observe_output    = static function ( $valid, $output, $name ) use ( &$validated_listing ) {
		if ( Albums::LIST === $name ) {
			$validated_listing = $output;
		}
		return $valid;
	};
	add_filter( 'wp_ability_validate_output', $observe_output, 10, 3 );
	try {
		$listing = wp_get_ability( Albums::LIST )->execute( array() );
	} finally {
		remove_filter( 'wp_ability_validate_output', $observe_output );
	}
	if ( is_wp_error( $read ) || is_wp_error( $listing ) ) {
		WP_CLI::error( 'Native reads must return schema-valid results: ' . wp_json_encode( array( $read, $listing ) ) );
	}
	$commercial = array_filter(
		$listing['blockers'] ?? array(),
		static function ( $blocker ) {
			return in_array( $blocker['reason'], array( 'needs_pro', 'needs_plan_upgrade' ), true );
		}
	);
	if ( $commercial && ! isset( $listing['recommendation'] ) ) {
		WP_CLI::error( 'A fresh commercially blocked read must include a contextual recommendation.' );
	}
	if ( $validated_listing !== $listing ) {
		WP_CLI::error( 'The complete read explanation, including its recommendation, must pass native output validation.' );
	}
	$read_only   = array();
	$read_inputs = array(
		Album_Presets::name( 'list' ) => array(),
		Watermark::READ               => array(
			'id'            => $id,
			'attachment_id' => $catalog['attachments'][0]['id'],
		),
		Storage::LISTING              => array(),
	);
	foreach ( $read_inputs as $name => $input ) {
		$output = wp_get_ability( $name )->execute( $input );
		if ( is_wp_error( $output ) || true !== rest_validate_value_from_schema( $output, wp_get_ability( $name )->get_output_schema(), 'output' ) ) {
			WP_CLI::error( 'A dedicated read must return a schema-valid explanation or result.' );
		}
		$read_only[] = array(
			'operation' => $name,
			'input'     => $input,
			'outcome'   => $output,
		);
	}
	remove_filter( 'query', $observe_writes );
	if ( 0 !== $writes || 0 !== $effects || get_post_meta( $id ) !== $before || Providers::rejected() !== $rejections ) {
		WP_CLI::error( 'Provider resolution must remain stable; discovery and every dedicated read must stay pure.' );
	}
	$mutation_input = $read_inputs[ Watermark::READ ] + array(
		'request_id' => $run . '-' . getenv( 'MODULA_E2E_MODE' ) . '-' . getenv( 'MODULA_E2E_POLICY' ) . '-native-refusal',
		'revision'   => str_repeat( 'a', 64 ),
	);
	$mutation       = wp_get_ability( Watermark::REMOVE )->execute( $mutation_input );
	if ( is_wp_error( $mutation ) || 'rejected' !== $mutation['status'] || 0 !== $effects || get_post_meta( $id ) !== $before ) {
		WP_CLI::error( 'A dedicated mutation refusal must preserve resources and provider effects: ' . wp_json_encode( $mutation ) );
	}
	$privacy_blockers = array_filter(
		$mutation['blockers'],
		static function ( $blocker ) {
			return in_array( $blocker['reason'], array( 'permission_denied', 'unsupported_context' ), true );
		}
	);
	$retained         = Requests::stored_result( $mutation_input['request_id'] );
	if ( $privacy_blockers ) {
		if ( null !== $retained || null !== Requests::record( $mutation_input['request_id'] ) || isset( $mutation['recommendation'] ) ) {
			WP_CLI::error( 'Permission/context refusals must not retain protected history or offer a promotion.' );
		}
	} elseif ( $mutation !== $retained ) {
		WP_CLI::error( 'An authorized feature refusal must retain its complete original outcome.' );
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
			'read_only'       => $read_only,
			'mutation'        => array(
				'operation' => Watermark::REMOVE,
				'input'     => $mutation_input,
				'outcome'   => $mutation,
				'retained'  => null !== $retained,
			),
			'read_writes'     => $writes,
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
