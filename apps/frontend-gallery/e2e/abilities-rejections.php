<?php
/** Terminal feature-refusal checks using the shared owned Local native lifecycle. */
use Modula\V2\Abilities\Requests;
use Modula\V2\Abilities\Site_Settings;
use Modula\V2\Abilities\Revision;
use Modula\V2\Meta_Sync;

function modula_e2e_rejection_assert( bool $ok, string $message ): void {
	if ( ! $ok ) {
		throw new RuntimeException( esc_html( $message ) );
	}
}

function modula_e2e_rejection_call( string $name, array $input ): array {
	$result = wp_get_ability( $name )->execute( $input );
	modula_e2e_rejection_assert( is_array( $result ), $name . ': ' . wp_json_encode( $result ) );
	return $result;
}

function modula_e2e_rejection_snapshot( array $entries ): string {
	global $wpdb;
	$targets = array();
	foreach ( $entries as $entry ) {
		if ( isset( $entry['input']['id'] ) ) {
			$targets[] = get_post_meta( $entry['input']['id'] );
		}
		if ( isset( $entry['input']['attachment_id'] ) ) {
			$targets[] = hash_file( 'sha256', get_attached_file( $entry['input']['attachment_id'] ) );
		}
	}
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- Owned fixture effect observer, not a production query.
	$count = $wpdb->get_var( "SELECT COUNT(*) FROM {$wpdb->posts} WHERE post_type = 'attachment'" );
	return hash( 'sha256', wp_json_encode( array( $targets, $count, get_option( 'modula_watermark' ) ) ) );
}

function modula_e2e_rejections( string $run, string $action ): void {
	wp_set_current_user( get_user_by( 'login', $run )->ID );
	$actor        = get_current_user_id();
	$fixture_path = getenv( 'MODULA_E2E_REJECTION_FILE' );
	$network      = 0;
	$deny_network = static function () use ( &$network ) {
		++$network;
		return new WP_Error( 'unexpected_provider', 'Rejection/replay must not invoke a provider.' );
	};
	add_filter( 'pre_http_request', $deny_network );
	try {
		if ( 'abilities-rejections' === $action ) {
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Owned runner catalog.
			$catalog = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
			$id      = modula_e2e_insert(
				array(
					'post_type'   => 'modula-gallery',
					'post_status' => 'draft',
					'post_title'  => $run . ' refusals',
					'post_author' => $actor,
					'meta_input'  => array( '_modula_beta' => '1' ),
				)
			);
			Meta_Sync::apply_new_beta_gallery_create_defaults( $id );
			$attachment = $catalog['attachments'][0]['id'];
			Meta_Sync::persist_merged_gallery_items( $id, array( array( 'id' => $attachment ) ), false );
			$base    = array(
				'id'       => $id,
				'revision' => str_repeat( 'a', 64 ),
			);
			$inputs  = array(
				\Modula\V2\Abilities\Watermark::APPLY => $base + array( 'attachment_id' => $attachment ),
				\Modula\V2\Abilities\Video::UPDATE    => $base + array(
					'video_changes' => array(
						array(
							'action'  => 'remove',
							'item_id' => 'video_template_1',
						),
					),
				),
				\Modula\V2\Abilities\Instagram::SYNC  => $base,
				\Modula\V2\Abilities\Proofing::UPDATE => $base + array( 'settings' => array( 'imageProofing' => true ) ),
				Site_Settings::EXTENSION              => array(
					'revision'  => Site_Settings::revision(),
					'extension' => 'modula-albums',
					'enabled'   => false,
				),
				Site_Settings::UPDATE                 => array(
					'revision' => Site_Settings::revision(),
					'settings' => array( 'modula_watermark' => array( 'watermark_margin' => 14 ) ),
				),
				\Modula\V2\Abilities\Proofing::CREATE => $base + array( 'user_id' => $actor ),
			);
			$entries = array();
			foreach ( $inputs as $name => $input ) {
				$input['request_id'] = $run . '-' . getenv( 'MODULA_E2E_REJECTION_PREFIX' ) . '-' . count( $entries );
				$entries[]           = array(
					'operation' => $name,
					'input'     => $input,
				);
			}
			$before = modula_e2e_rejection_snapshot( $entries );
			foreach ( $entries as &$entry ) {
				$outcome = modula_e2e_rejection_call( $entry['operation'], $entry['input'] );
				modula_e2e_rejection_assert( 'rejected' === $outcome['status'] && 'feature_unavailable' === $outcome['code'], 'Authorized feature rejection: ' . wp_json_encode( $outcome ) );
				modula_e2e_rejection_assert( 'rejected' === Requests::record( $entry['input']['request_id'] )['status'], 'Feature rejection is terminal.' );
				modula_e2e_rejection_assert( array() === array_intersect( array_keys( $outcome ), array( 'watermark', 'video', 'instagram', 'proofing' ) ), 'Refusal fabricates no effect progress.' );
				$entry['outcome'] = $outcome;
			}
			unset( $entry );
			$invalid                = $entries[0]['input'];
			$invalid['request_id'] .= '-malformed';
			$invalid['secret']      = 'must-not-persist';
			modula_e2e_rejection_assert( 'invalid_input' === modula_e2e_rejection_call( $entries[0]['operation'], $invalid )['code'] && null === Requests::record( $invalid['request_id'] ), 'Malformed input creates no request.' );
			$denied                = $entries[0]['input'];
			$denied['request_id'] .= '-denied';
			$deny                  = static function ( $caps ) {
				$caps['edit_posts']        = false;
				$caps['edit_others_posts'] = false;
				return $caps;
			};
			add_filter( 'user_has_cap', $deny );
			wp_get_ability( $entries[0]['operation'] )->execute( $denied );
			remove_filter( 'user_has_cap', $deny );
			modula_e2e_rejection_assert( null === Requests::record( $denied['request_id'] ), 'Unauthorized input creates no request.' );
			modula_e2e_rejection_assert( modula_e2e_rejection_snapshot( $entries ) === $before, 'Feature rejection makes no product/file effect.' );
			modula_e2e_output(
				array(
					'entries'    => $entries,
					'network'    => $network,
					'pro_loaded' => class_exists( '\Modula_Pro\Abilities\Intake_Executor' ),
				)
			);
			return;
		}
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Owned retained fixture.
		$entries = json_decode( file_get_contents( $fixture_path ), true )['entries'];
		$before  = modula_e2e_rejection_snapshot( $entries );
		foreach ( $entries as $entry ) {
			$input    = $entry['input'];
			$expected = $entry['outcome'];
			modula_e2e_rejection_assert( modula_e2e_rejection_call( Requests::RECOVER, array( 'request_id' => $input['request_id'] ) ) === $expected, 'Recover preserves rejection after availability change.' );
			modula_e2e_rejection_assert( modula_e2e_rejection_call( $entry['operation'], $input ) === $expected, 'Replay preserves rejection after availability change.' );
			$input['revision'] = str_repeat( 'b', 64 );
			modula_e2e_rejection_assert( 'request_payload_mismatch' === modula_e2e_rejection_call( $entry['operation'], $input )['code'], 'Changed revision cannot repurpose a terminal identity.' );
			if ( isset( $input['attachment_id'] ) || isset( $input['user_id'] ) ) {
				$resource      = (int) ( $input['attachment_id'] ?? $input['user_id'] );
				$capability    = isset( $input['attachment_id'] ) ? 'edit_post' : 'edit_user';
				$deny_resource = static function ( $caps, $cap, $user, $args ) use ( $resource, $capability ) {
					return $capability === $cap && (int) ( $args[0] ?? 0 ) === $resource ? array( 'do_not_allow' ) : $caps;
				};
				add_filter( 'map_meta_cap', $deny_resource, 10, 4 );
				$denied = modula_e2e_rejection_call( Requests::RECOVER, array( 'request_id' => $input['request_id'] ) );
				remove_filter( 'map_meta_cap', $deny_resource, 10 );
				modula_e2e_rejection_assert( 'forbidden' === $denied['status'], 'Independent attachment/client permission is current during recovery.' );
			}

			wp_set_current_user( 0 );
			modula_e2e_rejection_assert( null === Requests::record( $input['request_id'] ), 'Actor isolation has no request visibility.' );
			wp_set_current_user( $actor );
		}
		modula_e2e_rejection_assert( modula_e2e_rejection_snapshot( $entries ) === $before && 0 === $network, 'Historical inspection has no product/provider effect.' );
		$expired = $entries[0];
		$advance = static function () {
			return time() + Requests::RETENTION + 10;
		};
		add_filter( 'modula_abilities_time', $advance );
		modula_e2e_rejection_assert( 'expired' === modula_e2e_rejection_call( Requests::RECOVER, array( 'request_id' => $expired['input']['request_id'] ) )['status'], 'Expired identity cannot execute again.' );
		remove_filter( 'modula_abilities_time', $advance );
		if ( class_exists( '\Modula_Pro\Abilities\Intake_Executor' ) ) {
			$prior                = $entries[4]['input'];
			$prior['request_id'] .= '-new';
			$prior['revision']    = Site_Settings::revision();
			$prior['enabled']     = Site_Settings::read( array() )['extensions']['modula-albums']['enabled'];
			modula_e2e_rejection_assert( 'succeeded' === modula_e2e_rejection_call( Site_Settings::EXTENSION, $prior )['status'], 'Explicit new identity may execute with current availability.' );
		}
		modula_e2e_output(
			array(
				'passed'          => true,
				'network'         => $network,
				'state_unchanged' => true,
				'pro_loaded'      => class_exists( '\Modula_Pro\Abilities\Intake_Executor' ),
			)
		);
	} finally {
		remove_filter( 'pre_http_request', $deny_network );
	}
}
modula_e2e_rejections( $run, $action );
