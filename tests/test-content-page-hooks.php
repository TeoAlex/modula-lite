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

	$GLOBALS['modula_content_page_post_types'] = array( 'modula-gallery' );

	function post_type_exists( $post_type ) {
		return in_array( $post_type, $GLOBALS['modula_content_page_post_types'], true );
	}

	function wp_count_posts() {
		return (object) array(
			'publish' => 2,
			'draft'   => 1,
			'trash'   => 4,
		);
	}

	/**
	 * Records the header bell avatar and bubble removal requests.
	 */
	class Modula_Admin_Assets {
		/** @var array<int, array{0: string, 1: string}> */
		public static $icons = array();
		/** @var int */
		public static $bubble_removals = 0;

		public static function add_notifications_icon( $handle, $property ) {
			self::$icons[] = array( $handle, $property );
		}

		public static function dequeue_wpchill_notification_bubble() {
			++self::$bubble_removals;
		}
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
	modula_content_page_hooks_assert(
		'' === $filtered_config['presetsUrl'] && 0 === $filtered_config['presetsCount'] && '' === $filtered_config['licensesUrl'] && 0 === $filtered_config['licensesCount'],
		'without Pro post types the Presets and Licenses sections have no screen and count 0'
	);
	modula_content_page_hooks_assert( array( array( 'modula-gallery-listing', 'modulaContentPageNotifications' ) ) === Modula_Admin_Assets::$icons, 'the header bell avatar is printed for the content page script' );
	modula_content_page_hooks_assert(
		'none' === $filtered_config['licenseState'] && array() === $filtered_config['proOnlyGalleryTypes'],
		'without the license card there is no license, and Lite lists no Pro-only gallery types'
	);

	Content_Page_Admin::hide_notification_bubble( 'edit.php' );
	modula_content_page_hooks_assert( 0 === Modula_Admin_Assets::$bubble_removals, 'other admin screens keep the floating WPChill bubble' );
	Content_Page_Admin::hide_notification_bubble( 'modula-gallery_page_modula-gallery-listing' );
	modula_content_page_hooks_assert( 1 === Modula_Admin_Assets::$bubble_removals, 'the content page removes the floating WPChill bubble its bell replaces' );

	// With Pro's Defaults and Image Licensing post types, the sections link to their list screens.
	$GLOBALS['modula_content_page_post_types'] = array( 'modula-gallery', 'modula-defaults', 'modula-image-license' );
	Content_Page_Admin::enqueue( 'modula-gallery_page_modula-gallery-listing' );
	modula_content_page_hooks_assert(
		'https://example.test/wp-admin/edit.php?post_type=modula-defaults' === $filtered_config['presetsUrl'] && 3 === $filtered_config['presetsCount'],
		'the Presets section links to the presets list and counts non-trash presets'
	);
	modula_content_page_hooks_assert(
		'https://example.test/wp-admin/edit.php?post_type=modula-image-license' === $filtered_config['licensesUrl'] && 3 === $filtered_config['licensesCount'],
		'the Licenses section links to the image licenses list'
	);

	// The license card the gallery editor reads; declared here so the first run had none.
	if ( ! class_exists( 'Modula_License_Card' ) ) {
		class Modula_License_Card {
			public static function current_state() {
				return 'renewal_grace';
			}
		}
	}
	Content_Page_Admin::enqueue( 'modula-gallery_page_modula-gallery-listing' );
	modula_content_page_hooks_assert( 'renewal_grace' === $filtered_config['licenseState'], 'the bootstrap carries the license card state, renewal grace included' );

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
