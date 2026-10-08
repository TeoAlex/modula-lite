<?php
/** Settings commercial refusals at the native Abilities boundary. */

use Modula\V2\Abilities\Integration;
use Modula\V2\Abilities\Hover_Builder_Policy;
use Modula\V2\Abilities\Revision;
use Modula\V2\Abilities\Update;

/** Fail through the shared WordPress CLI lifecycle. */
function modula_e2e_settings_commercial_assert( bool $valid, string $message ): void {
	if ( ! $valid ) {
		WP_CLI::error( $message );
	}
}

/**
 * @return array<string,mixed> Retained native refusal and unchanged public read.
 */
function modula_e2e_settings_commercial( int $id, string $prefix, string $mode ): array {
	$read    = wp_get_ability( Integration::READ_GALLERY );
	$ability = wp_get_ability( Update::OPERATION );
	$current = $read->execute( array( 'id' => $id ) );
	modula_e2e_settings_commercial_assert( ! is_wp_error( $current ), 'Commercial settings fixture requires a readable gallery.' );
	$input    = array(
		'request_id' => $prefix . '-commercial-field',
		'id'         => $id,
		'revision'   => $current['gallery']['revision'],
		'metadata'   => array( 'title' => 'Blocked mixed metadata' ),
		'settings'   => array(
			'protection' => array( 'protection' => true ),
			'layout'     => array( 'gutter' => 97 ),
		),
	);
	$disabled = static function () {
		return array();
	};
	add_filter( 'pre_option_modula_pro_active_extensions', $disabled );
	try {
		$before  = Revision::state( $id );
		$outcome = $ability->execute( $input );
		modula_e2e_settings_commercial_assert( ! is_wp_error( $outcome ) && 'rejected' === $outcome['status'], 'Locked settings must return a schema-valid refusal.' );
		$blocker = $outcome['blockers'][0] ?? array();
		modula_e2e_settings_commercial_assert( 'protection.protection' === ( $blocker['path'] ?? '' ) && true === ( $blocker['value'] ?? null ), 'A locked boolean field must preserve its requested value context.' );
		modula_e2e_settings_commercial_assert( Revision::state( $id ) === $before, 'Refused mixed settings/metadata must preserve gallery, media and memberships.' );
		modula_e2e_settings_commercial_assert( $outcome === $ability->execute( $input ), 'Settings refusal replay must preserve the retained outcome.' );
	} finally {
		remove_filter( 'pre_option_modula_pro_active_extensions', $disabled );
	}
	modula_e2e_settings_commercial_assert( ( 'lite' === $mode ) === isset( $outcome['recommendation'] ), 'Only a commercial settings blocker receives a recommendation.' );
	modula_e2e_settings_commercial_assert( $outcome === $ability->execute( $input ), 'Entitlement changes must not execute a retained settings refusal.' );
	$premium = Hover_Builder_Policy::applied_builder( 'cinematic-dark' );
	modula_e2e_settings_commercial_assert( is_array( $premium ), 'The existing premium Hover Builder fixture must be available.' );
	return array(
		'input'           => $input,
		'outcome'         => $outcome,
		'read'            => $current,
		'premium_builder' => $premium,
		'products'        => modula_e2e_settings_products( $id ),
	);
}

/** @return array{revision:string,files:array<int,string>} Persisted product and source-byte evidence. */
function modula_e2e_settings_products( int $id ): array {
	$files = array();
	foreach ( \Modula\V2\Meta_Sync::get_images_v2( $id ) as $item ) {
		$attachment = (int) ( $item['id'] ?? 0 );
		if ( 'attachment' !== get_post_type( $attachment ) ) {
			continue;
		}
		$file = get_attached_file( $attachment );
		modula_e2e_settings_commercial_assert( is_string( $file ) && is_file( $file ), 'Owned settings source image must exist.' );
		$hash = hash_file( 'sha256', $file );
		modula_e2e_settings_commercial_assert( is_string( $hash ), 'Owned settings source image hash must be readable.' );
		$files[ $attachment ] = $hash;
	}
	return array(
		'revision' => Revision::state( $id ),
		'files'    => $files,
	);
}

/** Verify the persisted fixture after authenticated MCP requests. */
function modula_e2e_settings_commercial_snapshot(): void {
	$fixture = wp_json_file_decode( getenv( 'MODULA_E2E_SETTINGS_FILE' ), array( 'associative' => true ) );
	if ( ! is_array( $fixture ) || empty( $fixture['commercial']['input']['id'] ) ) {
		WP_CLI::error( 'The owned settings fixture is missing.' );
	}
	$id = (int) $fixture['commercial']['input']['id'];
	modula_e2e_settings_commercial_assert( getenv( 'MODULA_E2E_RUN' ) === get_post_meta( $id, '_modula_wordpress_e2e_run', true ), 'Settings snapshot requires a run-owned gallery.' );
	$products = modula_e2e_settings_products( $id );
	modula_e2e_settings_commercial_assert( $products === $fixture['commercial']['products'], 'Settings refusals changed persisted products or image bytes.' );
	modula_e2e_output(
		array(
			'passed'   => true,
			'products' => $products,
		)
	);
}

/** Verify availability is rechecked after protected transaction admission. */
function modula_e2e_settings_commercial_admission(): void {
	$actor = get_user_by( 'login', getenv( 'MODULA_E2E_RUN' ) );
	modula_e2e_settings_commercial_assert( $actor instanceof WP_User, 'The owned settings actor must exist.' );
	wp_set_current_user( $actor->ID );
	$fixture = wp_json_file_decode( getenv( 'MODULA_E2E_SETTINGS_FILE' ), array( 'associative' => true ) );
	modula_e2e_settings_commercial_assert( is_array( $fixture ), 'The owned admission fixture must exist.' );
	$input                = $fixture['commercial']['input'];
	$input['request_id'] .= '-admission';
	$before               = modula_e2e_settings_products( $input['id'] );
	$discovery            = wp_get_ability( Integration::DISCOVER )->execute( array() );
	modula_e2e_settings_commercial_assert( ! is_wp_error( $discovery ) && isset( $discovery['gallery_settings']['usable']['properties']['protection']['properties']['protection'] ), 'The included setting must be advertised before admission.' );
	$outcome = wp_get_ability( Update::OPERATION )->execute( $input );
	modula_e2e_settings_commercial_assert( ! is_wp_error( $outcome ) && 'rejected' === $outcome['status'] && 'needs_enable' === ( $outcome['blockers'][0]['reason'] ?? '' ), 'Availability loss at admission must refuse the atomic patch.' );
	modula_e2e_settings_commercial_assert( ! isset( $outcome['recommendation'] ), 'An included disabled extension must not receive a purchase recommendation.' );
	modula_e2e_settings_commercial_assert( modula_e2e_settings_products( $input['id'] ) === $before, 'Admission refusal must preserve product state and source bytes.' );
	modula_e2e_output(
		array(
			'passed'  => true,
			'input'   => $input,
			'outcome' => $outcome,
		)
	);
}
