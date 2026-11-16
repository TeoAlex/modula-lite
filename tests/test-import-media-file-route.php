<?php
/**
 * CLI tests: the media-only server-file import route (explicit-save review
 * E2, spec decision 30). POST modula/v2/gallery/{id}/upload/import-media-file
 * imports one file into the Media Library through the same import as
 * `import-file` (rights, path under uploads, ADR 0031 authorization) and
 * never touches the gallery: an auto-draft stays an auto-draft, no gallery
 * meta is written, a failure is returned instead of stored.
 *
 * Seams: the route's registration (args, permission) and its callback, with
 * the gallery editor's permission check; the import itself is stubbed (its
 * path rules are covered by the folder import tests).
 *
 * php tests/test-import-media-file-route.php
 *
 * @package Modula
 */

namespace Modula\V2 {

	/**
	 * Stub: promoting an auto-draft is a gallery write.
	 */
	class Gallery_Post {
		public static function ensure_persistable( $id, $title = '' ) {
			++$GLOBALS['modula_imf_gallery_writes'];
			$GLOBALS['modula_imf_posts'][ (int) $id ]['post_status'] = 'publish';
			return (int) $id;
		}

		public static function rest_response_meta( $id ) {
			return array();
		}
	}

	/**
	 * Stub: every gallery in the test is a Beta gallery.
	 */
	class Beta_Settings {
		public static function is_beta_gallery( $post_id ) {
			return true;
		}
	}
}

namespace {
	$GLOBALS['modula_imf_failures']       = 0;
	$GLOBALS['modula_imf_gallery_writes'] = 0;
	$GLOBALS['modula_imf_routes']         = array();
	$GLOBALS['modula_imf_imports']        = array();
	$GLOBALS['modula_imf_import_result']  = 501;
	$GLOBALS['modula_imf_denied']         = array();
	$GLOBALS['modula_imf_posts']          = array(
		7 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'auto-draft',
		),
	);

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	/**
	 * @param mixed  $expected Expected.
	 * @param mixed  $actual   Actual.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_imf_assert_same( $expected, $actual, $msg ) {
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_imf_failures'];
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n"; // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_var_export -- CLI test output.
	}

	/**
	 * Stub of the upload helper: the shared import, recorded; a gallery
	 * write anywhere in it would count.
	 */
	class Modula_Gallery_Upload {
		/** @var Modula_Gallery_Upload|null */
		private static $instance = null;

		public static function get_instance() {
			if ( null === self::$instance ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		public function import_file_to_media_library( $file, $delete_file ) {
			$GLOBALS['modula_imf_imports'][] = array( $file, $delete_file );
			return $GLOBALS['modula_imf_import_result'];
		}
	}

	/** Stub WP_Error. */
	class WP_Error {
		/** @var string */
		public $code;

		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code = $code;
		}

		public function get_error_code() {
			return $this->code;
		}
	}

	/** Stub WP_REST_Response. */
	class WP_REST_Response {
		/** @var mixed */
		public $data;

		public function __construct( $data = null, $status = 200 ) {
			$this->data = $data;
		}

		public function get_data() {
			return $this->data;
		}
	}

	/** Stub WP_REST_Server constants. */
	class WP_REST_Server {
		const READABLE  = 'GET';
		const CREATABLE = 'POST';
	}

	/** Stub WP_REST_Request: params already validated by the route schema. */
	class Modula_Imf_Request implements ArrayAccess {
		/** @var array */
		private $params;

		public function __construct( array $params ) {
			$this->params = $params;
		}

		public function get_param( $key ) {
			return $this->params[ $key ] ?? null;
		}

		public function get_json_params() {
			return $this->params;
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

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function register_rest_route( $namespace, $route, $args ) {
		$GLOBALS['modula_imf_routes'][ $namespace . $route ] = $args;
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
		return ! in_array( $capability . ':' . $object_id, $GLOBALS['modula_imf_denied'], true );
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_imf_posts'][ $id ] ) ? (object) $GLOBALS['modula_imf_posts'][ $id ] : null;
	}

	function get_post_type( $id ) {
		$post = get_post( $id );
		return $post ? $post->post_type : false;
	}

	function update_post_meta( $id, $key, $value ) {
		++$GLOBALS['modula_imf_gallery_writes'];
		return true;
	}

	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-gallery-upload-controller.php';

	use Modula\V2\Rest\Gallery_Upload_Controller;

	Gallery_Upload_Controller::register_routes();
	$modula_imf_route = $GLOBALS['modula_imf_routes']['modula/v2/gallery/(?P<id>\d+)/upload/import-media-file'] ?? null;

	/**
	 * Run the route as WordPress would: permission first, then the callback.
	 *
	 * @param array $params Params.
	 * @return mixed Response data or WP_Error.
	 */
	function modula_imf_call( array $params ) {
		$route   = $GLOBALS['modula_imf_routes']['modula/v2/gallery/(?P<id>\d+)/upload/import-media-file'];
		$request = new Modula_Imf_Request( $params );
		$allowed = call_user_func( $route['permission_callback'], $request );
		if ( true !== $allowed ) {
			return $allowed;
		}
		$response = call_user_func( $route['callback'], $request );
		return is_wp_error( $response ) ? $response : $response->get_data();
	}

	// Registration: a POST under the gallery's upload routes, the file validated at the boundary.
	modula_imf_assert_same( 'POST', $modula_imf_route['methods'] ?? null, 'the route is a POST' );
	modula_imf_assert_same( array( 'Modula\V2\Rest\Settings_Controller', 'check_gallery_edit' ), $modula_imf_route['permission_callback'] ?? null, 'the same permission as import-file: edit the Beta gallery' );
	modula_imf_assert_same( true, $modula_imf_route['args']['file']['required'] ?? null, 'a file is required' );
	modula_imf_assert_same( 'string', $modula_imf_route['args']['file']['type'] ?? null, 'the file is a path string' );
	modula_imf_assert_same( 1, $modula_imf_route['args']['file']['minLength'] ?? null, 'the file is not empty' );
	modula_imf_assert_same( 'boolean', $modula_imf_route['args']['delete_files']['type'] ?? null, 'delete after import is a boolean' );

	// An import into a never-saved gallery: the Media Library only.
	$modula_imf_result = modula_imf_call(
		array(
			'id'           => 7,
			'file'         => '/uploads/staging/a.jpg',
			'delete_files' => true,
		)
	);
	modula_imf_assert_same( array( 'attachment_id' => 501 ), $modula_imf_result, 'answers with the new attachment' );
	modula_imf_assert_same( array( array( '/uploads/staging/a.jpg', true ) ), $GLOBALS['modula_imf_imports'], 'runs the shared import with the file and the delete choice' );
	modula_imf_assert_same( 'auto-draft', $GLOBALS['modula_imf_posts'][7]['post_status'], 'the never-saved gallery stays an auto-draft' );
	modula_imf_assert_same( 0, $GLOBALS['modula_imf_gallery_writes'], 'nothing is written to the gallery' );

	// A failed import is the answer, not gallery meta.
	$GLOBALS['modula_imf_import_result'] = new WP_Error( 'modula_import_failed' );
	$modula_imf_failed                   = modula_imf_call(
		array(
			'id'   => 7,
			'file' => '/uploads/staging/broken.jpg',
		)
	);
	modula_imf_assert_same( 'modula_import_failed', is_wp_error( $modula_imf_failed ) ? $modula_imf_failed->get_error_code() : null, 'a failed import returns its error' );
	modula_imf_assert_same( 0, $GLOBALS['modula_imf_gallery_writes'], 'a failed import writes no upload-error meta on the gallery' );

	// Without edit rights on the gallery nothing is imported.
	$GLOBALS['modula_imf_denied']  = array( 'edit_post:7' );
	$GLOBALS['modula_imf_imports'] = array();
	$modula_imf_denied             = modula_imf_call(
		array(
			'id'   => 7,
			'file' => '/uploads/staging/a.jpg',
		)
	);
	modula_imf_assert_same( 'rest_cannot_edit', is_wp_error( $modula_imf_denied ) ? $modula_imf_denied->get_error_code() : null, 'a user who cannot edit the gallery is refused' );
	modula_imf_assert_same( array(), $GLOBALS['modula_imf_imports'], 'and nothing is imported' );

	if ( $GLOBALS['modula_imf_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_imf_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll import-media-file route tests passed.\n";
}
