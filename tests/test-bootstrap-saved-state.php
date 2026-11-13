<?php
/**
 * CLI tests: the saved-state marker the gallery editor opens with matches the
 * stored state after the repairs its first reads run (explicit-save review
 * A4). Opening the editor runs the settings GET and the bootstrap GET, which
 * may rebuild v2 settings from the flat ones; a marker taken before that
 * would read as "saved elsewhere" on the next open.
 *
 * Seams: Gallery_Post::editor_open_saved_state() (the editor config's
 * marker) and Settings_Controller::get_bootstrap() (`savedState` for the
 * settings editor only).
 *
 * php tests/test-bootstrap-saved-state.php
 *
 * @package Modula
 */

namespace Modula\V2 {

	/**
	 * Stub: settings repairs as writes to the stored meta.
	 */
	class Meta_Sync {
		const SETTINGS_V2_META_KEY        = 'modula_settings_v2';
		const IMAGES_V2_META_KEY          = 'modula_images_v2';
		const IMAGES_V2_EMBEDDED_META_KEY = 'modula_images_v2_embedded';
		const IMAGES_V2_MANIFEST_META_KEY = 'modula_images_v2_manifest';

		/**
		 * Rebuilds v2 settings from the flat ones when v2 is missing.
		 *
		 * @param int $post_id Gallery post ID.
		 * @return void
		 */
		public static function ensure_settings_v2_from_flat( $post_id ) {
			$meta = &$GLOBALS['modula_open_meta'][ $post_id ];
			if ( ! isset( $meta[ self::SETTINGS_V2_META_KEY ] ) && isset( $meta['modula-settings'] ) ) {
				$meta[ self::SETTINGS_V2_META_KEY ] = array( 'v2:' . $meta['modula-settings'][0] );
			}
		}

		/**
		 * The settings GET's repair: from flat, else defaults.
		 *
		 * @param int $post_id Gallery post ID.
		 * @return void
		 */
		public static function ensure_default_settings( $post_id ) {
			self::ensure_settings_v2_from_flat( $post_id );
			$meta = &$GLOBALS['modula_open_meta'][ $post_id ];
			if ( ! isset( $meta[ self::SETTINGS_V2_META_KEY ] ) ) {
				$meta['modula-settings']              = array( 'defaults' );
				$meta[ self::SETTINGS_V2_META_KEY ] = array( 'v2:defaults' );
			}
		}
	}
}

namespace Modula\V2\Shortcode {

	/**
	 * Stub: the bootstrap payload of any gallery.
	 */
	class Shortcode {
		/**
		 * @param bool $register_shortcode Unused.
		 */
		public function __construct( $register_shortcode = true ) {
		}

		/**
		 * @param int    $id      Gallery post ID.
		 * @param string $align   Unused.
		 * @param string $context Request context.
		 * @return array
		 */
		public function get_bootstrap_payload( $id, $align, $context ) {
			return array(
				'id'    => $id,
				'items' => array(),
			);
		}
	}
}

namespace {
	$GLOBALS['modula_open_failures'] = 0;
	$GLOBALS['modula_open_posts']    = array();
	$GLOBALS['modula_open_meta']     = array();
	$GLOBALS['modula_open_can_edit'] = true;

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	/**
	 * @param bool   $condition Passes when true.
	 * @param string $msg       Label.
	 * @return void
	 */
	function modula_open_assert( $condition, $msg ) {
		if ( $condition ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_open_failures'];
		echo "FAIL - {$msg}\n";
	}

	// Minimal WordPress stubs.
	function absint( $value ) {
		return abs( (int) $value );
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function apply_filters( $hook, $value, ...$args ) {
		return $value;
	}

	function sanitize_key( $key ) {
		return strtolower( preg_replace( '/[^a-z0-9_\-]/i', '', (string) $key ) );
	}

	function current_user_can( $capability, ...$args ) {
		return $GLOBALS['modula_open_can_edit'];
	}

	function get_post( $post_id ) {
		return isset( $GLOBALS['modula_open_posts'][ $post_id ] ) ? $GLOBALS['modula_open_posts'][ $post_id ] : null;
	}

	function get_post_meta( $post_id, $key = '', $single = false ) {
		$meta = isset( $GLOBALS['modula_open_meta'][ $post_id ] ) ? $GLOBALS['modula_open_meta'][ $post_id ] : array();
		if ( '' === $key ) {
			return $meta;
		}
		return isset( $meta[ $key ] ) ? $meta[ $key ] : array();
	}

	function maybe_serialize( $data ) {
		return serialize( $data ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.serialize_serialize -- stub of the WordPress function.
	}

	/** Stand-in for WP_REST_Request: route params and query params. */
	class Modula_Open_Request implements ArrayAccess {
		/** @var array */
		private $params;

		/**
		 * @param array $params Params.
		 */
		public function __construct( array $params ) {
			$this->params = $params;
		}

		/**
		 * @param string $key Param.
		 * @return mixed
		 */
		public function get_param( $key ) {
			return $this->params[ $key ] ?? null;
		}

		#[\ReturnTypeWillChange]
		public function offsetExists( $offset ) {
			return isset( $this->params[ $offset ] );
		}

		#[\ReturnTypeWillChange]
		public function offsetGet( $offset ) {
			return $this->params[ $offset ] ?? null;
		}

		#[\ReturnTypeWillChange]
		public function offsetSet( $offset, $value ) {
			$this->params[ $offset ] = $value;
		}

		#[\ReturnTypeWillChange]
		public function offsetUnset( $offset ) {
			unset( $this->params[ $offset ] );
		}
	}

	/** Stand-in for WP_REST_Response. */
	class WP_REST_Response {
		/** @var array */
		private $data;

		/**
		 * @param array $data   Body.
		 * @param int   $status Unused.
		 */
		public function __construct( $data = null, $status = 200 ) {
			$this->data = $data;
		}

		/** @return array */
		public function get_data() {
			return $this->data;
		}
	}

	require_once dirname( __DIR__ ) . '/includes/v2/class-freeform-catalog.php';
	require_once dirname( __DIR__ ) . '/includes/v2/images/class-chunked-storage.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-saved-state-marker.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-gallery-post.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';

	use Modula\V2\Gallery_Post;
	use Modula\V2\Rest\Settings_Controller;

	/**
	 * @param int    $id      Gallery post ID.
	 * @param string $context Bootstrap context.
	 * @return array Bootstrap body.
	 */
	function modula_open_bootstrap( $id, $context ) {
		return Settings_Controller::get_bootstrap(
			new Modula_Open_Request(
				array(
					'id'      => $id,
					'context' => $context,
				)
			)
		)->get_data();
	}

	// A classic gallery: flat settings only, so the first editor read repairs v2.
	$GLOBALS['modula_open_posts'][40] = (object) array(
		'ID'          => 40,
		'post_type'   => 'modula-gallery',
		'post_status' => 'publish',
		'post_title'  => 'Harbour',
	);
	$GLOBALS['modula_open_meta'][40]  = array( 'modula-settings' => array( 'a:1:{s:6:"gutter";i:10;}' ) );

	$before_repair = Gallery_Post::saved_state_marker( 40 );
	$opened_with   = Gallery_Post::editor_open_saved_state( 40 );
	$bootstrap     = modula_open_bootstrap( 40, 'settings_editor' );

	modula_open_assert( $before_repair !== $opened_with, 'the repair on open changes the stored state' );
	modula_open_assert( $opened_with === $bootstrap['savedState'], 'the editor opens with the marker of the repaired state, the one the bootstrap reports' );
	modula_open_assert( $opened_with === Gallery_Post::editor_open_saved_state( 40 ), 'opening again (nothing saved since) gives the same marker' );

	$public = modula_open_bootstrap( 40, 'public' );
	modula_open_assert( ! array_key_exists( 'savedState', $public ), 'a visitor bootstrap carries no marker' );

	$GLOBALS['modula_open_can_edit'] = false;
	$no_cap                          = modula_open_bootstrap( 40, 'settings_editor' );
	modula_open_assert( ! array_key_exists( 'savedState', $no_cap ), 'without edit_post the editor context reads as public: no marker' );
	$GLOBALS['modula_open_can_edit'] = true;

	$GLOBALS['modula_open_posts'][41] = (object) array(
		'ID'          => 41,
		'post_type'   => 'modula-gallery',
		'post_status' => 'auto-draft',
		'post_title'  => 'Auto Draft',
	);
	modula_open_assert( null === Gallery_Post::editor_open_saved_state( 41 ), 'a never-saved gallery opens with no marker' );

	if ( $GLOBALS['modula_open_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_open_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll editor-open saved-state tests passed.\n";
}
