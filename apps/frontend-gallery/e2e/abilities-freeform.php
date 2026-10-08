<?php
/** Freeform public contracts inside the owned Local lifecycle. */
use Modula\V2\Abilities\Creation;
use Modula\V2\Abilities\Integration;
use Modula\V2\Abilities\Update;
use Modula\V2\Meta_Sync;
use Modula\V2\Settings\Writer;

function modula_e2e_freeform_assert( bool $condition, string $message ): void {
	if ( ! $condition ) {
		throw new RuntimeException( esc_html( $message ) );
	}
}

function modula_e2e_freeform_call( string $operation, array $input ): array {
	$outcome = wp_get_ability( $operation )->execute( $input );
	modula_e2e_freeform_assert( is_array( $outcome ), 'Native Freeform call must return public data.' );
	$valid = rest_validate_value_from_schema( $outcome, wp_get_ability( $operation )->get_output_schema(), 'output' );
	modula_e2e_freeform_assert( true === $valid, 'Freeform public data must satisfy the declared output schema.' );
	return $outcome;
}

function modula_e2e_freeform_own( int $id ): void {
	$post = get_post( $id );
	$run  = getenv( 'MODULA_E2E_RUN' );
	modula_e2e_freeform_assert( $post instanceof WP_Post, 'A created gallery or preset must exist.' );
	$actor  = get_current_user_id();
	$author = (int) $post->post_author;
	// duplicate-gallery names its copy "Copy of <source title>".
	$title = preg_replace( '/^Copy of /', '', $post->post_title );
	modula_e2e_freeform_assert( in_array( $post->post_type, array( 'modula-gallery', 'modula-defaults' ), true ) && $author === $actor && 0 === strpos( $title, $run . '-' ), 'Only a gallery or preset created by the owned primary actor may be marked.' );
	update_post_meta( $id, '_modula_wordpress_e2e_run', $run );
	modula_e2e_freeform_assert( get_post_meta( $id, '_modula_wordpress_e2e_run', true ) === $run, 'Created gallery ownership must persist.' );
}

function modula_e2e_freeform_page( int $id ): array {
	modula_e2e_freeform_snapshot( $id );
	$page = modula_e2e_insert(
		array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_author'  => get_current_user_id(),
			'post_title'   => getenv( 'MODULA_E2E_RUN' ) . '-freeform-selected',
			'post_content' => '[modula id="' . $id . '"]',
		)
	);
	return array( 'url' => get_permalink( $page ) );
}

/**
 * Abilities cannot add a second occurrence of an attachment; the editor's catalog write can.
 *
 * @param int $id Owned gallery ID.
 */
function modula_e2e_freeform_add_occurrence( int $id ): void {
	modula_e2e_freeform_snapshot( $id ); // Asserts run ownership before the write.
	$rows = Meta_Sync::get_images_v2( $id );
	modula_e2e_freeform_assert( isset( $rows[0] ), 'A duplicate occurrence needs an existing catalog row.' );
	$rows[]    = $rows[0];
	$persisted = Meta_Sync::persist_merged_gallery_items( $id, $rows, false );
	modula_e2e_freeform_assert( true === $persisted, 'Owned duplicate occurrence must persist.' );
	modula_e2e_output( array( 'occurrences' => count( Meta_Sync::get_images_v2( $id ) ) ) );
}

function modula_e2e_freeform_snapshot( int $id ): string {
	modula_e2e_freeform_assert( getenv( 'MODULA_E2E_RUN' ) === get_post_meta( $id, '_modula_wordpress_e2e_run', true ), 'Only owned galleries may be inspected.' );
	return hash( 'sha256', wp_json_encode( array( get_post( $id ), get_post_meta( $id ) ) ) );
}

function modula_e2e_freeform_discovery( string $mode ): array {
	$discovery  = modula_e2e_freeform_call( Integration::DISCOVER, array() );
	$settings   = $discovery['gallery_settings'];
	$recognized = $settings['recognized']['properties'];
	$usable     = $settings['usable']['properties'];
	modula_e2e_freeform_assert( in_array( 'freeform', $recognized['general']['properties']['type']['enum'], true ), 'Freeform must be recognized in every edition.' );
	modula_e2e_freeform_assert( ( 'pro' === $mode ) === in_array( 'freeform', $usable['general']['properties']['type']['enum'], true ), 'Freeform selection must use canonical Compatible Pro availability.' );
	modula_e2e_freeform_assert( ( 'pro' === $mode ) === isset( $usable['freeform']['properties']['placements'] ), 'Compatible Pro must advertise safe typed composition authoring.' );
	$type_rule = array_values(
		array_filter(
			$settings['requirements'],
			static function ( $row ) {
				return 'general.type' === $row['path'];
			}
		)
	)[0];
	$freeform  = array_values(
		array_filter(
			$type_rule['values'],
			static function ( $row ) {
				return 'freeform' === $row['value'];
			}
		)
	);
	modula_e2e_freeform_assert(
		array(
			array(
				'value'   => 'freeform',
				'feature' => 'modula-pro',
				'scope'   => 'base',
			),
		) === $freeform,
		'No Freeform-specific extension or plan may be invented.'
	);
	return $settings;
}

function modula_e2e_freeform_refusal( array $outcome, string $mode, string $path ): void {
	modula_e2e_freeform_assert( 'rejected' === $outcome['status'] && 'feature_unavailable' === $outcome['code'], 'Unavailable Freeform mutation must be refused.' );
	modula_e2e_freeform_assert( 'modula-pro' === $outcome['blockers'][0]['feature'] && $path === $outcome['blockers'][0]['path'], 'Freeform refusal must identify its canonical requirement and requested field.' );
	$commercial = 'lite' === $mode;
	modula_e2e_freeform_assert( ( $commercial ? 'needs_pro' : 'needs_service_update' ) === $outcome['blockers'][0]['reason'], 'Commercial and unfinished-authoring technical blockers must stay separate.' );
	modula_e2e_freeform_assert( isset( $outcome['recommendation'] ) === $commercial, 'Only commercial Freeform refusals produce an upsell.' );
	if ( $commercial ) {
		modula_e2e_freeform_assert( 'modula-pro' === $outcome['recommendation']['feature'] && false !== strpos( $outcome['recommendation']['message'], 'Freeform' ), 'Base Pro recommendation must identify the requested Freeform layout.' );
	}
}

function modula_e2e_freeform_gates( int $id, string $prefix, string $mode, array $placements ): array {
	$entries = array();
	foreach ( array( 'grid', 'freeform' ) as $type ) {
		$saved = Writer::patch(
			$id,
			array(
				'general'  => array( 'type' => $type ),
				'freeform' => array( 'placements' => $placements ),
			),
			true
		);
		modula_e2e_freeform_assert( ! is_wp_error( $saved ), 'Owned existing editor composition must be seeded successfully.' );
		foreach ( array( $placements, array() ) as $index => $geometry ) {
			$read    = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
			$input   = array(
				'request_id' => $prefix . '-geometry-' . $type . '-' . $index,
				'id'         => $id,
				'revision'   => $read['gallery']['revision'],
				'metadata'   => array( 'title' => 'Must not save a mixed free subset' ),
				'settings'   => array(
					'freeform' => array( 'placements' => $geometry ),
					'layout'   => array( 'gutter' => 97 ),
				),
			);
			$before  = modula_e2e_freeform_snapshot( $id );
			$outcome = modula_e2e_freeform_call( Update::OPERATION, $input );
			if ( 'lite' === $mode ) {
				modula_e2e_freeform_refusal( $outcome, $mode, 'freeform.placements' );
				modula_e2e_freeform_assert( modula_e2e_freeform_snapshot( $id ) === $before, 'Reset and dormant geometry refusals must write no gallery state or identities.' );
			} else {
				modula_e2e_freeform_assert( 'succeeded' === $outcome['status'], 'Compatible Pro can replace or reset active and dormant composition.' );
				$stored = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
				$reset  = array();
				foreach ( array_column( $placements, 'id' ) as $ordinal => $identity ) {
					$reset[] = array(
						'id' => $identity,
						'x'  => ( $ordinal % 3 ) * 8,
						'y'  => 3 > $ordinal ? 0 : 6,
						'w'  => 8,
						'h'  => 6,
						'z'  => $ordinal,
					);
				}
				modula_e2e_freeform_assert( ( $geometry ? $geometry : $reset ) === $stored['gallery']['settings']['freeform']['placements'], 'Replacement preserves overlap and reset uses the known 4:3 fixture layout.' );
			}
			modula_e2e_freeform_assert( modula_e2e_freeform_call( Update::OPERATION, $input ) === $outcome, 'Refusal replay must stay terminal.' );
			$entries[] = array(
				'input'   => $input,
				'outcome' => $outcome,
			);
		}
	}
	$saved = Writer::patch( $id, array( 'freeform' => array( 'placements' => $placements ) ), true );
	modula_e2e_freeform_assert( ! is_wp_error( $saved ), 'Restore the owned overlap fixture after reset validation.' );
	return $entries;
}

function modula_e2e_freeform_legacy_read( int $id, array $expected ): void {
	$raw    = get_post_meta( $id, Meta_Sync::IMAGES_V2_META_KEY, true );
	$rows   = Meta_Sync::get_images_v2( $id );
	$legacy = wp_json_encode( array( 'items' => array_merge( array( null, $rows[0], 'malformed-legacy-row' ), array_slice( $rows, 1 ) ) ) );
	modula_e2e_freeform_assert( is_string( $legacy ), 'Owned legacy envelope must encode.' );
	update_post_meta( $id, Meta_Sync::IMAGES_V2_META_KEY, wp_slash( $legacy ) );
	modula_e2e_freeform_assert( get_post_meta( $id, Meta_Sync::IMAGES_V2_META_KEY, true ) === $legacy, 'Legacy row fixture must persist.' );
	try {
		$before = modula_e2e_freeform_snapshot( $id );
		$read   = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
		modula_e2e_freeform_assert( $read['items'] === $expected, 'Malformed legacy rows must be skipped before identifying valid occurrences.' );
		modula_e2e_freeform_assert( modula_e2e_freeform_snapshot( $id ) === $before, 'Legacy identity projection must not repair stored rows.' );
	} finally {
		update_post_meta( $id, Meta_Sync::IMAGES_V2_META_KEY, wp_slash( $raw ) );
		modula_e2e_freeform_assert( get_post_meta( $id, Meta_Sync::IMAGES_V2_META_KEY, true ) === $raw, 'Legacy row fixture must restore exactly.' );
	}
}

function modula_e2e_freeform_nested_rest( int $id, string $prefix, array $read ): void {
	$nested  = false;
	$probe   = static function ( $response, $handler, $request ) use ( &$nested ) {
		if ( ! $nested && 'POST' === $request->get_method() ) {
			$nested = true;
			$inner  = rest_do_request( new WP_REST_Request( 'GET', '/wp/v2/types' ) );
			modula_e2e_freeform_assert( 200 === $inner->get_status(), 'Nested native REST read must complete.' );
		}
		return $response;
	};
	$input   = array(
		'request_id' => $prefix . '-nested-json-object',
		'id'         => $id,
		'revision'   => $read['gallery']['revision'],
		'settings'   => array( 'freeform' => array( 'placements' => new stdClass() ) ),
	);
	$request = new WP_REST_Request( 'POST', '/wp-abilities/v1/abilities/' . Update::OPERATION . '/run' );
	$request->set_header( 'Content-Type', 'application/json' );
	$request->set_body( wp_json_encode( array( 'input' => $input ) ) );
	$before = modula_e2e_freeform_snapshot( $id );
	add_filter( 'rest_request_before_callbacks', $probe, 20, 3 );
	try {
		$response = rest_do_request( $request );
		$outcome  = $response->get_data();
		modula_e2e_freeform_assert( $nested && 400 === $response->get_status() && 'ability_invalid_input' === ( $outcome['code'] ?? '' ), 'Nested REST must preserve the outer malformed JSON collection refusal: ' . wp_json_encode( $outcome ) );
		modula_e2e_freeform_assert( modula_e2e_freeform_snapshot( $id ) === $before, 'Malformed nested REST composition must not reset geometry or identities.' );
	} finally {
		remove_filter( 'rest_request_before_callbacks', $probe, 20 );
	}
}

function modula_e2e_freeform_media_denial( int $id, string $prefix, array $read ): void {
	$attachment = $read['items'][0]['id'];
	$denied     = static function ( $caps, $cap, $user, $args ) use ( $attachment ) {
		return 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $attachment ? array( 'do_not_allow' ) : $caps;
	};
	$before     = modula_e2e_freeform_snapshot( $id );
	add_filter( 'map_meta_cap', $denied, 100, 4 );
	try {
		$outcome = modula_e2e_freeform_call(
			Update::OPERATION,
			array(
				'request_id' => $prefix . '-media-denied',
				'id'         => $id,
				'revision'   => $read['gallery']['revision'],
				'settings'   => array( 'freeform' => array( 'placements' => array() ) ),
			)
		);
		modula_e2e_freeform_assert( 'forbidden' === $outcome['status'] && ! isset( $outcome['recommendation'] ) && ! isset( $outcome['blockers'] ), 'Current media denial must precede a Freeform purchase explanation in every edition.' );
		modula_e2e_freeform_assert( modula_e2e_freeform_snapshot( $id ) === $before, 'Media denial must not change geometry or identities.' );
	} finally {
		remove_filter( 'map_meta_cap', $denied, 100 );
	}
}

function modula_e2e_freeform_native( string $run ): array {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	$catalog = wp_json_file_decode( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json', array( 'associative' => true ) );
	$mode    = getenv( 'MODULA_E2E_MODE' );
	$prefix  = $run . '-' . $mode . '-freeform-native';
	$package = getenv( 'MODULA_E2E_PRO_PACKAGE_ROOT' );
	if ( 'pro' === $mode && $package ) {
		$author_file = ( new ReflectionClass( '\\Modula_Pro\\Abilities\\Freeform_Author' ) )->getFileName();
		modula_e2e_freeform_assert( realpath( $package . '/includes/abilities/class-freeform-author.php' ) === realpath( $author_file ), 'Packaged Pro must load its own Freeform author.' );
	}

	$created = modula_e2e_freeform_call(
		Creation::OPERATION,
		array(
			'request_id'     => $prefix . '-create',
			'title'          => $prefix,
			'status'         => 'draft',
			'attachment_ids' => array( $catalog['attachments'][0]['id'] ),
		)
	);
	modula_e2e_freeform_assert( 'succeeded' === $created['status'], 'Existing create-gallery must succeed.' );
	$id = $created['gallery']['id'];
	modula_e2e_freeform_own( $id );
	$rows      = Meta_Sync::get_images_v2( $id );
	$rows[]    = $rows[0];
	$rows[]    = array(
		'id'            => 'owned-freeform-block',
		'embeddedId'    => 'owned-freeform-block',
		'itemKind'      => 'content_block',
		'blockBodyHtml' => '<p>Owned Freeform block</p>',
	);
	$rows[]    = array(
		'id'           => 'owned-freeform-shortcode',
		'embeddedId'   => 'owned-freeform-shortcode',
		'itemKind'     => 'shortcode',
		'shortcodeRaw' => '[modula_owned_shortcodes_are_never_executed_on_read]',
	);
	$persisted = Meta_Sync::persist_merged_gallery_items( $id, $rows, false );
	modula_e2e_freeform_assert( true === $persisted, 'Owned duplicate/embedded catalog must persist.' );
	$before = modula_e2e_freeform_snapshot( $id );
	$read   = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
	$ids    = array_column( $read['items'], 'freeformId' );
	modula_e2e_freeform_nested_rest( $id, $prefix, $read );
	modula_e2e_freeform_media_denial( $id, $prefix, $read );
	modula_e2e_freeform_legacy_read( $id, $read['items'] );
	modula_e2e_freeform_assert( array( $rows[0]['id'] . ':0', $rows[0]['id'] . ':1', 'owned-freeform-block:0', 'owned-freeform-shortcode:0' ) === $ids, 'Each duplicate and embedded occurrence must have its own canonical identity.' );
	$page = modula_e2e_freeform_call(
		Integration::READ_GALLERY,
		array(
			'id'       => $id,
			'page'     => 2,
			'per_page' => 1,
		)
	);
	modula_e2e_freeform_assert( $page['items'][0]['freeformId'] === $ids[1], 'Pagination must preserve complete-catalog occurrence identity.' );
	$discovery = modula_e2e_freeform_discovery( $mode );
	modula_e2e_freeform_assert( modula_e2e_freeform_snapshot( $id ) === $before, 'Reads and discovery must not pin identities or write defaults.' );
	$input    = array(
		'request_id' => $prefix . '-select',
		'id'         => $id,
		'revision'   => $read['gallery']['revision'],
		'settings'   => array( 'general' => array( 'type' => 'freeform' ) ),
	);
	$selected = modula_e2e_freeform_call( Update::OPERATION, $input );
	if ( 'lite' === $mode ) {
		modula_e2e_freeform_refusal( $selected, $mode, 'general.type' );
		modula_e2e_freeform_assert( modula_e2e_freeform_snapshot( $id ) === $before, 'Lite selection must leave the gallery unchanged.' );
	} else {
		modula_e2e_freeform_assert( 'succeeded' === $selected['status'], 'Compatible Pro can select the existing layout.' );
		$selected_read = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
		modula_e2e_freeform_assert( 'freeform' === $selected_read['gallery']['settings']['general']['type'], 'Native selection must read back the saved type.' );
	}
	$placements = array(
		array(
			'id' => $ids[0],
			'x'  => 0,
			'y'  => 0,
			'w'  => 8,
			'h'  => 6,
			'z'  => 2,
		),
		array(
			'id' => $ids[1],
			'x'  => 2,
			'y'  => 1,
			'w'  => 8,
			'h'  => 6,
			'z'  => 0,
		),
		array(
			'id' => $ids[2],
			'x'  => 10,
			'y'  => 0,
			'w'  => 8,
			'h'  => 6,
			'z'  => 1,
		),
		array(
			'id' => $ids[3],
			'x'  => 0,
			'y'  => 8,
			'w'  => 8,
			'h'  => 6,
			'z'  => 3,
		),
	);
	$gates      = modula_e2e_freeform_gates( $id, $prefix, $mode, $placements );
	$read       = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
	modula_e2e_freeform_assert( 'freeform' === $read['gallery']['settings']['general']['type'] && $read['gallery']['settings']['freeform']['placements'] === $placements, 'Stored Freeform type and typed geometry must remain readable independently of visitor availability.' );
	$free = modula_e2e_freeform_call(
		Update::OPERATION,
		array(
			'request_id' => $prefix . '-free',
			'id'         => $id,
			'revision'   => $read['gallery']['revision'],
			'settings'   => array( 'layout' => array( 'gutter' => 21 ) ),
		)
	);
	modula_e2e_freeform_assert( 'succeeded' === $free['status'], 'Unrelated free patch must remain permitted.' );
	$after = modula_e2e_freeform_call( Integration::READ_GALLERY, array( 'id' => $id ) );
	modula_e2e_freeform_assert( $after['items'] === $read['items'] && $after['gallery']['settings']['freeform']['placements'] === $placements, 'Free patches must preserve dormant paid geometry and item identities.' );
	return array(
		'id'             => $id,
		'read'           => $after,
		'selected'       => $selected,
		'gates'          => $gates,
		'discovery'      => $discovery,
		'adapter_loaded' => class_exists( '\WP\MCP\Plugin', false ),
	);
}

try {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	if ( 'abilities-freeform-own' === $action ) {
		modula_e2e_freeform_own( (int) getenv( 'MODULA_E2E_FREEFORM_ID' ) );
		modula_e2e_output( array( 'owned' => true ) );
	} elseif ( 'abilities-freeform-page' === $action ) {
		modula_e2e_output( modula_e2e_freeform_page( (int) getenv( 'MODULA_E2E_FREEFORM_ID' ) ) );
	} elseif ( 'abilities-freeform-occurrence' === $action ) {
		modula_e2e_freeform_add_occurrence( (int) getenv( 'MODULA_E2E_FREEFORM_ID' ) );
	} elseif ( 'abilities-freeform-snapshot' === $action ) {
		modula_e2e_output( array( 'resource' => modula_e2e_freeform_snapshot( (int) getenv( 'MODULA_E2E_FREEFORM_ID' ) ) ) );
	} else {
		modula_e2e_output( modula_e2e_freeform_native( $run ) );
	}
} catch ( RuntimeException $modula_freeform_error ) {
	WP_CLI::error( $modula_freeform_error->getMessage() );
}
