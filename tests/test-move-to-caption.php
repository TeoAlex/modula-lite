<?php
/**
 * CLI tests: "Move to Caption" for Beta gallery images whose caption is still in Description.
 *
 * An affected image has an empty Media Library Caption (`post_excerpt`), a non-empty
 * caption cached on the gallery row (`description`), and a Media Library Description
 * (`post_content`) equal to that row copy. Covers the detection the editor payload
 * counts and the REST route that moves those captions into Caption.
 *
 * php tests/test-move-to-caption.php
 *
 * @package Modula
 */

namespace Modula\V2 {

	/**
	 * Stub: v2 settings (no freeform placements).
	 */
	class Meta_Sync {
		public static function get_settings_v2( $gallery_id, $migrate = true ) {
			return array();
		}
	}
}

namespace Modula\V2 {

	/**
	 * Stub: Beta galleries are the IDs listed in the test.
	 */
	class Beta_Settings {
		public static function is_beta_gallery( $post_id ) {
			return in_array( (int) $post_id, $GLOBALS['modula_move_caption_beta'], true );
		}
	}
}

namespace Modula\V2\Rest {

	/**
	 * Stub: the shared gallery-editor namespace and permission callback.
	 */
	class Settings_Controller {
		const NAMESPACE = 'modula/v2';

		public static function check_gallery_edit( $request ) {
			return true;
		}
	}
}

namespace {

	$modula_move_caption_failures = 0;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_move_caption_assert_same( $expected, $actual, $msg ) {
		global $modula_move_caption_failures;
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_move_caption_failures;
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}
	if ( ! defined( 'OBJECT_K' ) ) {
		define( 'OBJECT_K', 'OBJECT_K' );
	}

	// In-memory Media Library, gallery rows, and the attachments the user may not edit.
	$GLOBALS['modula_move_caption_posts']    = array();
	$GLOBALS['modula_move_caption_rows']     = array();
	$GLOBALS['modula_move_caption_readonly'] = array();
	$GLOBALS['modula_move_caption_routes']   = array();

	/**
	 * Stub WP_Error.
	 */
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
	}

	/**
	 * Stub WP_REST_Server.
	 */
	class WP_REST_Server {
		const READABLE  = 'GET';
		const CREATABLE = 'POST';
	}

	/**
	 * Stub $wpdb: counts post prefetches so a per-row read would show.
	 */
	class Modula_Move_Caption_Wpdb {
		public $posts = 'wp_posts';

		/** @var int */
		public $post_queries = 0;

		public function prepare( $query, $args ) {
			return array( $query, $args );
		}

		public function get_results( $prepared, $output ) {
			list( , $ids ) = $prepared;
			++$this->post_queries;
			$out = array();
			foreach ( $ids as $id ) {
				if ( isset( $GLOBALS['modula_move_caption_posts'][ $id ] ) ) {
					$out[ $id ] = (object) $GLOBALS['modula_move_caption_posts'][ $id ];
				}
			}
			return $out;
		}
	}

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function apply_filters( $hook, $value, ...$args ) {
		return $value;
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

	// Like kses, drops the disallowed <script> tag; plain text passes through.
	function wp_kses_post( $value ) {
		return preg_replace( '#</?script\b[^>]*>#i', '', $value );
	}

	function wp_slash( $value ) {
		return $value;
	}

	function wp_unslash( $value ) {
		return $value;
	}

	function esc_url_raw( $value ) {
		return $value;
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}

	function current_user_can( $capability, ...$args ) {
		$object_id = isset( $args[0] ) ? (int) $args[0] : 0;
		return ! ( 'edit_post' === $capability && in_array( $object_id, $GLOBALS['modula_move_caption_readonly'], true ) );
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_move_caption_posts'][ $id ] ) ? (object) $GLOBALS['modula_move_caption_posts'][ $id ] : null;
	}

	function get_post_type( $id ) {
		$post = get_post( $id );
		return $post ? $post->post_type : false;
	}

	function wp_update_post( $data, $wp_error = false ) {
		$id = (int) $data['ID'];
		foreach ( $data as $key => $value ) {
			$GLOBALS['modula_move_caption_posts'][ $id ][ $key ] = $value;
		}
		return $id;
	}

	function get_post_meta( $id, $key = '', $single = false ) {
		return 'modula-images' === $key ? $GLOBALS['modula_move_caption_rows'] : '';
	}

	function update_post_meta( $id, $key, $value ) {
		return true;
	}

	function register_rest_route( $route_namespace, $route, $args ) {
		$GLOBALS['modula_move_caption_routes'][ $route_namespace . $route ] = $args;
	}

	/**
	 * @param int    $id      Attachment ID.
	 * @param string $caption Media Library Caption (post_excerpt).
	 * @param string $content Media Library Description (post_content).
	 * @return array<string, mixed>
	 */
	function modula_move_caption_attachment( $id, $caption, $content ) {
		return array(
			'ID'           => $id,
			'post_type'    => 'attachment',
			'post_title'   => 'Attachment ' . $id,
			'post_excerpt' => $caption,
			'post_content' => $content,
		);
	}

	/**
	 * Request stub with the `id` route param.
	 *
	 * @param int $gallery_id Gallery post ID.
	 * @return ArrayObject
	 */
	function modula_move_caption_request( $gallery_id ) {
		return new ArrayObject( array( 'id' => $gallery_id ) );
	}

	require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-attachment-text-write.php';
	require_once dirname( __DIR__ ) . '/includes/admin/helpers/class-modula-gallery-upload.php';
	require_once dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-freeform-catalog.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-legacy-caption-move.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-gallery-upload-controller.php';

	$GLOBALS['wpdb'] = new Modula_Move_Caption_Wpdb();

	// Detection: only an empty Caption with Description equal to a non-empty row copy counts.
	$GLOBALS['modula_move_caption_posts'] = array(
		201 => modula_move_caption_attachment( 201, '', 'Row caption' ),
		202 => modula_move_caption_attachment( 202, 'Library caption', 'Row caption' ),
		203 => modula_move_caption_attachment( 203, '', 'Different description' ),
		204 => modula_move_caption_attachment( 204, '', '' ),
		206 => modula_move_caption_attachment( 206, '', '<script></script>' ),
	);
	$modula_move_caption_detect_rows      = array(
		array(
			'id'          => 201,
			'description' => 'Row caption',
		),
		array(
			'id'          => 202,
			'description' => 'Row caption',
		),
		array(
			'id'          => 203,
			'description' => 'Row caption',
		),
		array(
			'id'          => 204,
			'description' => '',
		),
		array(
			'id'          => 206,
			'description' => '<script></script>',
		),
		array(
			'id'          => 999,
			'description' => 'Not in the Media Library',
		),
	);

	$GLOBALS['wpdb']->post_queries = 0;
	modula_move_caption_assert_same(
		array( 201 => 'Row caption' ),
		\Modula\V2\Legacy_Caption_Move::affected_captions( $modula_move_caption_detect_rows ),
		'detection: only the image with an empty Caption and Description equal to the row copy is affected; a row copy kses empties is not'
	);
	modula_move_caption_assert_same( 1, $GLOBALS['wpdb']->post_queries, 'detection: attachments load in one prefetch' );
	modula_move_caption_assert_same( 1, \Modula\V2\Legacy_Caption_Move::count_affected( $modula_move_caption_detect_rows ), 'detection: the count matches the affected images' );

	$GLOBALS['wpdb']->post_queries = 0;
	modula_move_caption_assert_same( 0, \Modula\V2\Legacy_Caption_Move::count_affected( array() ), 'detection: an empty gallery has nothing to move' );
	modula_move_caption_assert_same( 0, $GLOBALS['wpdb']->post_queries, 'detection: an empty gallery runs no query' );

	// Editor payload: a Beta gallery with affected images carries the count; otherwise nothing.
	$GLOBALS['modula_move_caption_beta'] = array( 116, 117 );
	modula_move_caption_assert_same(
		array( 'captionsToMove' => 1 ),
		\Modula\V2\Legacy_Caption_Move::editor_metadata( 116, $modula_move_caption_detect_rows ),
		'payload: an affected Beta gallery carries the count'
	);
	modula_move_caption_assert_same(
		array(),
		\Modula\V2\Legacy_Caption_Move::editor_metadata( 117, array_slice( $modula_move_caption_detect_rows, 1 ) ),
		'payload: a Beta gallery without affected images carries nothing'
	);
	modula_move_caption_assert_same(
		array(),
		\Modula\V2\Legacy_Caption_Move::editor_metadata( 118, $modula_move_caption_detect_rows ),
		'payload: a classic gallery carries nothing'
	);

	// Route: registered on the gallery with the gallery-editor permission.
	\Modula\V2\Rest\Gallery_Upload_Controller::register_routes();
	$modula_move_caption_route = $GLOBALS['modula_move_caption_routes']['modula/v2/gallery/(?P<id>\d+)/upload/move-to-caption'] ?? array();
	modula_move_caption_assert_same( 'POST', $modula_move_caption_route['methods'] ?? null, 'route: Move to Caption is a POST on the gallery' );
	modula_move_caption_assert_same(
		array( \Modula\V2\Rest\Settings_Controller::class, 'check_gallery_edit' ),
		$modula_move_caption_route['permission_callback'] ?? null,
		'route: Move to Caption requires that the user can edit the gallery'
	);

	// Route: moves what the user may edit, skips the rest, keeps Description.
	$GLOBALS['modula_move_caption_posts']    = array(
		201 => modula_move_caption_attachment( 201, '', 'Row caption' ),
		202 => modula_move_caption_attachment( 202, 'Library caption', 'Row caption' ),
		203 => modula_move_caption_attachment( 203, '', 'Different description' ),
		205 => modula_move_caption_attachment( 205, '', 'Locked caption' ),
	);
	$GLOBALS['modula_move_caption_rows']     = array(
		array(
			'id'          => 201,
			'description' => 'Row caption',
		),
		array(
			'id'          => 202,
			'description' => 'Row caption',
		),
		array(
			'id'          => 203,
			'description' => 'Row caption',
		),
		array(
			'id'          => 205,
			'description' => 'Locked caption',
		),
	);
	$GLOBALS['modula_move_caption_readonly'] = array( 205 );

	// Route: a classic gallery is refused and nothing is written.
	$modula_move_caption_posts_before = $GLOBALS['modula_move_caption_posts'];
	$modula_move_caption_classic      = \Modula\V2\Rest\Gallery_Upload_Controller::move_to_caption( modula_move_caption_request( 118 ) );
	modula_move_caption_assert_same(
		'modula_not_beta_gallery',
		$modula_move_caption_classic instanceof WP_Error ? $modula_move_caption_classic->get_error_code() : null,
		'route: a classic gallery is refused'
	);
	modula_move_caption_assert_same( $modula_move_caption_posts_before, $GLOBALS['modula_move_caption_posts'], 'route: a refused classic gallery leaves the Media Library unchanged' );

	$modula_move_caption_body = \Modula\V2\Rest\Gallery_Upload_Controller::move_to_caption( modula_move_caption_request( 116 ) )->get_data();
	modula_move_caption_assert_same( array( 201 ), $modula_move_caption_body['moved'] ?? null, 'route: the affected image the user may edit is moved' );
	modula_move_caption_assert_same(
		array(
			array(
				'id'     => 205,
				'reason' => 'cannot_edit',
			),
		),
		$modula_move_caption_body['skipped'] ?? null,
		'route: an attachment the user cannot edit is skipped and reported'
	);
	modula_move_caption_assert_same( 'Row caption', get_post( 201 )->post_excerpt, 'route: the row caption lands in the Media Library Caption' );
	modula_move_caption_assert_same( 'Row caption', get_post( 201 )->post_content, 'route: the Media Library Description is unchanged' );
	modula_move_caption_assert_same( 'Library caption', get_post( 202 )->post_excerpt, 'route: an image whose Caption has text is untouched' );
	modula_move_caption_assert_same( '', get_post( 203 )->post_excerpt, 'route: an image whose Description differs from the row copy is untouched' );
	modula_move_caption_assert_same( '', get_post( 205 )->post_excerpt, 'route: a skipped attachment keeps its empty Caption' );

	// Route: a second run moves nothing.
	$modula_move_caption_posts_after = $GLOBALS['modula_move_caption_posts'];
	$modula_move_caption_body        = \Modula\V2\Rest\Gallery_Upload_Controller::move_to_caption( modula_move_caption_request( 116 ) )->get_data();
	modula_move_caption_assert_same( array(), $modula_move_caption_body['moved'] ?? null, 'route: running it twice moves nothing' );
	modula_move_caption_assert_same( $modula_move_caption_posts_after, $GLOBALS['modula_move_caption_posts'], 'route: running it twice leaves the Media Library unchanged' );

	if ( $modula_move_caption_failures ) {
		echo "\n{$modula_move_caption_failures} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
