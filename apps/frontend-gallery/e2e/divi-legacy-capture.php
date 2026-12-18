<?php
/**
 * Divi page fixtures within the shared WordPress fixture lock, for the Divi specs
 * (divi-legacy-capture, divi-native-module, divi-builder-preview); all content belongs to this run.
 *
 * - divi-legacy-environment:    the active theme and Divi version, so Divi 5 specs can skip elsewhere.
 * - divi-legacy-capture:        two owned Divi 4 pages from MODULA_E2E_DIVI_PAGE (content + meta),
 *                               one to save in the Visual Builder, one for the Migrator.
 * - divi-legacy-page:           one owned page from MODULA_E2E_DIVI_PAGE, titled MODULA_E2E_DIVI_TITLE.
 * - divi-legacy-galleries:      owned galleries from MODULA_E2E_DIVI_GALLERIES, each a copy of an
 *                               owned gallery with some settings changed, classic or Beta, published
 *                               unless the copy asks for a draft or a trashed gallery.
 * - divi-legacy-read:           stored content and Divi meta of one owned page.
 * - divi-legacy-migrator-nonce: the Migrator's nonce for the browser's own session, so the spec can
 *                               call Divi's Migrator endpoint without loading the Migrator page
 *                               (which fetches remote roadmap data and writes site transients).
 * - divi-legacy-builder-plugin-activate: Divi 4 through the Divi Builder plugin on Twenty
 *                               Twenty-Five.
 * - divi-legacy-builder-plugin-restore: the theme and that plugin's activation as the run began.
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! isset( $state['run'] ) || getenv( 'MODULA_E2E_RUN' ) !== $state['run'] ) {
	exit( 1 );
}

// The Divi Builder plugin, which runs Divi 4 on a theme without its own builder.
const MODULA_E2E_DIVI_BUILDER_PLUGIN = 'divi-builder/divi-builder.php';
// Not WP_DEFAULT_THEME: on WordPress betas that names a theme that logs notices on every request.
const MODULA_E2E_DIVI_BUILDER_THEME = 'twentytwentyfive';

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
 * The Divi page in MODULA_E2E_DIVI_PAGE; stops the action unless a Divi builder is active.
 *
 * @return array{content: string, meta: array<string, string>}
 */
function modula_e2e_divi_source_page() {
	if ( ! defined( 'ET_BUILDER_PRODUCT_VERSION' ) ) {
		WP_CLI::error( 'The Divi theme or the Divi Builder plugin must be active to create Divi pages.' );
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
 * @param mixed  $gallery_id Source gallery ID from the request.
 * @param string $run        Run identifier.
 * @param string $marker     Ownership meta key.
 * @return bool Whether it names a gallery this run owns.
 */
function modula_e2e_divi_is_owned_gallery( $gallery_id, $run, $marker ) {
	return is_int( $gallery_id )
		&& 'modula-gallery' === get_post_type( $gallery_id )
		&& get_post_meta( $gallery_id, $marker, true ) === $run;
}

/**
 * @param mixed  $copy   One entry of MODULA_E2E_DIVI_GALLERIES.
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return bool Whether it is a complete gallery copy of an owned gallery.
 */
function modula_e2e_divi_is_gallery_copy( $copy, $run, $marker ) {
	return is_array( $copy )
		&& is_string( $copy['title'] ?? null ) && '' !== $copy['title']
		&& modula_e2e_divi_is_owned_gallery( $copy['source'] ?? null, $run, $marker )
		&& is_bool( $copy['beta'] ?? null )
		&& is_array( $copy['settings'] ?? null )
		&& ( ! isset( $copy['item_link'] ) || is_string( $copy['item_link'] ) )
		&& ( ! isset( $copy['status'] ) || in_array( $copy['status'], array( 'publish', 'draft', 'trash' ), true ) );
}

/**
 * The gallery copies in MODULA_E2E_DIVI_GALLERIES, checked before any is made.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return array<int, array{title: string, source: int, beta: bool, settings: array, item_link?: string, status?: string}> Copies, in order.
 */
function modula_e2e_divi_gallery_copies( $run, $marker ) {
	$copies = json_decode( (string) getenv( 'MODULA_E2E_DIVI_GALLERIES' ), true );
	if ( ! is_array( $copies ) || array() === $copies || array_values( $copies ) !== $copies ) {
		WP_CLI::error( 'MODULA_E2E_DIVI_GALLERIES must be a list of gallery copies.' );
	}
	foreach ( $copies as $copy ) {
		if ( ! modula_e2e_divi_is_gallery_copy( $copy, $run, $marker ) ) {
			WP_CLI::error( 'Each gallery copy needs a title, an owned source gallery, a Beta flag and settings; an item link is optional text, and a status publish, draft or trash.' );
		}
	}
	return $copies;
}

/**
 * The source gallery's items, each linking to the copy's item link when it has one.
 *
 * @param array{source: int, item_link?: string} $copy Gallery copy.
 * @return array Items to store.
 */
function modula_e2e_divi_copy_items( $copy ) {
	$items = (array) get_post_meta( $copy['source'], 'modula-images', true );
	if ( ! isset( $copy['item_link'] ) ) {
		return $items;
	}
	foreach ( $items as &$item ) {
		$item['link'] = $copy['item_link'];
	}
	unset( $item );
	return $items;
}

/**
 * Owned galleries, each with the items and settings of its source gallery, the given settings
 * changed, and saved through the normal gallery save hooks in the order the catalog seed uses (the
 * Beta flag after the save). A trashed copy is saved published, then trashed as an author would.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @return array<int, array{id: int}> Galleries, in the order of MODULA_E2E_DIVI_GALLERIES.
 */
function modula_e2e_divi_galleries( $run, $marker ) {
	$galleries = array();
	foreach ( modula_e2e_divi_gallery_copies( $run, $marker ) as $copy ) {
		$gallery_id = modula_e2e_insert(
			array(
				'post_type'   => 'modula-gallery',
				'post_status' => 'draft' === ( $copy['status'] ?? '' ) ? 'draft' : 'publish',
				'post_title'  => $copy['title'],
			)
		);
		update_post_meta( $gallery_id, 'modula-settings', array_merge( (array) get_post_meta( $copy['source'], 'modula-settings', true ), $copy['settings'] ) );
		update_post_meta( $gallery_id, 'modula-images', modula_e2e_divi_copy_items( $copy ) );
		$saved = wp_update_post( array( 'ID' => $gallery_id ), true );
		if ( is_wp_error( $saved ) ) {
			WP_CLI::error( $saved );
		}
		if ( $copy['beta'] ) {
			update_post_meta( $gallery_id, '_modula_beta', 1 );
		}
		if ( 'trash' === ( $copy['status'] ?? '' ) && ! wp_trash_post( $gallery_id ) ) {
			WP_CLI::error( 'Could not trash the gallery copy.' );
		}
		$galleries[] = array( 'id' => $gallery_id );
	}
	return $galleries;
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

/**
 * Divi 4 through the Divi Builder plugin (4.x) on Twenty Twenty-Five. Options only:
 * switch_theme() would remap widgets and run the themes' switch hooks, and loading the plugin here
 * would put its builder next to the Divi theme's. The run lock keeps the original theme, so the
 * runner's restore and cleanup put it back after an interrupted spec; they restore the plugins too.
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @param array  $state  The run lock.
 * @param string $key    The run lock's option name.
 * @return array{plugin_version: string} The plugin's version; empty when it is not installed. Only
 *                                       a 4.x version switches the site.
 */
function modula_e2e_divi_builder_plugin_activate( $run, $marker, $state, $key ) {
	$version = get_plugins()[ MODULA_E2E_DIVI_BUILDER_PLUGIN ]['Version'] ?? '';
	if ( 0 !== strpos( $version, '4.' ) ) {
		return array( 'plugin_version' => $version );
	}
	if ( ! wp_get_theme( MODULA_E2E_DIVI_BUILDER_THEME )->exists() ) {
		WP_CLI::error( 'The theme ' . MODULA_E2E_DIVI_BUILDER_THEME . ' must be installed to run the Divi Builder plugin.' );
	}
	// An interrupted spec may have switched already; the theme the run began with is the one to keep.
	if ( ! isset( $state['theme'] ) ) {
		$state['theme'] = array(
			'template'   => get_option( 'template' ),
			'stylesheet' => get_option( 'stylesheet' ),
		);
		update_option( $key, $state, false );
	}
	update_option( 'template', MODULA_E2E_DIVI_BUILDER_THEME );
	update_option( 'stylesheet', MODULA_E2E_DIVI_BUILDER_THEME );
	update_option( 'active_plugins', array_merge( modula_e2e_divi_plugins_without_builder(), array( MODULA_E2E_DIVI_BUILDER_PLUGIN ) ) );
	return array( 'plugin_version' => $version );
}

/**
 * The theme and the Divi Builder plugin's activation as the run began (the other plugins stay as
 * the pass set them, e.g. Pro).
 *
 * @param string $run    Run identifier.
 * @param string $marker Ownership meta key.
 * @param array  $state  The run lock.
 * @param string $key    The run lock's option name.
 * @return array{restored: true}
 */
function modula_e2e_divi_builder_plugin_restore( $run, $marker, $state, $key ) {
	$active_plugins = modula_e2e_divi_plugins_without_builder();
	if ( in_array( MODULA_E2E_DIVI_BUILDER_PLUGIN, $state['active_plugins'], true ) ) {
		$active_plugins[] = MODULA_E2E_DIVI_BUILDER_PLUGIN;
	}
	update_option( 'active_plugins', $active_plugins );
	modula_e2e_restore_theme( $state, $key );
	return array( 'restored' => true );
}

/**
 * @return string[] Active plugins, without the Divi Builder plugin.
 */
function modula_e2e_divi_plugins_without_builder() {
	return array_values( array_diff( (array) get_option( 'active_plugins' ), array( MODULA_E2E_DIVI_BUILDER_PLUGIN ) ) );
}

$modula_e2e_divi_actions = array(
	'divi-legacy-environment'             => 'modula_e2e_divi_environment',
	'divi-legacy-capture'                 => 'modula_e2e_divi_capture_pages',
	'divi-legacy-page'                    => 'modula_e2e_divi_page',
	'divi-legacy-galleries'               => 'modula_e2e_divi_galleries',
	'divi-legacy-read'                    => 'modula_e2e_divi_read_page',
	'divi-legacy-migrator-nonce'          => 'modula_e2e_divi_migrator_nonce',
	'divi-legacy-builder-plugin-activate' => 'modula_e2e_divi_builder_plugin_activate',
	'divi-legacy-builder-plugin-restore'  => 'modula_e2e_divi_builder_plugin_restore',
);
if ( ! isset( $modula_e2e_divi_actions[ $action ] ) ) {
	WP_CLI::error( 'Unknown Divi legacy capture action.' );
}
modula_e2e_output( $modula_e2e_divi_actions[ $action ]( $run, $marker, $state, $key ) );
