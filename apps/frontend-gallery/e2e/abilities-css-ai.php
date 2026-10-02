<?php
// phpcs:disable WordPress.PHP.YodaConditions.NotYoda -- Assertions compare captured expected values to fresh executions.
/** CSS proposals: real saves and bounded provider failures; live calls require explicit opt-in. */
use Modula\V2\Abilities\Requests;
use Modula\V2\Meta_Sync;
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== $run ) {
	exit( 1 ); }
function modula_css_assert( $ok, $message ) {
	if ( ! $ok ) {
		throw new RuntimeException( esc_html( $message ) ); } }
function modula_css_call( $name, $input ) {
	$abilities = wp_get_abilities();
	modula_css_assert( isset( $abilities[ 'modula/' . $name ] ), 'Missing ability: ' . $name );
	$result = $abilities[ 'modula/' . $name ]->execute( $input );
	modula_css_assert( ! is_wp_error( $result ), 'Ability error: ' . wp_json_encode( $result ) );
	return $result;
}
( static function () use ( $run, $action, $state, $marker ) {
	try {
		$actor = (int) get_user_by( 'login', $run )->ID;
		wp_set_current_user( $actor );
		$mode   = getenv( 'MODULA_E2E_MODE' );
		$prefix = $run . '-' . $mode . '-css';
		$id     = modula_e2e_insert(
			array(
				'post_type'   => 'modula-gallery',
				'post_status' => 'publish',
				'post_author' => $actor,
				'post_title'  => $prefix,
				'meta_input'  => array(
					'_modula_beta'  => '1',
					'_owned_secret' => 'DO-NOT-EXPOSE',
				),
			)
		);
		Meta_Sync::apply_new_beta_gallery_create_defaults( $id );
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Owned local runner artifact.
		$catalog = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
		Meta_Sync::persist_merged_gallery_items( $id, array( array( 'id' => $catalog['attachments'][0]['id'] ) ), false );
		$read    = static function () use ( $id ) {
			return modula_css_call( 'read-gallery', array( 'id' => $id ) );
		};
		$prompt  = 'Return CSS that applies outline: 7px solid rgb(17, 34, 51) !important to the gallery root itself, selector #modula-' . $id . '. No other visual changes, no media queries. Keep this exact outline value.';
		$before  = $read();
		$input   = array(
			'id'         => $id,
			'revision'   => $before['gallery']['revision'],
			'request_id' => $prefix . '-generate',
			'prompt'     => $prompt,
		);
		$calls   = 0;
		$observe = static function ( $pre, $args, $url ) use ( &$calls, $id ) {
			if ( false !== strpos( $url, '/gallery-css-contract/generate' ) ) {
				++$calls;
				$body = json_decode( $args['body'], true );
				modula_css_assert( $id === $body['galleryContext']['galleryId'] && '#modula-' . $id === $body['galleryContext']['rootSelector'], 'Correct scoped context.' );
				modula_css_assert( false === strpos( $args['body'], 'DO-NOT-EXPOSE' ), 'No private meta sent.' );
			}
			return $pre;
		};
		add_filter( 'pre_http_request', $observe, 1, 3 );
		$live     = '1' === getenv( 'MODULA_E2E_CSS_LIVE' );
		$proposal = null;
		$code     = '#modula-' . $id . ' { outline: 7px solid rgb(17, 34, 51) !important; }';
		if ( $live ) {
			$meta     = get_post_meta( $id );
			$proposal = modula_css_call( 'generate-gallery-css', $input );
			modula_css_assert( 'succeeded' === $proposal['status'] && ! empty( $proposal['css']['code'] ) && 1 === $calls, 'Live proposal: ' . wp_json_encode( $proposal ) );
			$code = $proposal['css']['code'];
			modula_css_assert( $meta === get_post_meta( $id ) && $before === $read(), 'Generation does not mutate gallery.' );
			modula_css_assert( $proposal === modula_css_call( 'generate-gallery-css', $input ) && $proposal === modula_css_call( 'recover-request', array( 'request_id' => $input['request_id'] ) ) && 1 === $calls, 'Replay and recovery do not repeat provider effect.' );
			$mismatch            = $input;
			$mismatch['prompt'] .= ' changed';
			modula_css_assert( 'request_payload_mismatch' === modula_css_call( 'generate-gallery-css', $mismatch )['code'], 'Request identity binds prompt.' );
		}
		// Local contract checks inject failures only; they cannot stand in for live success.
		foreach ( array( 'refused', 'server', 'timeout', 'malformed', 'missing', 'null', 'empty' ) as $failure ) {
			$stub = static function () use ( $failure ) {
				if ( 'timeout' === $failure ) {
					return new WP_Error( 'owned_timeout', 'DO-NOT-EXPOSE' ); }
				if ( in_array( $failure, array( 'missing', 'null' ), true ) ) {
					return array(
						'response' => array( 'code' => 200 ),
						'body'     => 'missing' === $failure ? '{}' : '{"code":null}',
					);
				}
				return array(
					'response' => array( 'code' => 'refused' === $failure ? 429 : ( 'server' === $failure ? 503 : 200 ) ),
					'body'     => wp_json_encode(
						array(
							'message' => 'DO-NOT-EXPOSE',
							'code'    => 'malformed' === $failure ? array( 'DO-NOT-EXPOSE' ) : '',
						)
					),
				);
			};
			add_filter( 'pre_http_request', $stub, 10, 3 );
			$failed_input                = $input;
			$failed_input['request_id'] .= '-' . $failure;
			$count                       = $calls;
			$failed                      = modula_css_call( 'generate-gallery-css', $failed_input );
			$expected                    = in_array( $failure, array( 'refused', 'empty' ), true ) ? 'rejected' : 'uncertain';
			modula_css_assert( $expected === $failed['status'] && $count + 1 === $calls && false === strpos( wp_json_encode( $failed ), 'DO-NOT-EXPOSE' ), 'Redacted ' . $failure . ': ' . wp_json_encode( $failed ) );
			modula_css_assert( $failed === modula_css_call( 'generate-gallery-css', $failed_input ) && $failed === modula_css_call( 'recover-request', array( 'request_id' => $failed_input['request_id'] ) ) && $count + 1 === $calls, 'Failure replay/recovery cannot retry.' );
			if ( 'refused' === $failure ) {
				$rest = new WP_REST_Request( 'POST', '/modula/v2/gallery/' . $id . '/generate-custom-css' );
				$rest->set_param( 'userPrompt', $prompt );
				modula_css_assert( 429 === rest_do_request( $rest )->get_status(), 'Existing editor REST uses shared provider.' );
			}
			remove_filter( 'pre_http_request', $stub, 10 );
		}
		$denied = static function ( $caps, $cap, $user, $args ) use ( $id ) {
			return 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $id ? array( 'do_not_allow' ) : $caps;
		};
		add_filter( 'map_meta_cap', $denied, 10, 4 );
		modula_css_assert( 'forbidden' === modula_css_call( 'recover-request', array( 'request_id' => $failed_input['request_id'] ) )['status'], 'Recovery checks current object rights.' );
		$denied_input                = $input;
		$denied_input['request_id'] .= '-denied';
		modula_css_assert( 'forbidden' === modula_css_call( 'generate-gallery-css', $denied_input )['status'], 'Generation checks current object rights.' );
		remove_filter( 'map_meta_cap', $denied, 10 );
		$count = $calls;
		$rest  = new WP_REST_Request( 'PATCH', '/modula/v2/gallery/' . $id . '/settings' );
		$rest->set_header( 'Content-Type', 'application/json' );
		$rest->set_body( wp_json_encode( array( 'layout' => array( 'gutter' => 23 ) ) ) );
		modula_css_assert( 200 === rest_do_request( $rest )->get_status(), 'Intervening editor save.' );
		$apply = array(
			'id'         => $id,
			'revision'   => $input['revision'],
			'request_id' => $prefix . '-stale-apply',
			'settings'   => array( 'style' => array( 'customCss' => $code ) ),
		);
		modula_css_assert( 'conflict' === modula_css_call( 'update-gallery', $apply )['status'], 'Stale proposal application conflicts.' );
		$stale                = $input;
		$stale['request_id'] .= '-stale';
		modula_css_assert( 'conflict' === modula_css_call( 'generate-gallery-css', $stale )['status'] && $calls === $count, 'Stale generation avoids provider.' );
		$apply['revision']   = $read()['gallery']['revision'];
		$apply['request_id'] = $prefix . '-apply';
		$applied             = modula_css_call( 'update-gallery', $apply );
		modula_css_assert( 'succeeded' === $applied['status'] && $applied === modula_css_call( 'update-gallery', $apply ), 'Explicit CSS application is replayable.' );
		$saved = Meta_Sync::get_settings_v2( $id, false );
		modula_css_assert( $code === $saved['style']['customCss'] && 23 === $saved['layout']['gutter'], 'Application preserves intervening settings.' );
		// Refused targets must not reach a provider, even with a new request identity.
		update_post_meta( $id, '_modula_bind_target_type', 'category' );
		$bound                = $input;
		$bound['request_id'] .= '-bound';
		modula_css_assert( 'rejected' === modula_css_call( 'generate-gallery-css', $bound )['status'] && $calls === $count, 'Bound targets refuse generation.' );
		delete_post_meta( $id, '_modula_bind_target_type' );
		$interrupted                = $input;
		$interrupted['request_id'] .= '-interrupted';
		Requests::claim( $interrupted, 'modula/generate-gallery-css' );
		Requests::context(
			$interrupted['request_id'],
			array(
				'started' => time() - 600,
				'css'     => array(
					'gallery_id' => $id,
					'revision'   => $input['revision'],
					'phase'      => 'provider_request',
				),
			)
		);
		$recovered = modula_css_call( 'recover-request', array( 'request_id' => $interrupted['request_id'] ) );
		modula_css_assert( 'uncertain' === $recovered['status'] && 'provider_request' === $recovered['css']['phase'] && $count === $calls, 'Interrupted generation retains stage without replaying provider.' );
		remove_filter( 'pre_http_request', $observe, 1 );
		$page = modula_e2e_insert(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => $prefix . '-public',
				'post_content' => '[modula id="' . $id . '"]',
			)
		);
		modula_e2e_output(
			array(
				'passed'          => true,
				'adapter_loaded'  => class_exists( '\\WP\\MCP\\Plugin' ),
				'gallery'         => $read()['gallery'],
				'page'            => get_permalink( $page ),
				'code'            => $code,
				'prompt'          => $prompt,
				'proposal'        => $proposal,
				'live_provider'   => $live,
				'live_calls'      => $live ? 1 : 0,
				'failure_request' => $failed_input['request_id'],
			)
		);
	} catch ( Throwable $error ) {
		WP_CLI::error( $error->getMessage() ); }
} )();
