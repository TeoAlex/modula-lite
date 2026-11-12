<?php
/**
 * CLI tests: saving a Beta gallery moves row-only captions into the Media Library Caption.
 *
 * A row-only caption is a non-empty caption cached on the gallery row (`description`)
 * while the attachment Caption (`post_excerpt`) is empty. Every gallery editor save
 * (settings, items, order) copies it into Caption through the attachment writer.
 * A non-empty Caption is never overwritten and the Description (`post_content`)
 * is never written.
 *
 * php tests/test-caption-move-on-save.php
 *
 * @package Modula
 */

namespace Modula\V2 {

	/**
	 * Stub: v2 settings and the merged-items save (stores the rows as sent).
	 */
	class Meta_Sync {
		public static function get_settings_v2( $gallery_id, $migrate = true ) {
			return array();
		}

		public static function sync_modula_images_v2_from_list( $gallery_id, array $images ) {
		}

		public static function persist_merged_gallery_items( $gallery_id, array $items, $sync_attachment_text = true ) {
			$GLOBALS['modula_save_caption_rows'][ (int) $gallery_id ] = $items;
			return true;
		}
	}

	/**
	 * Stub: Beta galleries are the IDs listed in the test.
	 */
	class Beta_Settings {
		public static function is_beta_gallery( $post_id ) {
			return in_array( (int) $post_id, $GLOBALS['modula_save_caption_beta'], true );
		}
	}

	/**
	 * Stub: the gallery post is always persistable.
	 */
	class Gallery_Post {
		public static function ensure_persistable( $id, $title = '' ) {
			return (int) $id;
		}

		public static function rest_response_meta( $id ) {
			return array();
		}
	}
}

namespace Modula\V2\Settings {

	/**
	 * Stub: every grouped settings patch is valid and saves.
	 */
	class Writer {
		public static function validate_patch( $incoming ) {
			return true;
		}

		public static function patch( $id, $incoming ) {
			return array();
		}
	}
}

namespace {

	$modula_save_caption_failures = 0;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_save_caption_assert_same( $expected, $actual, $msg ) {
		global $modula_save_caption_failures;
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_save_caption_failures;
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}
	if ( ! defined( 'OBJECT_K' ) ) {
		define( 'OBJECT_K', 'OBJECT_K' );
	}

	// In-memory Media Library, gallery rows per gallery, and the attachments the user may not edit.
	$GLOBALS['modula_save_caption_posts']    = array();
	$GLOBALS['modula_save_caption_rows']     = array();
	$GLOBALS['modula_save_caption_readonly'] = array();
	$GLOBALS['modula_save_caption_failing']  = array();
	$GLOBALS['modula_save_caption_writes']   = 0;
	$GLOBALS['modula_save_caption_beta']     = array( 116 );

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
	 * Stub WP_REST_Request: the `id` route param and a JSON body.
	 */
	class Modula_Save_Caption_Request implements ArrayAccess {
		/** @var int */
		private $id;

		/** @var array */
		private $json;

		public function __construct( $id, array $json ) {
			$this->id   = $id;
			$this->json = $json;
		}

		public function get_json_params() {
			return $this->json;
		}

		public function get_body() {
			return json_encode( $this->json );
		}

		#[\ReturnTypeWillChange]
		public function offsetExists( $offset ) {
			return 'id' === $offset;
		}

		#[\ReturnTypeWillChange]
		public function offsetGet( $offset ) {
			return 'id' === $offset ? $this->id : null;
		}

		#[\ReturnTypeWillChange]
		public function offsetSet( $offset, $value ) {
		}

		#[\ReturnTypeWillChange]
		public function offsetUnset( $offset ) {
		}
	}

	/**
	 * Stub $wpdb: counts post prefetches so a per-row read would show.
	 */
	class Modula_Save_Caption_Wpdb {
		public $posts = 'wp_posts';

		/** @var int */
		public $post_queries = 0;

		/** @var string[] SQL of each post prefetch. */
		public $post_query_sql = array();

		public function prepare( $query, $args ) {
			return array( $query, $args );
		}

		public function get_results( $prepared, $output ) {
			list( $sql, $ids ) = $prepared;
			++$this->post_queries;
			$this->post_query_sql[] = $sql;
			$out = array();
			foreach ( $ids as $id ) {
				if ( isset( $GLOBALS['modula_save_caption_posts'][ $id ] ) ) {
					$out[ $id ] = (object) $GLOBALS['modula_save_caption_posts'][ $id ];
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

	function wp_get_current_user() {
		return (object) array( 'ID' => 1 );
	}

	function current_user_can( $capability, ...$args ) {
		$object_id = isset( $args[0] ) ? (int) $args[0] : 0;
		return ! ( 'edit_post' === $capability && in_array( $object_id, $GLOBALS['modula_save_caption_readonly'], true ) );
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_save_caption_posts'][ $id ] ) ? (object) $GLOBALS['modula_save_caption_posts'][ $id ] : null;
	}

	function get_post_type( $id ) {
		$post = get_post( $id );
		return $post ? $post->post_type : false;
	}

	function wp_update_post( $data, $wp_error = false ) {
		$id = (int) $data['ID'];
		if ( in_array( $id, $GLOBALS['modula_save_caption_failing'], true ) ) {
			return new WP_Error( 'db_update_error' );
		}
		++$GLOBALS['modula_save_caption_writes'];
		foreach ( $data as $key => $value ) {
			$GLOBALS['modula_save_caption_posts'][ $id ][ $key ] = $value;
		}
		return $id;
	}

	function get_post_meta( $id, $key = '', $single = false ) {
		if ( 'modula-images' === $key ) {
			return $GLOBALS['modula_save_caption_rows'][ (int) $id ] ?? array();
		}
		return '';
	}

	function update_post_meta( $id, $key, $value ) {
		if ( 'modula-images' === $key ) {
			$GLOBALS['modula_save_caption_rows'][ (int) $id ] = $value;
		}
		return true;
	}

	/**
	 * @param int    $id      Attachment ID.
	 * @param string $caption Media Library Caption (post_excerpt).
	 * @param string $content Media Library Description (post_content).
	 * @return array<string, mixed>
	 */
	function modula_save_caption_attachment( $id, $caption, $content ) {
		return array(
			'ID'           => $id,
			'post_type'    => 'attachment',
			'post_title'   => 'Attachment ' . $id,
			'post_excerpt' => $caption,
			'post_content' => $content,
		);
	}

	/**
	 * @param int    $id      Attachment ID.
	 * @param string $caption Row caption.
	 * @return array<string, mixed>
	 */
	function modula_save_caption_row( $id, $caption ) {
		return array(
			'id'          => $id,
			'title'       => 'Attachment ' . $id,
			'description' => $caption,
		);
	}

	/**
	 * Seed the Media Library and the rows of galleries 116 (Beta) and 118 (classic).
	 *
	 * 301: row-only caption, empty Description (the customer case).
	 * 302: Caption already set.
	 * 303: empty row caption (cleared in this gallery).
	 * 304: the user cannot edit it.
	 * 305: a row caption kses empties.
	 * Plus an embedded item, a video row without an attachment and a deleted attachment.
	 *
	 * @return void
	 */
	function modula_save_caption_seed() {
		$GLOBALS['modula_save_caption_posts']    = array(
			301 => modula_save_caption_attachment( 301, '', '' ),
			302 => modula_save_caption_attachment( 302, 'Library caption', '' ),
			303 => modula_save_caption_attachment( 303, '', 'Unrelated description' ),
			304 => modula_save_caption_attachment( 304, '', '' ),
			305 => modula_save_caption_attachment( 305, '', '' ),
		);
		$rows                                    = array(
			modula_save_caption_row( 301, '<strong>Row caption</strong>' ),
			modula_save_caption_row( 302, 'Other row caption' ),
			modula_save_caption_row( 303, '' ),
			modula_save_caption_row( 304, 'Locked caption' ),
			modula_save_caption_row( 305, '<script></script>' ),
			array(
				'id'          => 'b2a1c3d4-embedded',
				'embeddedId'  => 'b2a1c3d4-embedded',
				'type'        => 'contentBlock',
				'description' => 'Embedded caption',
			),
			array(
				'id'          => 0,
				'description' => 'Video caption',
			),
			modula_save_caption_row( 999, 'Deleted attachment caption' ),
		);
		$GLOBALS['modula_save_caption_rows']     = array(
			116 => $rows,
			118 => $rows,
		);
		$GLOBALS['modula_save_caption_readonly'] = array( 304 );
		$GLOBALS['modula_save_caption_failing']  = array();
		$GLOBALS['modula_save_caption_writes']   = 0;
		$GLOBALS['wpdb']->post_queries           = 0;
		$GLOBALS['wpdb']->post_query_sql         = array();
	}

	/**
	 * Patch one row of the seeded Beta gallery.
	 *
	 * @param int   $index  Row index.
	 * @param array $fields Patched fields.
	 * @return WP_REST_Response|WP_Error
	 */
	function modula_save_caption_patch( $index, array $fields ) {
		return \Modula\V2\Rest\Gallery_Upload_Controller::patch_image_by_index(
			new Modula_Save_Caption_Request(
				116,
				array(
					'index'  => $index,
					'fields' => $fields,
				)
			)
		);
	}

	/**
	 * Media Library Caption of each seeded attachment.
	 *
	 * @return array<int, string>
	 */
	function modula_save_caption_captions() {
		return array_map(
			function ( $post ) {
				return $post['post_excerpt'];
			},
			$GLOBALS['modula_save_caption_posts']
		);
	}

	/**
	 * Media Library Description of each seeded attachment.
	 *
	 * @return array<int, string>
	 */
	function modula_save_caption_descriptions() {
		return array_map(
			function ( $post ) {
				return $post['post_content'];
			},
			$GLOBALS['modula_save_caption_posts']
		);
	}

	/**
	 * Assert the outcome every save of the seeded Beta gallery must leave.
	 *
	 * @param string $save Label of the save.
	 * @return void
	 */
	function modula_save_caption_assert_moved( $save ) {
		modula_save_caption_assert_same(
			array(
				301 => '<strong>Row caption</strong>',
				302 => 'Library caption',
				303 => '',
				304 => '',
				305 => '',
			),
			modula_save_caption_captions(),
			"{$save}: the row-only caption lands in Caption; a set Caption, an empty row caption, a locked attachment and a kses-emptied caption are untouched"
		);
		modula_save_caption_assert_same(
			array(
				301 => '',
				302 => '',
				303 => 'Unrelated description',
				304 => '',
				305 => '',
			),
			modula_save_caption_descriptions(),
			"{$save}: every Description is unchanged"
		);
	}

	$GLOBALS['wpdb'] = new Modula_Save_Caption_Wpdb();

	require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-attachment-text-write.php';
	require_once dirname( __DIR__ ) . '/includes/admin/helpers/class-modula-gallery-upload.php';
	require_once dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-freeform-catalog.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-legacy-caption-move.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-gallery-upload-controller.php';

	// Settings save: the customer's save.
	modula_save_caption_seed();
	$modula_save_caption_response = \Modula\V2\Rest\Settings_Controller::update_settings(
		new Modula_Save_Caption_Request( 116, array( 'general' => array( 'columns' => 3 ) ) )
	);
	modula_save_caption_assert_same( 200, $modula_save_caption_response instanceof WP_REST_Response ? $modula_save_caption_response->status : null, 'settings save: succeeds although one attachment is locked' );
	modula_save_caption_assert_moved( 'settings save' );
	modula_save_caption_assert_same( 1, $GLOBALS['wpdb']->post_queries, 'settings save: attachments load in one prefetch' );
	modula_save_caption_assert_same( 1, $GLOBALS['modula_save_caption_writes'], 'settings save: only the missing caption is written' );
	modula_save_caption_assert_same( false, strpos( (string) end( $GLOBALS['wpdb']->post_query_sql ), 'post_content' ), 'settings save: the prefetch does not read the Description' );

	// A second save writes nothing.
	$GLOBALS['modula_save_caption_writes'] = 0;
	\Modula\V2\Rest\Settings_Controller::update_settings(
		new Modula_Save_Caption_Request( 116, array( 'general' => array( 'columns' => 4 ) ) )
	);
	modula_save_caption_assert_same( 0, $GLOBALS['modula_save_caption_writes'], 'settings save: a second save writes nothing' );

	// Move to Caption detection still reads the Description.
	modula_save_caption_seed();
	$GLOBALS['modula_save_caption_posts'][301]['post_content'] = '<strong>Row caption</strong>';
	modula_save_caption_assert_same( array( 301 => '<strong>Row caption</strong>' ), \Modula\V2\Legacy_Caption_Move::affected_captions( $GLOBALS['modula_save_caption_rows'][116] ), 'Move to Caption: an image whose Description equals the row copy is affected' );
	modula_save_caption_assert_same( true, false !== strpos( (string) end( $GLOBALS['wpdb']->post_query_sql ), 'post_content' ), 'Move to Caption: the prefetch reads the Description' );

	// Classic gallery: its own save already writes Caption; this step leaves it alone.
	modula_save_caption_seed();
	\Modula\V2\Rest\Settings_Controller::update_settings(
		new Modula_Save_Caption_Request( 118, array( 'general' => array( 'columns' => 3 ) ) )
	);
	modula_save_caption_assert_same( 0, $GLOBALS['modula_save_caption_writes'], 'classic gallery save: nothing is written' );
	modula_save_caption_assert_same( 0, $GLOBALS['wpdb']->post_queries, 'classic gallery save: no attachment query' );

	// Order saves.
	$modula_save_caption_order = array( 999, 0, 0, 305, 304, 303, 302, 301 );

	modula_save_caption_seed();
	\Modula\V2\Rest\Gallery_Upload_Controller::reorder_images( new Modula_Save_Caption_Request( 116, array( 'order' => $modula_save_caption_order ) ) );
	modula_save_caption_assert_moved( 'reorder' );

	modula_save_caption_seed();
	\Modula\V2\Rest\Gallery_Upload_Controller::apply_sorting_and_order(
		new Modula_Save_Caption_Request(
			116,
			array(
				'sorting' => 'manual',
				'order'   => $modula_save_caption_order,
			)
		)
	);
	modula_save_caption_assert_moved( 'apply sorting and order' );

	modula_save_caption_seed();
	\Modula\V2\Rest\Gallery_Upload_Controller::set_gallery_sorting( new Modula_Save_Caption_Request( 116, array( 'sorting' => 'titleAZ' ) ) );
	modula_save_caption_assert_moved( 'sorting mode' );

	// Items saves.
	modula_save_caption_seed();
	\Modula\V2\Rest\Gallery_Upload_Controller::save_merged_items(
		new Modula_Save_Caption_Request( 116, array( 'items' => $GLOBALS['modula_save_caption_rows'][116] ) )
	);
	modula_save_caption_assert_moved( 'items save' );

	// Patching another field of the image keeps its row caption and moves it.
	modula_save_caption_seed();
	\Modula\V2\Rest\Gallery_Upload_Controller::patch_image_by_index(
		new Modula_Save_Caption_Request(
			116,
			array(
				'index'  => 0,
				'fields' => array( 'focal_x' => 0.25 ),
			)
		)
	);
	modula_save_caption_assert_moved( 'image patch' );
	modula_save_caption_assert_same( '<strong>Row caption</strong>', $GLOBALS['modula_save_caption_rows'][116][0]['description'] ?? null, 'image patch: the patched row keeps its caption' );

	// Clearing the caption in this gallery does not move the old row copy.
	modula_save_caption_seed();
	\Modula\V2\Rest\Gallery_Upload_Controller::patch_image_by_index(
		new Modula_Save_Caption_Request(
			116,
			array(
				'index'  => 0,
				'fields' => array( 'description' => '' ),
			)
		)
	);
	modula_save_caption_assert_same( '', get_post( 301 )->post_excerpt, 'caption cleared: the old row copy is not moved' );
	modula_save_caption_assert_same( '', $GLOBALS['modula_save_caption_rows'][116][0]['description'] ?? null, 'caption cleared: the row caption stays empty' );

	// A patch without a caption on an image the user cannot edit: the move is skipped, the row keeps its copy.
	modula_save_caption_seed();
	$modula_save_caption_response = modula_save_caption_patch( 3, array( 'focal_x' => 0.25 ) );
	modula_save_caption_assert_same( 200, $modula_save_caption_response instanceof WP_REST_Response ? $modula_save_caption_response->status : null, 'locked image patch: succeeds' );
	modula_save_caption_assert_same( '', get_post( 304 )->post_excerpt, 'locked image patch: Caption stays empty' );
	modula_save_caption_assert_same( 'Locked caption', $GLOBALS['modula_save_caption_rows'][116][3]['description'] ?? null, 'locked image patch: the row keeps its caption' );
	modula_save_caption_assert_same( 'Locked caption', $modula_save_caption_response->data['image']['description'] ?? null, 'locked image patch: the response carries the row caption' );

	// The same when the Caption write fails.
	modula_save_caption_seed();
	$GLOBALS['modula_save_caption_failing'] = array( 301 );
	modula_save_caption_patch( 0, array( 'focal_x' => 0.25 ) );
	modula_save_caption_assert_same( '', get_post( 301 )->post_excerpt, 'failed move: Caption stays empty' );
	modula_save_caption_assert_same( '<strong>Row caption</strong>', $GLOBALS['modula_save_caption_rows'][116][0]['description'] ?? null, 'failed move: the row keeps its caption' );

	// Rows 0 and 3 share attachment 301: clearing row 0 is the only caption write for 301.
	modula_save_caption_seed();
	$GLOBALS['modula_save_caption_rows'][116][3] = modula_save_caption_row( 301, 'Duplicate row caption' );
	modula_save_caption_patch( 0, array( 'description' => '' ) );
	modula_save_caption_assert_same( '', get_post( 301 )->post_excerpt, 'duplicate row: clearing one row is not undone by the other' );
	modula_save_caption_assert_same( '', $GLOBALS['modula_save_caption_rows'][116][0]['description'] ?? null, 'duplicate row: the cleared row stays empty' );

	modula_save_caption_seed();
	$GLOBALS['modula_save_caption_rows'][116][3] = modula_save_caption_row( 301, 'Duplicate row caption' );
	modula_save_caption_patch( 3, array( 'description' => 'Edited caption' ) );
	modula_save_caption_assert_same( 'Edited caption', get_post( 301 )->post_excerpt, 'duplicate row: the edited caption is the one written' );

	// A failing patch moves nothing: the patched image is locked.
	modula_save_caption_seed();
	$modula_save_caption_response = modula_save_caption_patch( 3, array( 'description' => 'New caption' ) );
	modula_save_caption_assert_same( true, $modula_save_caption_response instanceof WP_Error, 'failing patch: the request fails' );
	modula_save_caption_assert_same( '', get_post( 301 )->post_excerpt, 'failing patch: no caption is moved' );
	modula_save_caption_assert_same( 0, $GLOBALS['modula_save_caption_writes'], 'failing patch: nothing is written' );

	if ( $modula_save_caption_failures ) {
		echo "\n{$modula_save_caption_failures} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
