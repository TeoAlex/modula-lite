<?php
/**
 * CLI tests: the Divi 4 registration of the Divi module (ADR 0060) in the Divi 4 builder.
 *
 * Seams: the module's fields as Divi 4 reads them (the computed field the Visual Builder fetches
 * for its Builder preview) and the builder enqueue on `et_fb_enqueue_assets`. Divi 4 and WordPress
 * are stubbed; the Builder preview route's controller is the real one.
 *
 * php tests/test-divi4-module.php
 *
 * @package Modula
 */

namespace {

	$modula_divi4_failures = 0;

	/**
	 * @param bool   $ok  Assertion.
	 * @param string $msg Label.
	 * @return void
	 */
	function modula_divi4_test_assert( $ok, $msg ) {
		global $modula_divi4_failures;
		if ( $ok ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_divi4_failures;
		echo "FAIL - {$msg}\n";
	}

	// A PHP warning or notice in the code under test is a failure, not noise.
	set_error_handler(
		static function ( $errno, $errstr, $errfile, $errline ) {
			modula_divi4_test_assert( false, "no PHP error ({$errstr} in " . basename( $errfile ) . ":{$errline})" );
			return true;
		}
	);

	define( 'ABSPATH', true );
	define( 'MODULA_URL', 'https://example.test/wp-content/plugins/modula-best-grid-gallery/' );
	define( 'MODULA_LITE_VERSION', '0.0.0' );

	$GLOBALS['modula_divi4_test_actions']          = array();
	$GLOBALS['modula_divi4_test_filters']          = array();
	$GLOBALS['modula_divi4_test_enqueued_scripts'] = array();
	$GLOBALS['modula_divi4_test_enqueued_styles']  = array();
	$GLOBALS['modula_divi4_test_inline_scripts']   = array();
	$GLOBALS['modula_divi4_test_css']              = array();
	$GLOBALS['modula_divi4_test_posts']            = array(
		12 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'classic'     => true,
		),
		14 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'classic'     => false,
		),
		16 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'private',
			'classic'     => true,
		),
		30 => array(
			'post_type'   => 'page',
			'post_status' => 'publish',
		),
	);

	/**
	 * Stub WP_Error.
	 */
	class WP_Error {
		/** @var string */
		public $code;

		/** @var string */
		public $message;

		public function __construct( $code = '', $message = '' ) {
			$this->code    = $code;
			$this->message = $message;
		}

		public function get_error_message() {
			return $this->message;
		}
	}

	/**
	 * Stub WP_Post.
	 */
	class WP_Post {
		public $ID;
		public $post_type;
		public $post_status;

		public function __construct( $id, array $fields ) {
			$this->ID          = $id;
			$this->post_type   = $fields['post_type'];
			$this->post_status = $fields['post_status'];
		}
	}

	/**
	 * Stub Divi 4 module base: Divi constructs the module, which runs its init().
	 */
	class ET_Builder_Module {
		/** @var array */
		public $props = array();

		/** @var string */
		public $name;

		/** @var array */
		public $settings_modal_toggles;

		/** @var array */
		public $advanced_fields;

		public function __construct() {
			$this->init();
		}
	}

	/**
	 * Stub: the visitor-readable rule (ADR 0028), here published only.
	 */
	class Modula_Helper {
		public static function is_visitor_readable_gallery( $gallery ) {
			return 'publish' === $gallery->post_status;
		}

		public static function get_galleries() {
			return array( 'none' => 'None' );
		}

		public static function add_lightbox_share_buttons_inline_script() {
		}
	}

	/**
	 * Stub: the classic shortcode queues each rendered gallery's CSS for the footer.
	 */
	class Modula_Shortcode {
		public static function queued_gallery_css( $gallery_id ) {
			return $GLOBALS['modula_divi4_test_css'][ (int) $gallery_id ] ?? '';
		}
	}

	function add_action( $hook, $callback ) {
		$GLOBALS['modula_divi4_test_actions'][ $hook ][] = $callback;
		return true;
	}

	function do_action( $hook, ...$args ) {
		foreach ( $GLOBALS['modula_divi4_test_actions'][ $hook ] ?? array() as $callback ) {
			$callback( ...$args );
		}
	}

	function add_filter( $hook, $callback ) {
		$GLOBALS['modula_divi4_test_filters'][ $hook ][] = $callback;
		return true;
	}

	function remove_filter( $hook, $callback ) {
		$index = array_search( $callback, $GLOBALS['modula_divi4_test_filters'][ $hook ] ?? array(), true );
		if ( false === $index ) {
			return false;
		}
		unset( $GLOBALS['modula_divi4_test_filters'][ $hook ][ $index ] );
		return true;
	}

	function apply_filters( $hook, $value ) {
		foreach ( $GLOBALS['modula_divi4_test_filters'][ $hook ] ?? array() as $callback ) {
			$value = $callback( $value );
		}
		return $value;
	}

	function __return_true() {
		return true;
	}

	function wp_register_style() {
	}

	function wp_register_script() {
	}

	function wp_enqueue_style( $handle ) {
		$GLOBALS['modula_divi4_test_enqueued_styles'][ $handle ] = true;
	}

	function wp_dequeue_style( $handle ) {
		unset( $GLOBALS['modula_divi4_test_enqueued_styles'][ $handle ] );
	}

	function wp_enqueue_script( $handle ) {
		$GLOBALS['modula_divi4_test_enqueued_scripts'][] = $handle;
	}

	function wp_add_inline_script( $handle, $data, $position = 'after' ) {
		$GLOBALS['modula_divi4_test_inline_scripts'][ $handle ][ $position ][] = $data;
		return true;
	}

	function wp_json_encode( $value ) {
		return json_encode( $value );
	}

	function add_query_arg( $key, $value, $url ) {
		return $url . '?' . $key . '=' . $value;
	}

	function absint( $value ) {
		return abs( (int) $value );
	}

	function __( $text ) {
		return $text;
	}

	function esc_html__( $text ) {
		return $text;
	}

	function esc_html( $text ) {
		return htmlspecialchars( (string) $text, ENT_QUOTES );
	}

	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_divi4_test_posts'][ $id ] ) ? new WP_Post( $id, $GLOBALS['modula_divi4_test_posts'][ $id ] ) : null;
	}

	/**
	 * Stub [modula]: a classic gallery queues its CSS; the edit link shows unless it is turned off.
	 */
	function do_shortcode( $content ) {
		if ( ! preg_match( '/^\[modula id="(\d+)"\]$/', $content, $match ) ) {
			return $content;
		}
		$id      = (int) $match[1];
		$classic = $GLOBALS['modula_divi4_test_posts'][ $id ]['classic'];
		$root    = $classic ? "jtg-{$id}" : "modula-{$id}";
		if ( $classic ) {
			$GLOBALS['modula_divi4_test_css'][ $id ] = "#jtg-{$id} .modula-item{border-radius:4px;}";
		}
		$edit_link = apply_filters( 'modula_troubleshooting_disable_edit', false ) ? '' : '<a class="post-edit-link">Edit gallery</a>';
		return "<div id=\"{$root}\" class=\"modula modula-gallery\"></div>{$edit_link}";
	}
}

namespace Modula\V2 {

	/**
	 * Stub Beta renderer assets.
	 */
	class Modern_Gallery {
		public static function enqueue_visitor_renderer_assets() {
			wp_enqueue_style( 'modula-gallery' );
			wp_enqueue_script( 'modula-gallery-renderer' );
		}

		public static function visitor_renderer_assets_available() {
			return true;
		}

		public static function visitor_renderer_asset_version() {
			return '3.0.0.42';
		}

		public static function gallery_chrome_inline_css() {
			return '';
		}
	}
}

namespace {

	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-builder-preview-controller.php';
	require_once dirname( __DIR__ ) . '/includes/features/third-party-builders/class-modula-divi-gallery.php';
	require_once dirname( __DIR__ ) . '/includes/features/third-party-builders/divi-extension/includes/modules/ModulaDivi/ModulaDivi.php';

	// Compatible Pro loads its slider in the Divi builder on this action.
	$modula_divi4_pro_action_scripts = array();
	add_action(
		'modula_divi_builder_sripts_after_modula',
		static function () use ( &$modula_divi4_pro_action_scripts ) {
			$modula_divi4_pro_action_scripts[] = $GLOBALS['modula_divi4_test_enqueued_scripts'];
		}
	);

	// Builder enqueue: the Divi 4 builder gets the same Builder preview assets as Divi 5.
	do_action( 'et_fb_enqueue_assets' );
	modula_divi4_test_assert( 1 === count( $modula_divi4_pro_action_scripts ), "Pro's Divi builder action fires once in the Divi 4 builder" );
	modula_divi4_test_assert(
		in_array( 'modula', $modula_divi4_pro_action_scripts[0] ?? array(), true ),
		"Pro's Divi builder action fires after the classic gallery script is enqueued"
	);
	$modula_divi4_scripts = $GLOBALS['modula_divi4_test_enqueued_scripts'];
	modula_divi4_test_assert( in_array( 'modula', $modula_divi4_scripts, true ), 'the Divi 4 builder loads the classic gallery script' );
	modula_divi4_test_assert( in_array( 'modula-gallery-renderer', $modula_divi4_scripts, true ), 'the Divi 4 builder loads the Beta renderer' );
	modula_divi4_test_assert( in_array( 'modula-builder-preview', $modula_divi4_scripts, true ), 'the Divi 4 builder loads the shared Builder preview script' );
	// The Divi 4 builder bundle injects the gallery HTML and never calls init(), so the shared script watches for it.
	// Divi 4 copies the scripts into its app frame, where an inline script runs before the script it follows has loaded.
	modula_divi4_test_assert(
		in_array( 'window.modulaBuilderPreviewContainers = ".et_pb_module.modula_gallery";', $GLOBALS['modula_divi4_test_inline_scripts']['modula-builder-preview']['before'] ?? array(), true )
			&& ! isset( $GLOBALS['modula_divi4_test_inline_scripts']['modula-builder-preview']['after'] ),
		'the shared Builder preview script learns the Divi 4 module elements before it loads'
	);

	// The computed field the Visual Builder fetches for the Builder preview, and the field that refreshes it.
	$modula_divi4_module = new Modula_Divi_Module();
	$modula_divi4_fields = $modula_divi4_module->get_fields();
	modula_divi4_test_assert( isset( $modula_divi4_fields['gallery_select'] ), 'the gallery choice keeps its field name' );
	$modula_divi4_affected = $modula_divi4_fields['gallery_select']['computed_affects'] ?? array();
	modula_divi4_test_assert(
		array() !== $modula_divi4_affected && array() === array_filter(
			$modula_divi4_affected,
			static function ( $name ) use ( $modula_divi4_fields ) {
				return 'computed' !== ( $modula_divi4_fields[ $name ]['type'] ?? '' );
			}
		),
		"choosing a gallery refreshes the module's computed Builder preview field"
	);

	/**
	 * The Builder preview the Divi 4 Visual Builder shows for a stored gallery choice.
	 *
	 * @param mixed $gallery_select Stored `gallery_select`.
	 * @return string
	 */
	function modula_divi4_test_preview( $gallery_select ) {
		global $modula_divi4_fields;
		return (string) call_user_func( $modula_divi4_fields['modula_images']['computed_callback'], array( 'gallery_select' => $gallery_select ), array(), array( 'id' => 30 ) );
	}

	$modula_divi4_classic = modula_divi4_test_preview( '12' );
	modula_divi4_test_assert( false !== strpos( $modula_divi4_classic, 'id="jtg-12"' ), 'a classic gallery renders in the Builder preview' );
	modula_divi4_test_assert(
		false !== strpos( $modula_divi4_classic, '<style>#jtg-12 .modula-item{border-radius:4px;}</style>' ),
		'the classic gallery brings its per-gallery CSS'
	);
	modula_divi4_test_assert( false === strpos( $modula_divi4_classic, 'post-edit-link' ), 'the Builder preview has no edit gallery link' );
	modula_divi4_test_assert( '<div id="modula-14" class="modula modula-gallery"></div>' === modula_divi4_test_preview( '14' ), 'a Beta gallery renders, with no per-gallery CSS' );

	// The Builder preview route's messages, for every Divi 4 value that names no gallery to show.
	modula_divi4_test_assert( 'Please select a Modula gallery.' === modula_divi4_test_preview( 'none' ), "the Divi 4 default 'none' asks the author to select a gallery" );
	modula_divi4_test_assert( 'Please select a Modula gallery.' === modula_divi4_test_preview( '' ), 'an empty choice asks the author to select a gallery' );
	modula_divi4_test_assert( 'Gallery not found.' === modula_divi4_test_preview( '999' ), 'a deleted gallery says so, without a PHP warning' );
	modula_divi4_test_assert( 'Selected ID is not a Modula gallery' === modula_divi4_test_preview( '30' ), 'a non-gallery post is reported as not a Modula gallery' );
	modula_divi4_test_assert( 'This gallery is not published.' === modula_divi4_test_preview( '16' ), 'a gallery the user may not read stays unrendered' );
	modula_divi4_test_assert( 'Please select a Modula gallery.' === modula_divi4_test_preview( array( '12' ) ), 'a malformed choice never reaches the shortcode' );
	modula_divi4_test_assert(
		'Please select a Modula gallery.' === (string) call_user_func( $modula_divi4_fields['modula_images']['computed_callback'], array(), array(), array() ),
		'a module without a stored choice asks the author to select a gallery'
	);

	echo 0 === $modula_divi4_failures ? "\nAll Divi 4 module tests passed.\n" : "\n{$modula_divi4_failures} Divi 4 module test(s) failed.\n";
	exit( 0 === $modula_divi4_failures ? 0 : 1 );
}
