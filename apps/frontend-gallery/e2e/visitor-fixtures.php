<?php
/** Temporary MU fixture: keep generated pages out of navigation on owned pages. */
// The locked runner installs this file and verifies/removes it during cleanup.
add_filter( 'get_pages', static function ( $pages ) {
	$lock = get_option( 'modula_wordpress_e2e_lock' );
	$marker = '_modula_wordpress_e2e_run';
	if ( is_admin() || ! is_array( $lock ) || empty( $lock['run'] ) || get_post_meta( get_queried_object_id(), $marker, true ) !== $lock['run'] ) {
		return $pages;
	}
	return array_values( array_filter( $pages, static function ( $page ) use ( $marker, $lock ) {
		return get_post_meta( $page->ID, $marker, true ) !== $lock['run'];
	} ) );
} );

// An owned, opt-in transport probe: no production ability or attachment access.
$probe_run = $_SERVER['HTTP_X_MODULA_E2E_VISUAL_PROBE'] ?? '';
$probe_lock = get_option( 'modula_wordpress_e2e_lock' );
if ( is_string( $probe_run ) && preg_match( '/^modula-e2e-[a-f0-9]{16}$/', $probe_run ) && ( $probe_lock['run'] ?? '' ) === $probe_run ) {
	add_action( 'wp_abilities_api_init', static function () use ( $probe_run ) {
		wp_register_ability( 'modula-e2e/visual-probe', array(
			'label' => 'Owned visual transport probe',
			'description' => 'Test-only paired result probe; never a production vision tool.',
			'category' => 'modula',
			'input_schema' => array( 'type' => 'object', 'properties' => array( 'shape' => array( 'type' => 'string', 'enum' => array( 'image', 'blocks' ) ) ), 'required' => array( 'shape' ), 'additionalProperties' => false ),
			'execute_callback' => static function () { return array( 'snapshot' => 'owned-snapshot' ); },
			'permission_callback' => static function () use ( $probe_run ) {
				return current_user_can( 'manage_options' ) && wp_get_current_user()->user_login === $probe_run;
			},
			'meta' => array( 'mcp' => array( 'public' => true, 'type' => 'tool' ) ),
		) );
	} );
	add_filter( 'mcp_adapter_default_server_config', static function ( $config ) {
		$config['tools'][] = 'modula-e2e/visual-probe';
		return $config;
	} );
	add_filter( 'mcp_adapter_tool_call_result', static function ( $result, $args, $name ) {
		if ( 'modula-e2e-visual-probe' !== $name || is_wp_error( $result ) ) { return $result; }
		// A known 1x1 PNG. Metadata and pixels originate in this same callback.
		$png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5p8AAAAASUVORK5CYII=';
		$content = array( array( 'type' => 'text', 'text' => wp_json_encode( $result ) ), array( 'type' => 'image', 'data' => $png, 'mimeType' => 'image/png' ) );
		if ( 'image' === $args['shape'] ) {
			return array( 'type' => 'image', 'results' => base64_decode( $png ), 'mimeType' => 'image/png', '_meta' => $result, 'content' => $content, 'structuredContent' => $result );
		}
		return array( 'content' => $content, 'structuredContent' => $result );
	}, 10, 3 );
}

/**
 * Whether the request opted in with `$header` naming the locked run, sent by that run's actor.
 *
 * @param string $header `$_SERVER` key of the opt-in header.
 * @return bool
 */
function modula_e2e_is_locked_actor_request( $header ) {
	$run = $_SERVER[ $header ] ?? '';
	if ( ! is_string( $run ) || ! preg_match( '/^modula-e2e-[a-f0-9]{16}$/', $run ) ) {
		return false;
	}
	$lock = get_option( 'modula_wordpress_e2e_lock' );
	$is_locked_run = ( $lock['run'] ?? '' ) === $run;
	return $is_locked_run && wp_get_current_user()->user_login === $run;
}

// A non-UTC timezone only for the locked test actor's opt-in requests.
add_action( 'init', static function () {
	if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_PUBLICATION_DATE' ) ) {
		return;
	}
	add_filter( 'pre_option_timezone_string', static function () { return 'Europe/Bucharest'; } );
} );

// Lite script translations for the gallery editor bundle, as a language pack would
// ship them, only for the locked test actor's opt-in requests (shared shell strings).
add_action( 'init', static function () {
	if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_SHELL_TRANSLATIONS' ) ) {
		return;
	}
	add_filter( 'pre_load_script_translations', static function ( $translations, $file, $handle, $domain ) {
		$bundle_file       = '-' . md5( \Modula\V2\Admin\Takeover_Shell_Translations::SOURCE_SCRIPT ) . '.json';
		$is_shell_language = \Modula\V2\Admin\Takeover_Shell_Translations::DOMAIN === $domain && is_string( $file ) && substr( $file, -strlen( $bundle_file ) ) === $bundle_file;
		if ( null !== $translations || ! $is_shell_language ) {
			return $translations;
		}
		return wp_json_encode( array( 'locale_data' => array( 'messages' => array( '' => array( 'domain' => 'messages' ), 'Help' => array( 'Help (E2E)' ), 'Documentation' => array( 'Documentation (E2E)' ), 'Status' => array( 'Status (E2E)' ) ) ) ) );
	}, 10, 4 );
} );

// A rejected Modula Settings save, only for the locked test actor's opt-in requests:
// the pre-update filter returns a WP_Error, as a validating extension would.
add_action( 'init', static function () {
	if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_SETTINGS_FAULT' ) ) {
		return;
	}
	add_filter( 'modula_settings_api_pre_update_modula_image_licensing_option', static function () {
		return new WP_Error( 'modula_e2e_settings_fault', 'Image licensing was rejected by the E2E fault.', array( 'status' => 400 ) );
	} );
} );

// Image compression available on the Local site, only for the locked test actor's
// opt-in requests: the environment check the settings class runs is filtered.
add_action(
	'init',
	static function () {
		if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_COMPRESSION_AVAILABLE' ) ) {
			return;
		}
		add_filter( 'modula_speedup_run_local_compression', '__return_true' );
	}
);

/**
 * The run's own Modula Debug Log storage: uploads moved under the run's folder,
 * so a Debug case never reads or clears the site's log. The settings-page
 * fixture seeds it the same way; cleanup removes it.
 *
 * @param string $run Locked run id.
 * @return callable `upload_dir` filter.
 */
function modula_e2e_settings_debug_uploads( $run ) {
	return static function ( $data ) use ( $run ) {
		$data['basedir'] = $data['basedir'] . '/' . $run . '/settings-debug';
		return $data;
	};
}

// The Modula Debug Log in the run's own storage, only for the locked test actor's
// opt-in requests. With `X-Modula-E2E-Debug-Log-Unavailable` as well, uploads
// report an error, so the service cannot open its storage and refuses to enable.
add_action( 'init', static function () {
	if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_DEBUG_LOG_ROOT' ) ) {
		return;
	}
	add_filter( 'upload_dir', modula_e2e_settings_debug_uploads( $_SERVER['HTTP_X_MODULA_E2E_DEBUG_LOG_ROOT'] ) );
	if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_DEBUG_LOG_UNAVAILABLE' ) ) {
		return;
	}
	add_filter( 'upload_dir', static function ( $data ) {
		$data['error'] = 'Uploads are unavailable for the E2E Debug log case.';
		return $data;
	}, 20 );
} );

// Compatible Pro's license expired past renewal grace, only for the locked test
// actor's opt-in requests: the stored license server answer and its cache read as
// a license that expired 30 days ago. Reads only, so nothing is stored; the license
// check answers from the filtered cache, so the license server is not called. The
// site's saved key stays, as Pro's state needs one.
add_action( 'init', static function () {
	if ( ! modula_e2e_is_locked_actor_request( 'HTTP_X_MODULA_E2E_LICENSE_EXPIRED' ) ) {
		return;
	}
	$expired = static function () {
		return (object) array(
			'status'           => 'expired',
			'license_key'      => 'modula-e2e-expired-license-0E2E',
			'product_name'     => 'Agency license',
			'product_slug'     => 'business',
			'expiration'       => time() - 30 * DAY_IN_SECONDS,
			'is_lifetime'      => false,
			'activation_limit' => 99,
			'activation_count' => 1,
		);
	};
	add_filter( 'pre_option_modula_pro_license_data', $expired );
	add_filter( 'pre_transient_modula_pro_license_status', $expired );
} );

/**
 * Whether the seed marked `$post_id` with `$meta_key` for an album visitor fixture, for the locked run.
 *
 * @param int    $post_id  Album or page ID.
 * @param string $meta_key Marker meta the seed stores with the run ID (an opt-in or an opt-out).
 * @return bool
 */
function modula_e2e_album_visitor_marked( $post_id, $meta_key ) {
	$lock = get_option( 'modula_wordpress_e2e_lock' );
	$run  = is_array( $lock ) ? (string) ( $lock['run'] ?? '' ) : '';
	return '' !== $run && $post_id > 0 && get_post_meta( $post_id, $meta_key, true ) === $run;
}

// Pro's Album visitor frontend rollout gate, on by default since album-frontend ticket 12: off only
// for the locked run's albums that opt out (album visitor spec's Beta album with the gate off).
add_filter(
	'modula_album_visitor_frontend',
	static function ( $enabled, $album_id ) {
		return $enabled && ! modula_e2e_album_visitor_marked( (int) $album_id, '_modula_e2e_album_visitor_gate_off' );
	},
	10,
	2
);

// The Albums editor takeover filter, held on while the locked run's page that opts in renders
// (it defaults to on since album-editor-1to1 ticket 34), so that page shows the filter makes
// no album Beta: its album without a stored `_modula_beta` stays classic for visitors.
add_filter(
	'modula_album_takeover_ui',
	static function ( $forced ) {
		if ( is_admin() || ! did_action( 'wp' ) ) {
			return $forced;
		}
		return $forced || modula_e2e_album_visitor_marked( get_queried_object_id(), '_modula_e2e_album_takeover_ui' );
	}
);

add_action( 'plugins_loaded', static function () {
	if ( defined( 'MODULA_PATH' ) && is_file( MODULA_PATH . 'apps/frontend-gallery/e2e/vimeo-showcase-fixtures.php' ) ) {
		require MODULA_PATH . 'apps/frontend-gallery/e2e/vimeo-showcase-fixtures.php';
	}
} );
