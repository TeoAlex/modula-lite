<?php
/**
 * CLI seam tests: modern visitor renderer assets must be present / fail visibly.
 *
 * php scripts/test-modern-visitor-renderer-assets.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_visitor_assets_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! defined( 'MODULA_PATH' ) ) {
	define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );
}

if ( ! defined( 'MODULA_URL' ) ) {
	define( 'MODULA_URL', 'http://example.test/wp-content/plugins/modula/' );
}

if ( ! defined( 'MODULA_LITE_VERSION' ) ) {
	define( 'MODULA_LITE_VERSION', '3.0.2-test' );
}

if ( ! function_exists( 'trailingslashit' ) ) {
	/**
	 * @param string $value Path.
	 * @return string
	 */
	function trailingslashit( $value ) {
		return rtrim( (string) $value, '/\\' ) . '/';
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function esc_html__( $text, $domain = '' ) {
		unset( $domain );
		return (string) $text;
	}
}

if ( ! function_exists( 'esc_html' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html( $text ) {
		return htmlspecialchars( (string) $text, ENT_QUOTES, 'UTF-8' );
	}
}

if ( ! function_exists( 'esc_url' ) ) {
	/**
	 * @param string $url URL.
	 * @return string
	 */
	function esc_url( $url ) {
		return (string) $url;
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		unset( $hook );
		return $value;
	}
}

if ( ! function_exists( 'wp_style_is' ) ) {
	/**
	 * @return bool
	 */
	function wp_style_is() {
		return false;
	}
}

if ( ! function_exists( 'wp_script_is' ) ) {
	/**
	 * @return bool
	 */
	function wp_script_is() {
		return false;
	}
}

$GLOBALS['modula_test_enqueued_scripts'] = array();
$GLOBALS['modula_test_enqueued_styles']  = array();
$GLOBALS['modula_test_localized']        = array();

if ( ! function_exists( 'wp_enqueue_style' ) ) {
	/**
	 * @param string $handle Handle.
	 * @param string $src    Src.
	 * @return void
	 */
	function wp_enqueue_style( $handle, $src = '', $deps = array(), $ver = false ) {
		unset( $deps, $ver );
		$GLOBALS['modula_test_enqueued_styles'][ $handle ] = $src;
	}
}

if ( ! function_exists( 'wp_enqueue_script' ) ) {
	/**
	 * @param string $handle Handle.
	 * @param string $src    Src.
	 * @return void
	 */
	function wp_enqueue_script( $handle, $src = '', $deps = array(), $ver = false, $in_footer = false ) {
		unset( $deps, $in_footer );
		$GLOBALS['modula_test_enqueued_scripts'][ $handle ] = array(
			'src' => $src,
			'ver' => $ver,
		);
	}
}

if ( ! function_exists( 'wp_localize_script' ) ) {
	/**
	 * @param string               $handle Handle.
	 * @param string               $name   Object name.
	 * @param array<string, mixed> $data   Data.
	 * @return void
	 */
	function wp_localize_script( $handle, $name, $data ) {
		$GLOBALS['modula_test_localized'][ $handle ] = array(
			'name' => $name,
			'data' => $data,
		);
	}
}

if ( ! function_exists( 'wp_add_inline_style' ) ) {
	/**
	 * @return void
	 */
	function wp_add_inline_style() {}
}

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @return true
	 */
	function add_action() {
		return true;
	}
}

if ( ! function_exists( 'do_action' ) ) {
	/**
	 * @return void
	 */
	function do_action() {}
}

if ( ! function_exists( 'wp_is_mobile' ) ) {
	/**
	 * @return bool
	 */
	function wp_is_mobile() {
		return false;
	}
}

require_once dirname( __DIR__ ) . '/includes/v2/class-modern-gallery.php';

modula_visitor_assets_assert(
	\Modula\V2\Modern_Gallery::visitor_renderer_assets_available(),
	'built visitor renderer JS+CSS are available in this tree'
);

\Modula\V2\Modern_Gallery::enqueue_visitor_renderer_assets();

modula_visitor_assets_assert(
	isset( $GLOBALS['modula_test_enqueued_scripts']['modula-gallery'] ),
	'enqueue_visitor_renderer_assets registers modula-gallery script'
);

modula_visitor_assets_assert(
	isset( $GLOBALS['modula_test_enqueued_styles']['modula-gallery'] ),
	'enqueue_visitor_renderer_assets registers modula-gallery style'
);

$localized = $GLOBALS['modula_test_localized']['modula-gallery']['data'] ?? null;
modula_visitor_assets_assert(
	is_array( $localized )
		&& isset( $localized['publicPath'] )
		&& isset( $localized['strings']['loadingGallery'] )
		&& isset( $localized['strings']['loadingFailed'] )
		&& isset( $localized['strings']['tryAgain'] ),
	'localize exposes publicPath and loading/failure strings'
);

$error_html = \Modula\V2\Modern_Gallery::missing_visitor_renderer_html();
modula_visitor_assets_assert(
	is_string( $error_html )
		&& false !== strpos( $error_html, 'role="alert"' )
		&& false === strpos( $error_html, 'Loading gallery' ),
	'missing renderer HTML is a visible alert, not infinite Loading'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll modern visitor renderer asset seam tests passed.\n";
