<?php
/**
 * Divi page fixtures within the shared WordPress fixture lock, for the Divi specs
 * (divi-legacy-capture.spec.cjs, divi-native-module.spec.cjs); all content belongs to this run.
 *
 * - divi-legacy-environment:    the active theme and Divi version, so Divi 5 specs can skip elsewhere.
 * - divi-legacy-capture:        two owned Divi 4 pages from MODULA_E2E_DIVI_PAGE (content + meta),
 *                               one to save in the Visual Builder, one for the Migrator.
 * - divi-legacy-page:           one owned page from MODULA_E2E_DIVI_PAGE, titled MODULA_E2E_DIVI_TITLE.
 * - divi-legacy-read:           stored content and Divi meta of one owned page.
 * - divi-legacy-migrator-nonce: the Migrator's nonce for the browser's own session, so the spec can
 *                               call Divi's Migrator endpoint without loading the Migrator page
 *                               (which fetches remote roadmap data and writes site transients).
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! isset( $state['run'] ) || getenv( 'MODULA_E2E_RUN' ) !== $state['run'] ) {
	exit( 1 );
}

/**
 * The run's primary administrator.
 *
 * @param string $run    Run identifier, also the actor's login.
 * @param string $marker Ownership meta key.
 * @return int User ID; stops the action unless exactly one owned actor exists.
 */
function modula_e2e_divi_actor( $run, $marker ) {
	$users = get_users(
		array(
			'meta_key'   => $marker, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- One run's users, test-only.
			'meta_value' => $run, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value -- One run's users, test-only.
			'login__in'  => array( $run ),
			'fields'     => 'ID',
		)
	);
	if ( 1 !== count( $users ) ) {
		WP_CLI::error( 'Expected one test-owned actor.' );
	}
	return (int) $users[0];
}

/**
 * Divi's stored state of a page: content and the meta Divi writes.
 *
 * @param int $page_id Page ID.
 * @return array{content: string, meta: array<string, string>}
 */
function modula_e2e_divi_stored( $page_id ) {
	$meta = array();
	foreach ( get_post_meta( $page_id ) as $meta_key => $values ) {
		if ( 0 === strpos( $meta_key, '_et_' ) || '_global_colors_info' === $meta_key ) {
			$meta[ $meta_key ] = $values[0];
		}
	}
	ksort( $meta );
	return array(
		'content' => get_post_field( 'post_content', $page_id, 'raw' ),
		'meta'    => $meta,
	);
}

/**
 * The active theme and, when it is Divi, its builder version.
 *
 * @return array{template: string, divi_version: string}
 */
function modula_e2e_divi_environment() {
	return array(
		'template'     => get_template(),
		'divi_version' => defined( 'ET_BUILDER_PRODUCT_VERSION' ) ? ET_BUILDER_PRODUCT_VERSION : '',
	);
}

/**
 * The Divi page in MODULA_E2E_DIVI_PAGE; stops the action unless the Divi theme is active.
 *
 * @return array{content: string, meta: array<string, string>}
 */
function modula_e2e_divi_source_page() {
	if ( ! defined( 'ET_BUILDER_PRODUCT_VERSION' ) || 'Divi' !== get_template() ) {
		WP_CLI::error( 'The Divi theme must be active to create Divi pages.' );
	}
	$source = json_decode( (string) getenv( 'MODULA_E2E_DIVI_PAGE' ), true );
	if ( ! is_array( $source ) || ! is_string( $source['content'] ?? null ) || ! is_array( $source['meta'] ?? null ) ) {
		WP_CLI::error( 'MODULA_E2E_DIVI_PAGE must hold the page content and meta.' );
	}
	return $source;
}

/**
 * One owned published page storing the given Divi content and meta unchanged.
 *
 * @param array{content: string, meta: array<string, string>} $source Page content and meta.
 * @param int                                                 $author Author ID.
 * @param string                                              $title  Title suffix.
 * @return array{id: int, url: string}
 */
function modula_e2e_divi_insert_page( $source, $author, $title ) {
	$page_id = modula_e2e_insert(
		array(
			'post_type'    => 'page',
			'post_status'  => 'publish',
			'post_author'  => $author,
			'post_title'   => $title,
			// wp_insert_post() unslashes content and meta; Divi's attributes hold backslash escapes.
			'post_content' => wp_slash( $source['content'] ),
			'meta_input'   => wp_slash( $source['meta'] ),
		)
	);
	if ( modula_e2e_divi_stored( $page_id )['content'] !== $source['content'] ) {
		WP_CLI::error( "The page \"{$title}\" must store the Divi content unchanged." );
	}
	return array(
		'id'  => $page_id,
		'url' => get_permalink( $page_id ),
	);
}

/**
 * Two owned published pages holding the given Divi 4 page.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return array{divi_version: string, theme: string, pages: array<string, array{id: int, url: string}>}
 */
function modula_e2e_divi_capture_pages( $run, $marker ) {
	$source = modula_e2e_divi_source_page();
	$author = modula_e2e_divi_actor( $run, $marker );
	$pages  = array();
	foreach ( array( 'compat', 'migrated' ) as $page_state ) {
		$pages[ $page_state ] = modula_e2e_divi_insert_page( $source, $author, 'divi legacy ' . $page_state . ' ' . getenv( 'MODULA_E2E_MODE' ) );
	}
	return array(
		'divi_version' => ET_BUILDER_PRODUCT_VERSION,
		'theme'        => wp_get_theme()->get( 'Version' ),
		'pages'        => $pages,
	);
}

/**
 * One owned published page holding the Divi page in MODULA_E2E_DIVI_PAGE.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return array{id: int, url: string}
 */
function modula_e2e_divi_page( $run, $marker ) {
	$title = (string) getenv( 'MODULA_E2E_DIVI_TITLE' );
	if ( '' === $title ) {
		WP_CLI::error( 'MODULA_E2E_DIVI_TITLE must name the page.' );
	}
	return modula_e2e_divi_insert_page( modula_e2e_divi_source_page(), modula_e2e_divi_actor( $run, $marker ), $title );
}

/**
 * Stored state of one page this run owns.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return array{content: string, meta: array<string, string>}
 */
function modula_e2e_divi_read_page( $run, $marker ) {
	$page_id = (int) getenv( 'MODULA_E2E_DIVI_PAGE_ID' );
	if ( 'page' !== get_post_type( $page_id ) || get_post_meta( $page_id, $marker, true ) !== $run ) {
		WP_CLI::error( 'Only a page owned by this run can be read.' );
	}
	return modula_e2e_divi_stored( $page_id );
}

/**
 * The Migrator nonce for the session in MODULA_E2E_LOGGED_IN_COOKIE.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return array{nonce: string}
 */
function modula_e2e_divi_migrator_nonce( $run, $marker ) {
	$actor  = modula_e2e_divi_actor( $run, $marker );
	$cookie = (string) getenv( 'MODULA_E2E_LOGGED_IN_COOKIE' );
	if ( wp_validate_auth_cookie( $cookie, 'logged_in' ) !== $actor ) {
		WP_CLI::error( "The session cookie must belong to the run's actor." );
	}
	// wp_create_nonce() binds the nonce to the session token it reads from this cookie.
	$_COOKIE[ LOGGED_IN_COOKIE ] = $cookie;
	wp_set_current_user( $actor );
	return array( 'nonce' => wp_create_nonce( 'et_d5_readiness_convert_d4_to_d5_nonce' ) );
}

$modula_e2e_divi_actions = array(
	'divi-legacy-environment'    => 'modula_e2e_divi_environment',
	'divi-legacy-capture'        => 'modula_e2e_divi_capture_pages',
	'divi-legacy-page'           => 'modula_e2e_divi_page',
	'divi-legacy-read'           => 'modula_e2e_divi_read_page',
	'divi-legacy-migrator-nonce' => 'modula_e2e_divi_migrator_nonce',
);
if ( ! isset( $modula_e2e_divi_actions[ $action ] ) ) {
	WP_CLI::error( 'Unknown Divi legacy capture action.' );
}
modula_e2e_output( $modula_e2e_divi_actions[ $action ]( $run, $marker ) );
