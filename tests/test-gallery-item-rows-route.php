<?php
/**
 * CLI tests: the read-only item-rows route builds gallery rows without storing them.
 *
 * GET modula/v2/gallery/{id}/item-rows returns, for each attachment, the row
 * `add-images` would store (same builder: `modula_image_properties`, Custom grid
 * default spans) and the item the editor shows for it. It writes nothing to the
 * gallery: no post meta, no promotion, no notification, no settings repair.
 *
 * php tests/test-gallery-item-rows-route.php
 *
 * @package Modula
 */

namespace Modula\V2 {

	/**
	 * Stub: stored settings per gallery; a repairing read counts as a write.
	 */
	class Meta_Sync {
		public static function get_settings_v2( $gallery_id, $repair = true ) {
			if ( $repair ) {
				++$GLOBALS['modula_item_rows_writes'];
			}
			return $GLOBALS['modula_item_rows_settings'][ (int) $gallery_id ] ?? array();
		}

		public static function sync_modula_images_v2_from_list( $gallery_id, array $images ) {
			++$GLOBALS['modula_item_rows_writes'];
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

	/**
	 * Stub: promoting an auto-draft is a write.
	 */
	class Gallery_Post {
		public static function ensure_persistable( $id, $title = '' ) {
			++$GLOBALS['modula_item_rows_writes'];
			return (int) $id;
		}

		public static function rest_response_meta( $id ) {
			return array();
		}
	}
}

namespace Modula\V2\Settings {

	/**
	 * Stub: the settings schema, which owns the registered gallery types.
	 */
	class Registry {
		public static function get_schema() {
			return array(
				'general' => array(
					'type' => array(
						'type' => 'string',
						'enum' => array( 'grid', 'custom-grid', 'freeform' ),
					),
				),
			);
		}
	}
}

namespace Modula\V2\Shortcode {

	/**
	 * Stub: the editor item for a row is the row plus its file, under the given layout type.
	 */
	class Shortcode {
		public function __construct( $register_shortcode = true ) {
		}

		public function build_settings_editor_items( $gallery_id, array $rows, $type = '' ) {
			$items = array();
			foreach ( $rows as $row ) {
				$items[] = array_merge(
					$row,
					array(
						'src'        => 'https://example.test/' . $row['id'] . '.jpg',
						'layoutType' => $type,
					)
				);
			}
			return $items;
		}
	}
}

namespace {

	$modula_item_rows_failures = 0;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_item_rows_assert_same( $expected, $actual, $msg ) {
		global $modula_item_rows_failures;
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_item_rows_failures;
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	$GLOBALS['modula_item_rows_writes']        = 0;
	$GLOBALS['modula_item_rows_notifications'] = 0;
	$GLOBALS['modula_item_rows_filters']       = array();
	$GLOBALS['modula_item_rows_routes']        = array();
	$GLOBALS['modula_item_rows_meta']          = array();
	$GLOBALS['modula_item_rows_denied']        = array();
	$GLOBALS['modula_item_rows_settings']      = array();
	$GLOBALS['modula_item_rows_posts']         = array(
		5   => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'auto-draft',
		),
		6   => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
		),
		83  => array(
			'post_type'    => 'attachment',
			'post_title'   => 'Harbour',
			'post_excerpt' => 'At dawn',
		),
		84  => array(
			'post_type'    => 'attachment',
			'post_title'   => 'Lighthouse',
			'post_excerpt' => '',
		),
		85  => array(
			'post_type'    => 'attachment',
			'post_title'   => 'Private',
			'post_excerpt' => '',
		),
		900 => array(
			'post_type'  => 'post',
			'post_title' => 'Not an attachment',
		),
	);
	$GLOBALS['modula_item_rows_attachment_meta'] = array(
		83 => array(
			'width'  => 1600,
			'height' => 900,
		),
		84 => array(
			'width'  => 900,
			'height' => 1600,
		),
	);

	/**
	 * Stub WP_Error.
	 */
	class WP_Error {
		/** @var string */
		public $code;

		/** @var mixed */
		public $data;

		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code = $code;
			$this->data = $data;
		}

		public function get_error_code() {
			return $this->code;
		}

		public function get_error_data() {
			return $this->data;
		}
	}

	/**
	 * Stub WP_REST_Response.
	 */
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

	/**
	 * Stub WP_REST_Server constants.
	 */
	class WP_REST_Server {
		const READABLE  = 'GET';
		const CREATABLE = 'POST';
	}

	/**
	 * Stub WP_REST_Request: route and query params (already validated by the schema) and a JSON body.
	 */
	class Modula_Item_Rows_Request implements ArrayAccess {
		/** @var array */
		private $params;

		/** @var array */
		private $json;

		public function __construct( array $params, array $json = array() ) {
			$this->params = $params;
			$this->json   = $json;
		}

		public function get_param( $key ) {
			return $this->params[ $key ] ?? null;
		}

		public function get_json_params() {
			return $this->json;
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
	 * Stub notifications: posting one is a side effect the route must not have.
	 */
	class WPChill_Notifications {
		public static function add_notification( $key, $notice ) {
			++$GLOBALS['modula_item_rows_notifications'];
		}
	}

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
		$GLOBALS['modula_item_rows_filters'][ $hook ][] = $callback;
	}

	function apply_filters( $hook, $value, ...$args ) {
		foreach ( $GLOBALS['modula_item_rows_filters'][ $hook ] ?? array() as $callback ) {
			$value = $callback( $value, ...$args );
		}
		return $value;
	}

	function register_rest_route( $namespace, $route, $args ) {
		$GLOBALS['modula_item_rows_routes'][ $namespace . $route ] = $args;
	}

	function absint( $value ) {
		return abs( (int) $value );
	}

	function sanitize_text_field( $value ) {
		return trim( (string) $value );
	}

	function wp_filter_post_kses( $value ) {
		return $value;
	}

	function esc_url_raw( $value ) {
		return $value;
	}

	function esc_html__( $text, $domain = 'default' ) {
		return $text;
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function _n( $single, $plural, $number, $domain = 'default' ) {
		return 1 === $number ? $single : $plural;
	}

	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}

	function wp_get_current_user() {
		return (object) array( 'ID' => 1 );
	}

	function current_user_can( $capability, ...$args ) {
		$object_id = isset( $args[0] ) ? (int) $args[0] : 0;
		return ! in_array( $capability . ':' . $object_id, $GLOBALS['modula_item_rows_denied'], true );
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_item_rows_posts'][ $id ] ) ? (object) $GLOBALS['modula_item_rows_posts'][ $id ] : null;
	}

	function get_post_type( $id ) {
		$post = get_post( $id );
		return $post ? $post->post_type : false;
	}

	function get_post_meta( $id, $key = '', $single = false ) {
		return $GLOBALS['modula_item_rows_meta'][ (int) $id ][ $key ] ?? '';
	}

	function update_post_meta( $id, $key, $value ) {
		++$GLOBALS['modula_item_rows_writes'];
		$GLOBALS['modula_item_rows_meta'][ (int) $id ][ $key ] = $value;
		return true;
	}

	function wp_get_attachment_metadata( $id ) {
		return $GLOBALS['modula_item_rows_attachment_meta'][ (int) $id ] ?? false;
	}

	require_once dirname( __DIR__ ) . '/includes/admin/helpers/class-modula-gallery-upload.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-gallery-upload-controller.php';

	use Modula\V2\Rest\Gallery_Upload_Controller;

	/**
	 * Run the route as WordPress would: permission first, then the callback.
	 *
	 * @param array $params Route and query params.
	 * @return mixed Response data or WP_Error.
	 */
	function modula_item_rows_call( array $params ) {
		$request = new Modula_Item_Rows_Request( $params );
		$route   = $GLOBALS['modula_item_rows_routes']['modula/v2/gallery/(?P<id>\d+)/item-rows'];
		$allowed = call_user_func( $route['permission_callback'], $request );
		if ( true !== $allowed ) {
			return $allowed;
		}
		$response = call_user_func( $route['callback'], $request );
		return is_wp_error( $response ) ? $response : $response->get_data();
	}

	/**
	 * @param mixed $result Route result.
	 * @return string Error code, or '' when the route answered.
	 */
	function modula_item_rows_error_code( $result ) {
		return is_wp_error( $result ) ? $result->get_error_code() : '';
	}

	// Pro EXIF: a whitelisted key filled from the attachment when the row joins.
	add_filter(
		'modula_gallery_image_attributes',
		function ( $attributes ) {
			$attributes[] = 'exif_camera';
			return $attributes;
		}
	);
	add_filter(
		'modula_image_properties',
		function ( $image ) {
			if ( isset( $image['exif_camera'] ) && '' === $image['exif_camera'] ) {
				$image['exif_camera'] = 'Camera of ' . $image['id'];
			}
			return $image;
		}
	);

	Gallery_Upload_Controller::register_routes();
	$modula_item_rows_route = $GLOBALS['modula_item_rows_routes']['modula/v2/gallery/(?P<id>\d+)/item-rows'] ?? null;

	// Registration: a GET under the gallery, ids bounded at the boundary.
	modula_item_rows_assert_same( 'GET', $modula_item_rows_route['methods'] ?? null, 'the route is a read' );
	modula_item_rows_assert_same( true, $modula_item_rows_route['args']['ids']['required'] ?? null, 'ids are required' );
	modula_item_rows_assert_same( 'array', $modula_item_rows_route['args']['ids']['type'] ?? null, 'ids are a list' );
	modula_item_rows_assert_same( 1, $modula_item_rows_route['args']['ids']['minItems'] ?? null, 'at least one id' );
	modula_item_rows_assert_same( 50, $modula_item_rows_route['args']['ids']['maxItems'] ?? null, 'at most 50 ids per request' );
	modula_item_rows_assert_same( 'integer', $modula_item_rows_route['args']['ids']['items']['type'] ?? null, 'each id is an integer' );
	modula_item_rows_assert_same( 1, $modula_item_rows_route['args']['ids']['items']['minimum'] ?? null, 'each id is positive' );
	modula_item_rows_assert_same( 12, $modula_item_rows_route['args']['columns']['maximum'] ?? null, 'columns are bounded' );
	$modula_item_rows_type_check = $modula_item_rows_route['args']['type']['validate_callback'] ?? null;
	modula_item_rows_assert_same( true, is_callable( $modula_item_rows_type_check ), 'the layout type is validated' );
	modula_item_rows_assert_same( true, call_user_func( $modula_item_rows_type_check, 'freeform' ), 'a registered gallery type passes' );
	modula_item_rows_assert_same( false, call_user_func( $modula_item_rows_type_check, 'not-a-type' ), 'a type the settings schema does not register is rejected' );
	modula_item_rows_assert_same( false, call_user_func( $modula_item_rows_type_check, array( 'grid' ) ), 'a non-string type is rejected' );

	// The rows equal what add-images stores, for a Custom grid gallery (spans from the working layout).
	$GLOBALS['modula_item_rows_settings'][6] = array(
		'general' => array( 'type' => 'custom-grid' ),
		'layout'  => array( 'gridType' => 12 ),
	);
	$modula_item_rows_writes_before = $GLOBALS['modula_item_rows_writes'];
	$modula_item_rows_result        = modula_item_rows_call(
		array(
			'id'  => 6,
			'ids' => array( 83, 84, 83 ),
		)
	);
	modula_item_rows_assert_same( '', modula_item_rows_error_code( $modula_item_rows_result ), 'the route answers' );
	modula_item_rows_assert_same( $modula_item_rows_writes_before, $GLOBALS['modula_item_rows_writes'], 'the route writes nothing (no meta, no promotion, no settings repair)' );
	modula_item_rows_assert_same( 0, $GLOBALS['modula_item_rows_notifications'], 'the route posts no notification' );

	$modula_item_rows_images = $modula_item_rows_result['images'] ?? array();
	modula_item_rows_assert_same( array( '83', '84' ), array_map( static fn( $entry ) => $entry['row']['id'], $modula_item_rows_images ), 'one entry per attachment, in request order, repeats dropped' );
	modula_item_rows_assert_same( 'Camera of 83', $modula_item_rows_images[0]['row']['exif_camera'] ?? null, 'modula_image_properties fills the row' );
	modula_item_rows_assert_same( 'https://example.test/83.jpg', $modula_item_rows_images[0]['item']['src'] ?? null, 'each entry carries the editor item' );
	modula_item_rows_assert_same( 'custom-grid', $modula_item_rows_images[0]['item']['layoutType'] ?? null, 'the item is built for the gallery layout' );

	$modula_add_request = new Modula_Item_Rows_Request(
		array( 'id' => 6 ),
		array(
			'ids'             => array( 83, 84 ),
			'upload_position' => 'end',
		)
	);
	Gallery_Upload_Controller::add_images( $modula_add_request );
	$modula_item_rows_stored = $GLOBALS['modula_item_rows_meta'][6]['modula-images'] ?? array();
	modula_item_rows_assert_same( $modula_item_rows_stored[0] ?? null, $modula_item_rows_images[0]['row'] ?? null, 'row for 83 equals the row add-images stores' );
	modula_item_rows_assert_same( $modula_item_rows_stored[1] ?? null, $modula_item_rows_images[1]['row'] ?? null, 'row for 84 equals the row add-images stores' );
	modula_item_rows_assert_same( array( 9, 5 ), array( $modula_item_rows_images[0]['row']['width'], $modula_item_rows_images[0]['row']['height'] ), 'a landscape image gets landscape Custom grid spans' );

	// The editor's working layout wins over the stored one (settings are unsaved until Save).
	$GLOBALS['modula_item_rows_settings'][5] = array( 'general' => array( 'type' => 'grid' ) );
	$modula_item_rows_writes_before         = $GLOBALS['modula_item_rows_writes'];
	$modula_item_rows_result                = modula_item_rows_call(
		array(
			'id'      => 5,
			'ids'     => array( 84 ),
			'type'    => 'custom-grid',
			'columns' => 6,
		)
	);
	$modula_item_rows_row                   = $modula_item_rows_result['images'][0]['row'] ?? array();
	modula_item_rows_assert_same( array( 4, 7 ), array( $modula_item_rows_row['width'] ?? null, $modula_item_rows_row['height'] ?? null ), 'spans follow the working type and columns' );
	modula_item_rows_assert_same( 'custom-grid', $modula_item_rows_result['images'][0]['item']['layoutType'] ?? null, 'the item follows the working type' );
	modula_item_rows_assert_same( $modula_item_rows_writes_before, $GLOBALS['modula_item_rows_writes'], 'an auto-draft gallery is not promoted or written' );
	modula_item_rows_assert_same( 'auto-draft', $GLOBALS['modula_item_rows_posts'][5]['post_status'], 'the auto-draft stays an auto-draft' );

	// Without Custom grid, new rows get the 2 x 2 default.
	$modula_item_rows_result = modula_item_rows_call(
		array(
			'id'  => 5,
			'ids' => array( 83 ),
		)
	);
	$modula_item_rows_row    = $modula_item_rows_result['images'][0]['row'] ?? array();
	modula_item_rows_assert_same( array( 2, 2 ), array( $modula_item_rows_row['width'] ?? null, $modula_item_rows_row['height'] ?? null ), 'other layouts keep the 2 x 2 default' );

	// Permissions: the gallery, the upload rights, each attachment.
	$GLOBALS['modula_item_rows_denied'] = array( 'edit_post:6' );
	modula_item_rows_assert_same(
		'rest_cannot_edit',
		modula_item_rows_error_code(
			modula_item_rows_call(
				array(
					'id'  => 6,
					'ids' => array( 83 ),
				)
			)
		),
		'a gallery the user cannot edit is refused'
	);
	modula_item_rows_assert_same(
		'rest_not_found',
		modula_item_rows_error_code(
			modula_item_rows_call(
				array(
					'id'  => 83,
					'ids' => array( 84 ),
				)
			)
		),
		'an id that is not a gallery is refused'
	);

	$GLOBALS['modula_item_rows_denied'] = array( 'upload_files:0' );
	modula_item_rows_assert_same(
		'modula_forbidden',
		modula_item_rows_error_code(
			modula_item_rows_call(
				array(
					'id'  => 6,
					'ids' => array( 83 ),
				)
			)
		),
		'a user without upload rights is refused'
	);

	$GLOBALS['modula_item_rows_denied'] = array( 'read_post:85' );
	$modula_item_rows_result            = modula_item_rows_call(
		array(
			'id'  => 6,
			'ids' => array( 83, 85 ),
		)
	);
	modula_item_rows_assert_same( 'modula_attachment_unavailable', modula_item_rows_error_code( $modula_item_rows_result ), 'an attachment the user cannot read fails the whole request' );
	modula_item_rows_assert_same( 403, $modula_item_rows_result instanceof WP_Error ? ( $modula_item_rows_result->get_error_data()['status'] ?? null ) : null, 'with status 403' );

	$GLOBALS['modula_item_rows_denied'] = array();
	foreach ( array(
		'not an attachment' => 900,
		'missing post'      => 4242,
	) as $modula_item_rows_label => $modula_item_rows_bad_id ) {
		modula_item_rows_assert_same(
			'modula_attachment_unavailable',
			modula_item_rows_error_code(
				modula_item_rows_call(
					array(
						'id'  => 6,
						'ids' => array( 83, $modula_item_rows_bad_id ),
					)
				)
			),
			"an id that is a {$modula_item_rows_label} is refused"
		);
	}

	if ( $modula_item_rows_failures ) {
		echo "\n{$modula_item_rows_failures} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
