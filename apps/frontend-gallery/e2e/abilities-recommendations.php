<?php
/** Recommendation history through native abilities in the shared Local lifecycle. */
use Modula\V2\Abilities\Batch;
use Modula\V2\Abilities\Creation;
use Modula\V2\Abilities\Integration;
use Modula\V2\Abilities\Presets;
use Modula\V2\Abilities\Requests;
use Modula\V2\Abilities\Update;
use Modula\V2\Abilities\Watermark;

function modula_e2e_recommendation_assert( bool $condition, string $message ): void {
	if ( ! $condition ) {
		throw new RuntimeException( esc_html( $message ) );
	}
}

function modula_e2e_recommendation_call( string $operation, array $input ): array {
	$outcome = wp_get_ability( $operation )->execute( $input );
	modula_e2e_recommendation_assert( is_array( $outcome ), $operation . ' must return a schema-valid outcome: ' . wp_json_encode( $outcome ) );
	$valid = rest_validate_value_from_schema( $outcome, wp_get_ability( $operation )->get_output_schema(), 'output' );
	modula_e2e_recommendation_assert( true === $valid, 'The final caller-visible outcome must satisfy its output schema.' );
	return $outcome;
}

function modula_e2e_recommendation_mark_gallery( int $id, string $run ): void {
	modula_e2e_recommendation_assert( get_current_user_id() === (int) get_post_field( 'post_author', $id ), 'The fixture must own its created gallery.' );
	update_post_meta( $id, '_modula_wordpress_e2e_run', $run );
	$stored_marker = get_post_meta( $id, '_modula_wordpress_e2e_run', true );
	modula_e2e_recommendation_assert( $run === $stored_marker, 'The created gallery ownership marker must be confirmed.' );
}

/** Model a supported older retained payload without adding provenance fields. */
function modula_e2e_recommendation_legacy( string $request, ?array $recommendation = null ): void {
	$outcome = Requests::stored_result( $request );
	modula_e2e_recommendation_assert( is_array( $outcome ), 'Legacy fixture requires a real retained result.' );
	unset( $outcome['recommendation'] );
	if ( null !== $recommendation ) {
		$outcome['recommendation'] = $recommendation;
	}
	$digest = hash( 'sha256', get_current_blog_id() . ':' . get_current_user_id() . ':' . $request );
	update_option( 'modula_ability_result_' . $digest, $outcome, false );
	$stored = Requests::stored_result( $request );
	modula_e2e_recommendation_assert( $outcome === $stored, 'Legacy fixture must be stored exactly.' );
}

function modula_e2e_recommendation_entry( string $operation, array $input, array $outcome ): array {
	$requests = array( $input['request_id'] );
	foreach ( $outcome['targets'] ?? array() as $target ) {
		$requests[] = $target['request_id'];
		modula_e2e_recommendation_assert( ! isset( $target['recommendation'] ), 'Batch children must not carry suggestions.' );
	}
	$history = array();
	foreach ( $requests as $request ) {
		$history[ $request ] = array(
			'record' => Requests::record( $request ),
			'result' => Requests::stored_result( $request ),
		);
	}
	return array(
		'operation' => $operation,
		'input'     => $input,
		'outcome'   => $outcome,
		'history'   => $history,
	);
}

function modula_e2e_recommendation_prepare( string $run ): array {
	$kind    = getenv( 'MODULA_E2E_RECOMMENDATION_KIND' );
	$prefix  = $run . '-' . getenv( 'MODULA_E2E_RECOMMENDATION_PREFIX' );
	$catalog = wp_json_file_decode( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json', array( 'associative' => true ) );
	$input   = array(
		'request_id'     => $prefix . '-create',
		'title'          => 'Recommendation history',
		'status'         => 'draft',
		'attachment_ids' => array( $catalog['attachments'][0]['id'] ),
	);
	$created = modula_e2e_recommendation_call( Creation::OPERATION, $input );
	modula_e2e_recommendation_assert( 'succeeded' === $created['status'], 'Fresh free creation must succeed.' );
	$id = $created['gallery']['id'];
	modula_e2e_recommendation_mark_gallery( $id, $run );
	if ( 'legacy' === $kind ) {
		modula_e2e_recommendation_legacy( $input['request_id'] );
		$created = Requests::stored_result( $input['request_id'] );
	}
	modula_e2e_recommendation_assert( ( 'recommended' === $kind ) === isset( $created['recommendation'] ), 'Fresh included or legacy creation has no suggestion; excluded features permit one.' );
	$entries = array( modula_e2e_recommendation_entry( Creation::OPERATION, $input, $created ) );
	$read    = modula_e2e_recommendation_call( Integration::READ_GALLERY, array( 'id' => $id ) );
	$batch   = array(
		'request_id' => $prefix . '-batch',
		'targets'    => array(
			array(
				'id'       => $id,
				'revision' => $read['gallery']['revision'],
				'metadata' => array( 'title' => 'Recommendation batch' ),
			),
		),
	);
	$outcome = modula_e2e_recommendation_call( Batch::OPERATION, $batch );
	modula_e2e_recommendation_assert( 'succeeded' === $outcome['status'], 'Fresh free batch must succeed.' );
	if ( 'legacy' === $kind ) {
		// Older child suggestions must be omitted from projection, without rewriting history.
		modula_e2e_recommendation_legacy( Batch::child_id( $batch['request_id'], 0 ), $outcome['recommendation'] ?? null );
		modula_e2e_recommendation_legacy( $batch['request_id'] );
		unset( $outcome['recommendation'] );
	}
	modula_e2e_recommendation_assert( ( 'recommended' === $kind ) === isset( $outcome['recommendation'] ), 'Fresh included or legacy batches have no suggestion; excluded features permit one.' );
	$entries[] = modula_e2e_recommendation_entry( Batch::OPERATION, $batch, $outcome );
	if ( 'included' !== $kind ) {
		$entries = array_merge( $entries, modula_e2e_recommendation_rejections( $id, $prefix, $kind ) );
	}
	return $entries;
}

function modula_e2e_recommendation_rejections( int $id, string $prefix, string $kind ): array {
	$read                        = modula_e2e_recommendation_call( Integration::READ_GALLERY, array( 'id' => $id ) );
	$patch                       = array(
		'id'       => $id,
		'revision' => $read['gallery']['revision'],
		'settings' => array( 'general' => array( 'type' => 'slider' ) ),
	);
	$inputs                      = array(
		Update::OPERATION => array( 'request_id' => $prefix . '-rejected' ) + $patch,
		Batch::OPERATION  => array(
			'request_id' => $prefix . '-rejected-batch',
			'targets'    => array( $patch ),
		),
	);
	$preset_id                   = modula_e2e_insert(
		array(
			'post_type'   => 'modula-defaults',
			'post_status' => 'draft',
			'post_title'  => 'Owned retained preset source',
			'post_author' => get_current_user_id(),
		)
	);
	$inputs[ Presets::BATCH ]    = array(
		'request_id'      => $prefix . '-whole-batch-rejected',
		'preset_id'       => $preset_id,
		'preset_revision' => str_repeat( 'a', 64 ),
		'targets'         => array( $patch ),
	);
	$catalog                     = wp_json_file_decode( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json', array( 'associative' => true ) );
	$inputs[ Watermark::REMOVE ] = array(
		'request_id'    => $prefix . '-watermark-rejected',
		'id'            => $id,
		'attachment_id' => $catalog['attachments'][0]['id'],
		'revision'      => str_repeat( 'a', 64 ),
	);
	$features                    = array(
		Update::OPERATION => 'modula-slider',
		Batch::OPERATION  => 'modula-slider',
		Presets::BATCH    => 'modula-defaults',
		Watermark::REMOVE => 'modula-watermark',
	);
	$entries                     = array();
	foreach ( $inputs as $operation => $input ) {
		$resources = array(
			array(
				'input'   => $input,
				'outcome' => array(),
			),
		);
		$before    = modula_e2e_recommendation_products( $resources );
		$outcome   = modula_e2e_recommendation_call( $operation, $input );
		$after     = modula_e2e_recommendation_products( $resources );
		modula_e2e_recommendation_assert( $before === $after, 'Commercial refusal must preserve product resources and shared image bytes.' );
		$expected = Batch::OPERATION === $operation ? 'partial' : 'rejected';
		modula_e2e_recommendation_assert( $expected === $outcome['status'] && isset( $outcome['recommendation'] ), 'Fresh commercial refusals retain one bounded suggestion.' );
		$feature = $features[ $operation ];
		modula_e2e_recommendation_assert( $feature === $outcome['recommendation']['feature'], 'The suggestion must address the requested locked feature.' );
		if ( 'legacy' === $kind ) {
			modula_e2e_recommendation_legacy( $input['request_id'] );
			unset( $outcome['recommendation'] );
		}
		$entries[] = modula_e2e_recommendation_entry( $operation, $input, $outcome );
	}
	return $entries;
}

/** Snapshot actual owned resources, independently of their retained result projections. */
function modula_e2e_recommendation_products( array $entries ): string {
	$products = array();
	foreach ( $entries as $entry ) {
		$id              = $entry['outcome']['gallery']['id'] ?? ( $entry['input']['id'] ?? ( $entry['input']['targets'][0]['id'] ?? 0 ) );
		$products[ $id ] = array( get_post( $id ), get_post_meta( $id ) );
		if ( isset( $entry['input']['attachment_id'] ) ) {
			$attachment = $entry['input']['attachment_id'];
			$file       = get_attached_file( $attachment );
			modula_e2e_recommendation_assert( is_string( $file ) && is_file( $file ), 'The owned watermark source file must exist.' );
			$hash = hash_file( 'sha256', $file );
			modula_e2e_recommendation_assert( false !== $hash, 'The owned watermark source bytes must be inspectable.' );
			$products[ 'attachment-' . $attachment ] = array( get_post_meta( $attachment ), $hash );
		}
		if ( isset( $entry['input']['preset_id'] ) ) {
			$preset_id              = $entry['input']['preset_id'];
			$products[ $preset_id ] = array( get_post( $preset_id ), get_post_meta( $preset_id ) );
		}
	}
	return hash( 'sha256', wp_json_encode( $products ) );
}

/** Conflicts, revocation and expiry preserve privacy for one retained outcome. */
function modula_e2e_recommendation_negative_history( array $entry ): void {
	$changed = $entry['input'];
	if ( Watermark::REMOVE === $entry['operation'] ) {
		$changed['revision'] = str_repeat( 'b', 64 );
	} else {
		$changed['title'] = 'Changed request cannot become a new suggestion';
	}
	$conflict = modula_e2e_recommendation_call( $entry['operation'], $changed );
	modula_e2e_recommendation_assert( 'conflict' === $conflict['status'] && ! isset( $conflict['recommendation'] ), 'Fingerprint conflicts must not offer an unrelated upsell.' );
	$id   = $entry['outcome']['gallery']['id'] ?? $entry['input']['id'];
	$deny = static function ( $caps, $cap, $user_id, $args ) use ( $id ) {
		if ( 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $id ) {
			return array( 'do_not_allow' );
		}
		return $caps;
	};
	add_filter( 'map_meta_cap', $deny, 100, 4 );
	try {
		$denied = modula_e2e_recommendation_call( Requests::RECOVER, array( 'request_id' => $entry['input']['request_id'] ) );
		modula_e2e_recommendation_assert( 'forbidden' === $denied['status'] && ! isset( $denied['gallery'] ) && ! isset( $denied['recommendation'] ), 'Current resource denial must not expose retained facts or a promotion.' );
	} finally {
		remove_filter( 'map_meta_cap', $deny, 100 );
	}
	$advance = static function () use ( $entry ) {
		return $entry['outcome']['expires_at'];
	};
	add_filter( 'modula_abilities_time', $advance );
	try {
		$expired = modula_e2e_recommendation_call( Requests::RECOVER, array( 'request_id' => $entry['input']['request_id'] ) );
		modula_e2e_recommendation_assert( 'expired' === $expired['status'] && ! isset( $expired['recommendation'] ), 'Expiration must not become a new promotion.' );
		$replayed = modula_e2e_recommendation_call( $entry['operation'], $entry['input'] );
		modula_e2e_recommendation_assert( 'expired' === $replayed['status'] && ! isset( $replayed['recommendation'] ), 'Expired replay cannot decorate or repeat an effect.' );
	} finally {
		remove_filter( 'modula_abilities_time', $advance );
	}
}

/** Read-only historical checks: retained bytes, native schema, authorization and expiry. */
function modula_e2e_recommendation_verify( array $entries ): array {
	$writes       = 0;
	$network      = 0;
	$observe      = static function ( $query ) use ( &$writes ) {
		if ( preg_match( '/^\s*(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE|DROP)\b/i', $query ) ) {
			++$writes;
		}
		return $query;
	};
	$deny_network = static function () use ( &$network ) {
		++$network;
		return new WP_Error( 'unexpected_provider', 'Historical inspection must not invoke providers.' );
	};
	add_filter( 'query', $observe );
	add_filter( 'pre_http_request', $deny_network );
	add_filter( 'pre_wp_mail', $deny_network );
	try {
		foreach ( $entries as $entry ) {
			$input     = $entry['input'];
			$expected  = $entry['outcome'];
			$recovered = modula_e2e_recommendation_call( Requests::RECOVER, array( 'request_id' => $input['request_id'] ) );
			$replayed  = modula_e2e_recommendation_call( $entry['operation'], $input );
			modula_e2e_recommendation_assert( $expected === $recovered, 'Recovery preserves all historical facts and recommendation state.' );
			modula_e2e_recommendation_assert( $expected === $replayed, 'Replay preserves all historical facts and recommendation state.' );
			foreach ( $entry['history'] as $request => $history ) {
				$record = Requests::record( $request );
				$stored = Requests::stored_result( $request );
				modula_e2e_recommendation_assert( $history['record'] === $record && $history['result'] === $stored, 'Inspection must preserve original records and expiration.' );
				if ( 0 === strpos( $request, 'batch_' ) ) {
					$expected_child = $stored;
					unset( $expected_child['recommendation'] );
					$child = modula_e2e_recommendation_call( Requests::RECOVER, array( 'request_id' => $request ) );
					modula_e2e_recommendation_assert( $expected_child === $child, 'Direct child recovery must project facts without a child promotion.' );
				}
			}
		}
		modula_e2e_recommendation_negative_history( $entries[0] );
		foreach ( $entries as $entry ) {
			if ( Watermark::REMOVE === $entry['operation'] ) {
				modula_e2e_recommendation_negative_history( $entry );
			}
		}
		modula_e2e_recommendation_assert( 0 === $writes && 0 === $network, 'Historical inspection must perform no database, product, email or provider effects.' );
	} finally {
		remove_filter( 'query', $observe );
		remove_filter( 'pre_http_request', $deny_network );
		remove_filter( 'pre_wp_mail', $deny_network );
	}
	return array(
		'passed'  => true,
		'writes'  => $writes,
		'network' => $network,
	);
}

function modula_e2e_recommendations( string $run, string $action ): void {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	if ( 'abilities-recommendations-prepare' === $action ) {
		$entries = modula_e2e_recommendation_prepare( $run );
		modula_e2e_output(
			array(
				'entries'  => $entries,
				'products' => modula_e2e_recommendation_products( $entries ),
			)
		);
		return;
	}
	$fixture = wp_json_file_decode( getenv( 'MODULA_E2E_RECOMMENDATION_FILE' ), array( 'associative' => true ) );
	if ( 'abilities-recommendations-capture' === $action ) {
		$entries = array();
		foreach ( $fixture['entries'] as $entry ) {
			$outcome = $entry['outcome'];
			if ( Creation::OPERATION === $entry['operation'] ) {
				$id = $outcome['gallery']['id'];
				modula_e2e_recommendation_mark_gallery( $id, $run );
			}
			if ( 'legacy' === getenv( 'MODULA_E2E_RECOMMENDATION_KIND' ) ) {
				modula_e2e_recommendation_legacy( $entry['input']['request_id'] );
				unset( $outcome['recommendation'] );
			}
			if ( 'expired' === getenv( 'MODULA_E2E_RECOMMENDATION_KIND' ) ) {
				modula_e2e_recommendation_assert( Watermark::REMOVE === $entry['operation'] && 0 === strpos( $entry['input']['request_id'], $run . '-' ), 'Expiry fixture must own a dedicated refusal.' );
				Requests::context( $entry['input']['request_id'], array( 'expires_at' => Requests::now() - 1 ) );
			}
			$entries[] = modula_e2e_recommendation_entry( $entry['operation'], $entry['input'], $outcome );
		}
		modula_e2e_output(
			array(
				'entries'  => $entries,
				'products' => modula_e2e_recommendation_products( $entries ),
			)
		);
		return;
	}
	$verified = modula_e2e_recommendation_verify( $fixture['entries'] );
	$products = modula_e2e_recommendation_products( $fixture['entries'] );
	modula_e2e_recommendation_assert( $fixture['products'] === $products, 'Native/MCP historical calls must preserve actual product resources.' );
	modula_e2e_output( $verified );
}

try {
	modula_e2e_recommendations( $run, $action );
} catch ( RuntimeException $modula_recommendation_error ) {
	WP_CLI::error( $modula_recommendation_error->getMessage() );
}
