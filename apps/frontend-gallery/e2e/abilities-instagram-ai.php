<?php
/** Native public abilities with owned cache fixtures, never simulated live provider success. */
use Modula\V2\Abilities\Requests;
use Modula\V2\Meta_Sync;
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== $run ) {
	exit( 1 ); }
function modula_ia_assert( $ok, $message ) {
	if ( ! $ok ) {
		throw new RuntimeException( $message ); } }
function modula_ia_call( $name, $input ) {
	$ability = wp_get_ability( 'modula/' . $name );
	modula_ia_assert( $ability, 'Missing ability: ' . $name );
	return $ability->execute( $input );
}
try {
	$actor = (int) get_user_by( 'login', $run )->ID;
	wp_set_current_user( $actor );
	$mode   = getenv( 'MODULA_E2E_MODE' );
	$prefix = $run . '-' . $mode . '-' . $action;
	$upload = wp_upload_dir();
	$file   = $upload['basedir'] . '/' . $run . '/' . $prefix . '.jpg';
	$canvas = imagecreatetruecolor( 50, 40 );
	imagefill( $canvas, 0, 0, imagecolorallocate( $canvas, 50, 150, 70 ) );
	imagejpeg( $canvas, $file );
	imagedestroy( $canvas );
	$attachment = wp_insert_attachment(
		array(
			'post_mime_type' => 'image/jpeg',
			'post_title'     => 'Original shared title',
			'post_status'    => 'inherit',
			'post_author'    => $actor,
			'meta_input'     => array(
				$marker                    => $run,
				'_wp_attachment_image_alt' => 'Original shared alt',
				'_modula_ai_report'        => array(
					'title'   => 'Cached proposed title',
					'altText' => 'Cached proposed alt',
					'secret'  => 'DO-NOT-EXPOSE',
				),
			),
		),
		$file
	);
	wp_update_attachment_metadata( $attachment, wp_generate_attachment_metadata( $attachment, $file ) );
	$galleries = array();
	for ( $i = 0; $i < 2; ++$i ) {
		$id = modula_e2e_insert(
			array(
				'post_type'   => 'modula-gallery',
				'post_status' => 'publish',
				'post_author' => $actor,
				'post_title'  => $prefix . '-' . $i,
				'meta_input'  => array( '_modula_beta' => '1' ),
			)
		);
		Meta_Sync::apply_new_beta_gallery_create_defaults( $id );
		Meta_Sync::persist_merged_gallery_items( $id, array( array( 'id' => $attachment ) ), false );
		$galleries[] = Modula\V2\Abilities\Integration::gallery( get_post( $id ) );
	}
	$id           = $galleries[0]['id'];
	$reads        = 0;
	$deny_network = static function () use ( &$reads ) {
		++$reads;
		return new WP_Error( 'owned_network_refusal', 'DO-NOT-EXPOSE' );
	};
	add_filter( 'pre_http_request', $deny_network );
	$ai = modula_ia_call( 'read-ai-attachment-state', array( 'id' => $attachment ) );
	modula_ia_assert( ! $ai['available'] && 'Cached proposed alt' === $ai['ai']['text']['alt'] && 0 === $reads && false === strpos( wp_json_encode( $ai ), 'DO-NOT-EXPOSE' ), 'Pure sanitized cache read on Local.' );
	$input = array(
		'id'         => $attachment,
		'revision'   => $ai['revision'],
		'request_id' => $prefix . '-ai',
	);
	modula_ia_assert( 'ai_unavailable' === modula_ia_call( 'generate-attachment-text', $input )['code'] && 0 === $reads, 'Local AI never contacts provider.' );
	// A process-local public hostname/config exercises existing-cache admission only, not live AI generation.
	$public     = static function () {
		return 'https://owned.example.org';
	};
	$enabled    = static function () {
		return 1;
	};
	$credential = static function () {
		return 'owned-test-placeholder';
	};
	add_filter( 'site_url', $public );
	add_filter( 'pre_option_use_modula_ai', $enabled );
	add_filter( 'pre_option_modula_ai_api_key', $credential );
	$generated = modula_ia_call( 'generate-attachment-text', $input );
	modula_ia_assert( 'succeeded' === $generated['status'] && $generated['ai']['cached'] && 0 === $reads, 'Explicit cache proposal: ' . wp_json_encode( $generated ) );
	modula_ia_assert( $generated === modula_ia_call( 'generate-attachment-text', $input ), 'Proposal replay preserves identity.' );
	$read = modula_ia_call( 'read-attachment', array( 'id' => $attachment ) );
	modula_ia_assert( 'Original shared title' === $read['attachment']['text']['title'] && 'Original shared alt' === $read['attachment']['text']['alt'], 'Generation cannot apply shared text.' );
	// A real provider-language option change must invalidate the previously issued revision.
	$language_before = get_option( 'modula_ai_language', null );
	if ( ! isset( $state['ability_site_options']['modula_ai_language'] ) ) {
		$state['ability_site_options']['modula_ai_language'] = array(
			'exists' => null !== $language_before,
			'value'  => $language_before,
		);
		update_option( $key, $state, false ); }
	update_option( 'modula_ai_language', 'ro' === $language_before ? 'en' : 'ro' );
	$config_stale                = $input;
	$config_stale['request_id'] .= '-provider-changed';
	$config_result               = modula_ia_call( 'generate-attachment-text', $config_stale );
	if ( null === $language_before ) {
		delete_option( 'modula_ai_language' );
	} else {
		update_option( 'modula_ai_language', $language_before ); }
	modula_ia_assert( 'conflict' === $config_result['status'], 'AI provider configuration changes invalidate revisions.' );
	$input['revision']    = modula_ia_call( 'read-ai-attachment-state', array( 'id' => $attachment ) )['revision'];
	$stale                = $input;
	$stale['request_id'] .= '-stale';
	$stale['revision']    = str_repeat( 'a', 64 );
	modula_ia_assert( 'conflict' === modula_ia_call( 'generate-attachment-text', $stale )['status'], 'Stale cache admission conflicts.' );
	$denied = static function ( $caps, $cap, $user, $args ) use ( $attachment ) {
		return 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $attachment ? array( 'do_not_allow' ) : $caps;
	};
	add_filter( 'map_meta_cap', $denied, 10, 4 );
	modula_ia_assert( 'forbidden' === modula_ia_call( 'recover-request', array( 'request_id' => $input['request_id'] ) )['status'], 'Proposal recovery checks current media rights.' );
	remove_filter( 'map_meta_cap', $denied, 10 );
	// Simulate only a failed provider confirmation, including a valid credit preflight.
	remove_filter( 'pre_http_request', $deny_network );
	$generation_calls = 0;
	$failure          = static function ( $pre, $args, $url ) use ( &$generation_calls ) {
		if ( false !== strpos( $url, '/projects/owner' ) ) {
			return array(
				'response' => array( 'code' => 200 ),
				'body'     => wp_json_encode(
					array(
						'project' => array(),
						'user'    => array(
							'plan'                 => array( 'limitImages' => 2 ),
							'bonusStockImages'     => 0,
							'currentRequestImages' => 0,
						),
					)
				),
			); }
		++$generation_calls;
		return new WP_Error( 'owned_timeout', 'DO-NOT-EXPOSE' );
	};
	add_filter( 'pre_http_request', $failure, 10, 3 );
	$lost                = $input;
	$lost['request_id'] .= '-lost';
	$lost['refresh']     = true;
	$uncertain           = modula_ia_call( 'generate-attachment-text', $lost );
	modula_ia_assert( 'uncertain' === $uncertain['status'] && 1 === $generation_calls && false === strpos( wp_json_encode( $uncertain ), 'DO-NOT-EXPOSE' ), 'Lost provider confirmation is uncertain and redacted.' );
	modula_ia_assert( $uncertain === modula_ia_call( 'generate-attachment-text', $lost ) && 1 === $generation_calls, 'Lost paid request is never retried.' );
	remove_filter( 'pre_http_request', $failure, 10 );
	add_filter( 'pre_http_request', $deny_network );
	$credit                = $lost;
	$credit['request_id'] .= '-credit';
	modula_ia_assert( 'ai_credit_unavailable' === modula_ia_call( 'generate-attachment-text', $credit )['code'], 'Unverified credit refuses generation.' );
	remove_filter( 'site_url', $public );
	remove_filter( 'pre_option_use_modula_ai', $enabled );
	remove_filter( 'pre_option_modula_ai_api_key', $credential );
	$output = array(
		'passed'           => true,
		'adapter_loaded'   => class_exists( '\WP\MCP\Plugin' ),
		'galleries'        => $galleries,
		'attachment_id'    => $attachment,
		'proposal_request' => $input['request_id'],
		'live_ai'          => 'unverified: localhost is intentionally unavailable',
	);
	if ( 'pro' === $mode ) {
		$ig = modula_ia_call( 'read-instagram-state', array( 'id' => $id ) );
		modula_ia_assert( ! is_wp_error( $ig ), 'Instagram must be enabled in Compatible Pro fixture.' );
		$output['live_instagram'] = $ig['configured'] ? 'configured; live sync not exercised by owned cache fixture' : 'unverified: no configured account';
		// Pure local read does not query or refresh the account.
		$before_calls = $reads;
		modula_ia_call( 'read-instagram-state', array( 'id' => $id ) );
		modula_ia_assert( $reads === $before_calls, 'Instagram state is a local read.' );
		if ( $ig['configured'] && 'abilities-instagram-ai' === $action ) {
			remove_filter( 'pre_http_request', $deny_network );
			$live_id = modula_e2e_insert(
				array(
					'post_type'   => 'modula-gallery',
					'post_status' => 'publish',
					'post_author' => $actor,
					'post_title'  => $prefix . '-live',
					'meta_input'  => array( '_modula_beta' => '1' ),
				)
			);
			Meta_Sync::apply_new_beta_gallery_create_defaults( $live_id );
			$cursor = null;
			for ( $attempt = 0; $attempt < 5; ++$attempt ) {
				$live_input = array(
					'id'         => $live_id,
					'revision'   => modula_ia_call( 'read-instagram-state', array( 'id' => $live_id ) )['revision'],
					'request_id' => $prefix . '-live-' . $attempt,
					'max_items'  => 1,
				);
				if ( $cursor ) {
					$live_input['after'] = $cursor; }
				$live                             = modula_ia_call( 'sync-instagram-gallery', $live_input );
				$output['live_instagram']         = array(
					'status'   => $live['status'],
					'code'     => $live['code'],
					'retained' => count( $live['instagram']['attachment_ids'] ?? array() ),
				);
				$output['live_instagram_request'] = $live_input['request_id'];
				if ( $output['live_instagram']['retained'] ) {
					$output['live_gallery'] = Modula\V2\Abilities\Integration::gallery( get_post( $live_id ) );
					$output['live_cursor']  = $cursor;
					break;
				}
				$cursor = $live['instagram']['after'] ?? null;
				if ( ! $cursor || ! in_array( $live['status'], array( 'succeeded', 'partial' ), true ) ) {
						break; }
			}
			$live_page           = modula_e2e_insert(
				array(
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_title'   => $prefix . '-live-page',
					'post_content' => '[modula id="' . $live_id . '"]',
				)
			);
			$output['live_page'] = get_permalink( $live_page );
			add_filter( 'pre_http_request', $deny_network );
		}
		add_filter( 'pre_option_modula_instagram_access_token', $credential );
		add_filter(
			'pre_option_modula_instagram_expiry_date',
			static function () {
				return time() + 600;
			}
		);
		$source = (string) ( 900000000 + $attachment );
		update_post_meta( $attachment, 'modula_instagram_image_id', $source );
		// This is an owned existing cache/media fixture, not a provider-success mock.
		$cache = static function () use ( $source ) {
			return array(
				'images' => array(
					array(
						'id'   => $source,
						'url'  => 'https://owned.example.org/image.jpg',
						'type' => 'image',
					),
				),
			);
		};
		add_filter( 'pre_transient_modula_images_list', $cache );
		Meta_Sync::persist_merged_gallery_items( $id, array(), false );
		$embedded = modula_ia_call(
			'update-gallery-items',
			array(
				'id'           => $id,
				'revision'     => modula_ia_call( 'read-gallery', array( 'id' => $id ) )['gallery']['revision'],
				'request_id'   => $prefix . '-block',
				'item_changes' => array(
					array(
						'action' => 'add',
						'id'     => 'owned-block',
						'kind'   => 'content_block',
						'fields' => array( 'title' => 'Preserved Instagram block' ),
					),
				),
			)
		);
		modula_ia_assert( 'succeeded' === $embedded['status'], 'Owned mixed-item fixture.' );
		$iginput = array(
			'id'         => $id,
			'revision'   => modula_ia_call( 'read-instagram-state', array( 'id' => $id ) )['revision'],
			'request_id' => $prefix . '-instagram',
			'refresh'    => false,
		);
		$synced  = modula_ia_call( 'sync-instagram-gallery', $iginput );
		modula_ia_assert( 'succeeded' === $synced['status'] && array( $attachment ) === $synced['instagram']['added_ids'], 'Existing Instagram media is added: ' . wp_json_encode( $synced ) );
		modula_ia_assert( $synced === modula_ia_call( 'sync-instagram-gallery', $iginput ) && $before_calls === $reads, 'Instagram replay never calls provider or duplicates rows.' );
		$iginput['request_id'] .= '-stale';
		modula_ia_assert( 'conflict' === modula_ia_call( 'sync-instagram-gallery', $iginput )['status'], 'Instagram stale revision conflicts.' );
		modula_ia_assert( in_array( 'owned-block', array_column( modula_ia_call( 'read-gallery', array( 'id' => $id ) )['items'], 'id' ), true ), 'Instagram preserves existing mixed content.' );
		// A separate real DB connection holds the shared importer identity lock.
		$other         = new wpdb( DB_USER, DB_PASSWORD, DB_NAME, DB_HOST );
		$identity_lock = 'modula_ig_' . get_current_blog_id() . '_' . md5( $source );
		modula_ia_assert( '1' === (string) $other->get_var( $other->prepare( 'SELECT GET_LOCK(%s, 0)', $identity_lock ) ), 'Own the competing import lock.' );
		$busy_input                = $iginput;
		$busy_input['request_id'] .= '-busy';
		$busy_input['revision']    = modula_ia_call( 'read-instagram-state', array( 'id' => $id ) )['revision'];
		try {
			$busy = modula_ia_call( 'sync-instagram-gallery', $busy_input ); } finally {
					$other->get_var( $other->prepare( 'SELECT RELEASE_LOCK(%s)', $identity_lock ) );
					$other->close(); }
			modula_ia_assert( 'partial' === $busy['status'] && 1 === $busy['instagram']['failed'], 'Concurrent ordinary intake cannot silently duplicate provider media.' );
			remove_filter( 'pre_transient_modula_images_list', $cache );
			$partial_cache = static function () use ( $source ) {
				return array(
					'images' => array(
						array(
							'id'   => $source,
							'url'  => 'https://owned.example.org/image.jpg',
							'type' => 'image',
						),
						array(
							'id'   => '0',
							'type' => 'invalid',
						),
					),
					'after'  => 'owned_cursor',
				);
			};
		add_filter( 'pre_transient_modula_images_list', $partial_cache );
		$iginput['request_id'] .= '-partial';
		$iginput['revision']    = modula_ia_call( 'read-instagram-state', array( 'id' => $id ) )['revision'];
		$partial                = modula_ia_call( 'sync-instagram-gallery', $iginput );
		modula_ia_assert( 'partial' === $partial['status'] && 1 === $partial['instagram']['failed'] && 'owned_cursor' === $partial['instagram']['after'], 'Partial cache page retains artifacts and cursor.' );
		remove_filter( 'pre_transient_modula_images_list', $partial_cache );
		$iginput['request_id'] .= '-network';
		$iginput['refresh']     = true;
		$iginput['revision']    = modula_ia_call( 'read-instagram-state', array( 'id' => $id ) )['revision'];
		// Refuse network through a dedicated cursor; do not clear the user's existing cache.
		$iginput['refresh'] = false;
		$iginput['after']   = 'owned_missing_cursor';
		$failed             = modula_ia_call( 'sync-instagram-gallery', $iginput );
		modula_ia_assert( 'instagram_provider_unavailable' === $failed['code'], 'Provider errors cannot become empty successful syncs.' );
		$output['instagram_request'] = $synced['request_id'];
	} else {
		modula_ia_assert( is_wp_error( modula_ia_call( 'read-instagram-state', array( 'id' => $id ) ) ), 'Lite refuses Instagram extension operation.' );
	}
	remove_filter( 'pre_http_request', $deny_network );
	$page           = modula_e2e_insert(
		array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_title'   => $prefix . '-public',
			'post_content' => '[modula id="' . $id . '"][modula id="' . $galleries[1]['id'] . '"]',
		)
	);
	$output['page'] = get_permalink( $page );
	modula_e2e_output( $output );
} catch ( Throwable $error ) {
	WP_CLI::error( $error->getMessage() ); }
