<?php
/**
 * CLI tests: the read-only Builder preview route.
 *
 * GET modula/v2/builder-preview?gallery={id}&post={id} returns the chosen gallery as the
 * [modula] shortcode renders it, without the visitor edit gallery link, plus the classic
 * per-gallery CSS. The user must be able to edit the page being edited, and the gallery must
 * be visitor-readable for them. It writes nothing.
 *
 * php tests/test-builder-preview-route.php
 *
 * @package Modula
 */

namespace {

	$modula_preview_failures = 0;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_preview_assert_same( $expected, $actual, $msg ) {
		global $modula_preview_failures;
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_preview_failures;
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	$GLOBALS['modula_preview_writes']    = 0;
	$GLOBALS['modula_preview_filters']   = array();
	$GLOBALS['modula_preview_routes']    = array();
	$GLOBALS['modula_preview_denied']    = array();
	$GLOBALS['modula_preview_logged_in'] = true;
	$GLOBALS['modula_preview_css']       = array();
	$GLOBALS['modula_preview_posts']     = array(
		10 => array(
			'post_type'   => 'page',
			'post_status' => 'publish',
		),
		20 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'classic'     => true,
		),
		21 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'draft',
			'classic'     => false,
		),
		30 => array(
			'post_type'   => 'post',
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

		/** @var mixed */
		public $data;

		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code    = $code;
			$this->message = $message;
			$this->data    = $data;
		}

		public function get_error_code() {
			return $this->code;
		}

		public function get_error_message() {
			return $this->message;
		}

		public function get_error_data() {
			return $this->data;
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
	 * Stub WP_REST_Response.
	 */
	class WP_REST_Response {
		/** @var mixed */
		public $data;

		/** @var int */
		public $status;

		public function __construct( $data = null, $status = 200 ) {
			$this->data   = $data;
			$this->status = $status;
		}

		public function get_data() {
			return $this->data;
		}

		public function get_status() {
			return $this->status;
		}
	}

	/**
	 * Stub WP_REST_Server constants.
	 */
	class WP_REST_Server {
		const READABLE = 'GET';
	}

	/**
	 * Stub WP_REST_Request: query params, already validated by the route schema.
	 */
	class Modula_Preview_Request implements ArrayAccess {
		/** @var array */
		private $params;

		public function __construct( array $params ) {
			$this->params = $params;
		}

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
		}

		#[\ReturnTypeWillChange]
		public function offsetUnset( $offset ) {
		}
	}

	/**
	 * Stub: the visitor-readable rule (ADR 0028): published, or the user can read_post.
	 */
	class Modula_Helper {
		public static function is_visitor_readable_gallery( $gallery ) {
			return 'publish' === $gallery->post_status || current_user_can( 'read_post', $gallery->ID );
		}
	}

	/**
	 * Stub: the classic shortcode queues each rendered gallery's CSS for the footer.
	 */
	class Modula_Shortcode {
		public static function queued_gallery_css( $gallery_id ) {
			return $GLOBALS['modula_preview_css'][ (int) $gallery_id ] ?? '';
		}
	}

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
		$GLOBALS['modula_preview_filters'][ $hook ][] = $callback;
		return true;
	}

	function remove_filter( $hook, $callback, $priority = 10 ) {
		$callbacks = $GLOBALS['modula_preview_filters'][ $hook ] ?? array();
		$index     = array_search( $callback, $callbacks, true );
		if ( false === $index ) {
			return false;
		}
		unset( $GLOBALS['modula_preview_filters'][ $hook ][ $index ] );
		return true;
	}

	function apply_filters( $hook, $value, ...$args ) {
		foreach ( $GLOBALS['modula_preview_filters'][ $hook ] ?? array() as $callback ) {
			$value = $callback( $value, ...$args );
		}
		return $value;
	}

	function __return_true() {
		return true;
	}

	function register_rest_route( $namespace, $route, $args ) {
		$GLOBALS['modula_preview_routes'][ $namespace . $route ] = $args;
	}

	function rest_authorization_required_code() {
		return $GLOBALS['modula_preview_logged_in'] ? 403 : 401;
	}

	function absint( $value ) {
		return abs( (int) $value );
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}

	function current_user_can( $capability, ...$args ) {
		$object_id = isset( $args[0] ) ? (int) $args[0] : 0;
		return ! in_array( $capability . ':' . $object_id, $GLOBALS['modula_preview_denied'], true );
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_preview_posts'][ $id ] ) ? new WP_Post( $id, $GLOBALS['modula_preview_posts'][ $id ] ) : null;
	}

	/**
	 * Stub [modula]: a classic gallery queues its CSS; the edit link shows unless it is turned off.
	 */
	function do_shortcode( $content ) {
		if ( ! preg_match( '/^\[modula id="(\d+)"\]$/', $content, $match ) ) {
			return $content;
		}
		$id   = (int) $match[1];
		$post = $GLOBALS['modula_preview_posts'][ $id ];
		$root = $post['classic'] ? "jtg-{$id}" : "modula-{$id}";
		if ( $post['classic'] ) {
			$GLOBALS['modula_preview_css'][ $id ] = "#jtg-{$id} .modula-item{border-radius:4px;}";
		}
		$edit_link = apply_filters( 'modula_troubleshooting_disable_edit', false ) ? '' : '<a class="post-edit-link">Edit gallery</a>';
		return "<div id=\"{$root}\" class=\"modula modula-gallery\"></div>{$edit_link}";
	}

	// Every WordPress write counts; the route must make none.
	function update_post_meta( ...$args ) {
		++$GLOBALS['modula_preview_writes'];
		return true;
	}

	function add_post_meta( ...$args ) {
		++$GLOBALS['modula_preview_writes'];
		return true;
	}

	function delete_post_meta( ...$args ) {
		++$GLOBALS['modula_preview_writes'];
		return true;
	}

	function wp_update_post( ...$args ) {
		++$GLOBALS['modula_preview_writes'];
		return 1;
	}

	function update_option( ...$args ) {
		++$GLOBALS['modula_preview_writes'];
		return true;
	}

	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-builder-preview-controller.php';

	use Modula\V2\Rest\Builder_Preview_Controller;

	const MODULA_PREVIEW_ROUTE = 'modula/v2/builder-preview';

	/**
	 * Run the route as WordPress would: permission first, then the callback.
	 *
	 * @param array $params Query params.
	 * @return mixed Response or WP_Error.
	 */
	function modula_preview_call( array $params ) {
		$request = new Modula_Preview_Request( $params );
		$route   = $GLOBALS['modula_preview_routes'][ MODULA_PREVIEW_ROUTE ];
		$allowed = call_user_func( $route['permission_callback'], $request );
		if ( true !== $allowed ) {
			return $allowed;
		}
		return call_user_func( $route['callback'], $request );
	}

	/**
	 * @param mixed $result Route result.
	 * @return string Error code, or '' when the route answered.
	 */
	function modula_preview_error_code( $result ) {
		return is_wp_error( $result ) ? $result->get_error_code() : '';
	}

	/**
	 * @param mixed $result Route result.
	 * @return int|null HTTP status of an error.
	 */
	function modula_preview_error_status( $result ) {
		return is_wp_error( $result ) ? ( $result->get_error_data()['status'] ?? null ) : null;
	}

	Builder_Preview_Controller::register_routes();
	$modula_preview_route = $GLOBALS['modula_preview_routes'][ MODULA_PREVIEW_ROUTE ] ?? null;

	// Registration: a read, with the page ID required and both IDs bounded at the boundary.
	modula_preview_assert_same( 'GET', $modula_preview_route['methods'] ?? null, 'the route is a read' );
	modula_preview_assert_same( 'integer', $modula_preview_route['args']['post']['type'] ?? null, 'the page ID is an integer' );
	modula_preview_assert_same( true, $modula_preview_route['args']['post']['required'] ?? null, 'the page ID is required' );
	modula_preview_assert_same( 1, $modula_preview_route['args']['post']['minimum'] ?? null, 'the page ID is positive' );
	modula_preview_assert_same( 'integer', $modula_preview_route['args']['gallery']['type'] ?? null, 'the gallery ID is an integer' );
	modula_preview_assert_same( 0, $modula_preview_route['args']['gallery']['minimum'] ?? null, 'the gallery ID may be 0 (none chosen)' );
	modula_preview_assert_same( 0, $modula_preview_route['args']['gallery']['default'] ?? null, 'no gallery ID means none chosen' );

	// Permission: the user must be able to edit the page being edited.
	$GLOBALS['modula_preview_denied'] = array( 'edit_post:10' );
	$modula_preview_result            = modula_preview_call(
		array(
			'gallery' => 20,
			'post'    => 10,
		)
	);
	modula_preview_assert_same( 'rest_forbidden', modula_preview_error_code( $modula_preview_result ), 'a user who cannot edit the page is refused' );
	modula_preview_assert_same( 403, modula_preview_error_status( $modula_preview_result ), 'with status 403 when logged in' );
	$GLOBALS['modula_preview_logged_in'] = false;
	modula_preview_assert_same(
		401,
		modula_preview_error_status(
			modula_preview_call(
				array(
					'gallery' => 20,
					'post'    => 10,
				)
			)
		),
		'with status 401 when logged out'
	);
	$GLOBALS['modula_preview_logged_in'] = true;
	$GLOBALS['modula_preview_denied']    = array();

	// No gallery chosen, a missing gallery and a non-gallery ID: each its own message, never a render.
	$modula_preview_messages = array();
	foreach ( array(
		'no gallery chosen' => array( 0, 'modula_gallery_not_selected', 400 ),
		'a missing gallery' => array( 4242, 'modula_gallery_not_found', 404 ),
		'a non-gallery ID'  => array( 30, 'modula_not_a_gallery', 400 ),
	) as $modula_preview_label => list( $modula_preview_gallery, $modula_preview_code, $modula_preview_status ) ) {
		$modula_preview_result = modula_preview_call(
			array(
				'gallery' => $modula_preview_gallery,
				'post'    => 10,
			)
		);
		modula_preview_assert_same( $modula_preview_code, modula_preview_error_code( $modula_preview_result ), "{$modula_preview_label} is refused" );
		modula_preview_assert_same( $modula_preview_status, modula_preview_error_status( $modula_preview_result ), "{$modula_preview_label} has status {$modula_preview_status}" );
		$modula_preview_messages[] = is_wp_error( $modula_preview_result ) ? $modula_preview_result->get_error_message() : '';
	}
	modula_preview_assert_same(
		array( 'Please select a Modula gallery.', 'Gallery not found.', 'Selected ID is not a Modula gallery' ),
		$modula_preview_messages,
		'each case has its own message'
	);

	// A gallery the user may not read stays unrendered; a draft its editor can read renders.
	$GLOBALS['modula_preview_denied'] = array( 'read_post:21' );
	$modula_preview_result            = modula_preview_call(
		array(
			'gallery' => 21,
			'post'    => 10,
		)
	);
	modula_preview_assert_same( 'modula_gallery_unreadable', modula_preview_error_code( $modula_preview_result ), 'a draft gallery the user cannot read is refused' );
	modula_preview_assert_same( 403, modula_preview_error_status( $modula_preview_result ), 'with status 403' );
	modula_preview_assert_same( 'This gallery is not published.', is_wp_error( $modula_preview_result ) ? $modula_preview_result->get_error_message() : '', 'with the visitor gallery\'s unpublished message' );

	$GLOBALS['modula_preview_denied'] = array();
	$modula_preview_result            = modula_preview_call(
		array(
			'gallery' => 21,
			'post'    => 10,
		)
	);
	modula_preview_assert_same( '', modula_preview_error_code( $modula_preview_result ), 'a draft gallery readable by its editor is rendered' );
	modula_preview_assert_same( '<div id="modula-21" class="modula modula-gallery"></div>', $modula_preview_result instanceof WP_REST_Response ? ( $modula_preview_result->get_data()['html'] ?? null ) : null, 'its HTML is the shortcode render, without the edit gallery link' );
	modula_preview_assert_same( '', $modula_preview_result instanceof WP_REST_Response ? ( $modula_preview_result->get_data()['css'] ?? null ) : null, 'a Beta gallery has no per-gallery CSS' );

	// A classic gallery comes with its per-gallery CSS; the route writes nothing.
	$modula_preview_result = modula_preview_call(
		array(
			'gallery' => 20,
			'post'    => 10,
		)
	);
	$modula_preview_body   = $modula_preview_result instanceof WP_REST_Response ? $modula_preview_result->get_data() : array();
	modula_preview_assert_same( 200, $modula_preview_result instanceof WP_REST_Response ? $modula_preview_result->get_status() : null, 'a published classic gallery is rendered' );
	modula_preview_assert_same( '<div id="jtg-20" class="modula modula-gallery"></div>', $modula_preview_body['html'] ?? null, 'its HTML has no edit gallery link' );
	modula_preview_assert_same( '#jtg-20 .modula-item{border-radius:4px;}', $modula_preview_body['css'] ?? null, 'its per-gallery CSS comes with it' );
	modula_preview_assert_same( false, apply_filters( 'modula_troubleshooting_disable_edit', false ), 'the visitor edit gallery link is back for later renders' );
	modula_preview_assert_same( 0, $GLOBALS['modula_preview_writes'], 'the route itself writes nothing (the shortcode render is stubbed)' );

	if ( $modula_preview_failures ) {
		echo "\n{$modula_preview_failures} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
