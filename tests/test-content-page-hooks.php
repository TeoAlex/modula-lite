<?php
/**
 * CLI tests: the content page keeps the listing names Pro hooks into.
 *
 * The app was renamed to content-page (ADR 0055), but Pro's album takeover,
 * presets listing integration and bulk editor still filter
 * `modula_gallery_listing_config`, run on `modula_gallery_listing_enqueue`,
 * depend on the `modula-gallery-listing` script handle, read the
 * `modulaGalleryListing` global and look for `modula-gallery-listing-root`.
 *
 * Seams: Content_Page_Admin::enqueue() and render_page().
 *
 * php tests/test-content-page-hooks.php
 *
 * @package Modula
 */

namespace Modula {
	/**
	 * Records the assets the content page loads.
	 */
	class Scripts {
		/** @var array<int, array{0: string, 1: string, 2: string}> */
		public static $loaded = array();

		public static function get_instance() {
			return new self();
		}

		public function load_js_asset( $handle, $src ) {
			self::$loaded[] = array( 'js', $handle, $src );
		}

		public function load_css_asset( $handle, $src ) {
			self::$loaded[] = array( 'css', $handle, $src );
		}
	}
}

namespace Modula\V2\Admin {
	/**
	 * The editor choice constants the bootstrap reads.
	 */
	class Beta_Gallery_Admin {
		const QUERY_ARG                   = 'modula_editor';
		const PRESET_QUERY_ARG            = 'modula_preset';
		const CREATE_CHOICE_NONCE_ACTIONS = array(
			'modula-gallery' => 'gallery',
			'modula-album'   => 'album',
		);
	}

	/**
	 * No extensions in this run.
	 */
	class Settings_Editor_Metabox {
		public static function get_extension_entitlements_for_editor() {
			return array();
		}
	}
}

namespace {
	use Modula\V2\Admin\Content_Page_Admin;

	$GLOBALS['modula_content_page_hooks_failures'] = 0;
	$GLOBALS['modula_content_page_hooks']          = array();
	$GLOBALS['modula_content_page_localized']      = array();

	/**
	 * @param bool   $ok  Assertion.
	 * @param string $msg Label.
	 * @return void
	 */
	function modula_content_page_hooks_assert( $ok, $msg ) {
		if ( $ok ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_content_page_hooks_failures'];
		echo "FAIL - {$msg}\n";
	}

	define( 'ABSPATH', true );
	define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );
	define( 'MODULA_URL', 'https://example.test/wp-content/plugins/modula-lite/' );

	function add_filter( $hook, $callback ) {
		$GLOBALS['modula_content_page_hooks'][ $hook ][] = $callback;
	}

	function add_action( $hook, $callback ) {
		add_filter( $hook, $callback );
	}

	function apply_filters( $hook, $value ) {
		foreach ( $GLOBALS['modula_content_page_hooks'][ $hook ] ?? array() as $callback ) {
			$value = $callback( $value );
		}
		return $value;
	}

	function do_action( $hook ) {
		foreach ( $GLOBALS['modula_content_page_hooks'][ $hook ] ?? array() as $callback ) {
			$callback();
		}
	}

	function wp_localize_script( $handle, $name, $data ) {
		$GLOBALS['modula_content_page_localized'][] = array( $handle, $name, $data );
	}

	function wp_create_nonce( $action ) {
		return 'nonce-' . $action;
	}

	function admin_url( $path ) {
		return 'https://example.test/wp-admin/' . $path;
	}

	function post_type_exists( $post_type ) {
		return 'modula-gallery' === $post_type;
	}

	function get_post_type_object( $post_type ) {
		if ( ! post_type_exists( $post_type ) ) {
			return null;
		}
		return (object) array(
			'cap' => (object) array(
				'edit_posts'   => 'edit_posts',
				'create_posts' => 'edit_posts',
			),
		);
	}

	function current_user_can() {
		return true;
	}

	function modula_is_compatible_pro() {
		return false;
	}

	function wp_die() {
		throw new Exception( 'die' );
	}

	function esc_html__( $text ) {
		return $text;
	}

	require dirname( __DIR__ ) . '/includes/v2/rest/class-content-page-controller.php';
	require dirname( __DIR__ ) . '/includes/v2/admin/class-content-page-admin.php';

	$filtered_config = null;
	$enqueue_calls   = 0;
	add_filter(
		'modula_gallery_listing_config',
		function ( $config ) use ( &$filtered_config ) {
			$filtered_config            = $config;
			$config['canUseBulkEditor'] = true;
			return $config;
		}
	);
	add_action(
		'modula_gallery_listing_enqueue',
		function () use ( &$enqueue_calls ) {
			++$enqueue_calls;
		}
	);

	// Another admin screen loads nothing and fires nothing.
	Content_Page_Admin::enqueue( 'edit.php' );
	modula_content_page_hooks_assert( array() === \Modula\Scripts::$loaded && null === $filtered_config && 0 === $enqueue_calls, 'other admin screens load no content page assets or hooks' );

	Content_Page_Admin::enqueue( 'modula-gallery_page_modula-gallery-listing' );

	modula_content_page_hooks_assert(
		array(
			array( 'js', 'modula-gallery-listing', 'assets/js/admin/content-page' ),
			array( 'css', 'modula-gallery-listing', 'assets/js/admin/content-page' ),
		) === \Modula\Scripts::$loaded,
		'the content-page bundle loads under the modula-gallery-listing handle Pro depends on'
	);
	modula_content_page_hooks_assert( file_exists( MODULA_PATH . 'assets/js/admin/content-page/index.asset.php' ), 'the built content-page bundle is where the page loads it from' );
	modula_content_page_hooks_assert( is_array( $filtered_config ) && 'nonce-wp_rest' === $filtered_config['nonce'], 'modula_gallery_listing_config reaches a hooked callback with the bootstrap' );
	modula_content_page_hooks_assert(
		is_array( $filtered_config ) && 'https://example.test/wp-admin/edit.php?post_type=modula-gallery&page=modula-gallery-listing' === $filtered_config['listUrl'],
		'the bootstrap list URL keeps the modula-gallery-listing page slug'
	);
	modula_content_page_hooks_assert( 1 === $enqueue_calls, 'modula_gallery_listing_enqueue reaches a hooked callback once' );

	$localized = $GLOBALS['modula_content_page_localized'];
	modula_content_page_hooks_assert(
		1 === count( $localized ) && 'modula-gallery-listing' === $localized[0][0] && 'modulaGalleryListing' === $localized[0][1],
		'the bootstrap stays on the modulaGalleryListing global Pro reads'
	);
	modula_content_page_hooks_assert( 1 === count( $localized ) && true === $localized[0][2]['canUseBulkEditor'], 'the filtered bootstrap is what the page receives' );

	ob_start();
	Content_Page_Admin::render_page();
	$page_html = ob_get_clean();
	modula_content_page_hooks_assert( false !== strpos( $page_html, 'id="modula-gallery-listing-root"' ), 'the page mounts on modula-gallery-listing-root, which Pro detects' );
	modula_content_page_hooks_assert( false !== strpos( $page_html, 'modula-content-page-wrap' ), 'the page wrapper carries the content-page class' );

	if ( $GLOBALS['modula_content_page_hooks_failures'] ) {
		echo "\n{$GLOBALS['modula_content_page_hooks_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
