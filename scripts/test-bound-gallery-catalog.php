<?php
/**
 * CLI seam tests: bound catalog derive-merge (ticket 02).
 *
 * php scripts/test-bound-gallery-catalog.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_bound_catalog_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

/**
 * @param array $rows Catalog rows.
 * @return int[]
 */
function modula_bound_catalog_tile_ids( $rows ) {
	$ids = array();
	foreach ( $rows as $row ) {
		if ( ! is_array( $row ) || ! isset( $row['id'] ) ) {
			continue;
		}
		if ( isset( $row['itemKind'] ) && 'image' !== $row['itemKind'] && '' !== $row['itemKind'] ) {
			continue;
		}
		$ids[] = absint( $row['id'] );
	}
	return $ids;
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! defined( 'MODULA_PATH' ) ) {
	define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );
}

if ( ! defined( 'MODULA_URL' ) ) {
	define( 'MODULA_URL', 'https://example.test/wp-content/plugins/modula/' );
}

if ( ! defined( 'MODULA_PRO_VERSION' ) ) {
	define( 'MODULA_PRO_VERSION', '2.0.0-test' );
}

$GLOBALS['modula_test_posts']               = array();
$GLOBALS['modula_test_post_meta']           = array();
$GLOBALS['modula_test_next_post']           = 100;
$GLOBALS['modula_test_actions']             = array();
$GLOBALS['modula_test_deleted_attachments'] = array();
$GLOBALS['modula_test_unassign_calls']      = array();

if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_text_field( $value ) {
		return is_string( $value ) ? $value : '';
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_key( $value ) {
		return strtolower( preg_replace( '/[^a-z0-9_\-]/', '', (string) $value ) );
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function __( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html__( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10 ) {
		$GLOBALS['modula_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		return true;
	}
}

if ( ! function_exists( 'did_action' ) ) {
	/**
	 * @return int
	 */
	function did_action() {
		return 0;
	}
}

if ( ! function_exists( 'current_user_can' ) ) {
	/**
	 * @return bool
	 */
	function current_user_can() {
		return true;
	}
}

if ( ! function_exists( 'wp_insert_post' ) ) {
	/**
	 * @param array $args     Args.
	 * @param bool  $wp_error Unused.
	 * @return int
	 */
	function wp_insert_post( $args, $wp_error = false ) {
		unset( $wp_error );
		$id                                  = $GLOBALS['modula_test_next_post']++;
		$GLOBALS['modula_test_posts'][ $id ] = array_merge(
			array(
				'ID'           => $id,
				'post_type'    => 'post',
				'post_status'  => 'draft',
				'post_title'   => '',
				'post_content' => '',
				'post_excerpt' => '',
			),
			$args,
			array( 'ID' => $id )
		);
		return $id;
	}
}

if ( ! function_exists( 'get_post' ) ) {
	/**
	 * @param int $post_id Post ID.
	 * @return object|null
	 */
	function get_post( $post_id ) {
		$post_id = (int) $post_id;
		if ( ! isset( $GLOBALS['modula_test_posts'][ $post_id ] ) ) {
			return null;
		}
		return (object) $GLOBALS['modula_test_posts'][ $post_id ];
	}
}

if ( ! function_exists( 'get_post_type' ) ) {
	/**
	 * @param int $post_id Post ID.
	 * @return string|false
	 */
	function get_post_type( $post_id ) {
		$post = get_post( $post_id );
		return $post ? $post->post_type : false;
	}
}

if ( ! function_exists( 'get_post_meta' ) ) {
	/**
	 * @param int    $post_id Post ID.
	 * @param string $key     Meta key.
	 * @param bool   $single  Single.
	 * @return mixed
	 */
	function get_post_meta( $post_id, $key, $single = false ) {
		$post_id = (int) $post_id;
		$value   = $GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] ?? '';
		return $single ? $value : array( $value );
	}
}

if ( ! function_exists( 'update_post_meta' ) ) {
	/**
	 * @param int    $post_id Post ID.
	 * @param string $key     Meta key.
	 * @param mixed  $value   Value.
	 * @return bool
	 */
	function update_post_meta( $post_id, $key, $value ) {
		$post_id = (int) $post_id;
		if ( ! isset( $GLOBALS['modula_test_post_meta'][ $post_id ] ) ) {
			$GLOBALS['modula_test_post_meta'][ $post_id ] = array();
		}
		$GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] = $value;
		return true;
	}
}

if ( ! function_exists( 'wp_get_attachment_image_url' ) ) {
	/**
	 * @param int $attachment_id Attachment ID.
	 * @return string
	 */
	function wp_get_attachment_image_url( $attachment_id ) {
		return 'https://example.test/attachment-' . (int) $attachment_id . '.jpg';
	}
}

if ( ! function_exists( 'wp_filter_post_kses' ) ) {
	/**
	 * @param string $data Data.
	 * @return string
	 */
	function wp_filter_post_kses( $data ) {
		return (string) $data;
	}
}

if ( ! function_exists( 'wp_delete_attachment' ) ) {
	/**
	 * @param int  $attachment_id Attachment ID.
	 * @param bool $force_delete  Unused.
	 * @return false
	 */
	function wp_delete_attachment( $attachment_id, $force_delete = false ) {
		unset( $force_delete );
		$GLOBALS['modula_test_deleted_attachments'][] = (int) $attachment_id;
		return false;
	}
}

if ( ! function_exists( 'get_edit_post_link' ) ) {
	/**
	 * @param int $post_id Post ID.
	 * @return string
	 */
	function get_edit_post_link( $post_id ) {
		return 'https://example.test/wp-admin/post.php?post=' . (int) $post_id . '&action=edit';
	}
}

if ( ! class_exists( 'WP_Error', false ) ) {
	/**
	 * Minimal WP_Error stub.
	 */
	class WP_Error {
		/**
		 * @var string
		 */
		public $code;

		/**
		 * @var string
		 */
		public $message;

		/**
		 * @var mixed
		 */
		public $data;

		/**
		 * @param string $code    Code.
		 * @param string $message Message.
		 * @param mixed  $data    Data.
		 */
		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code    = $code;
			$this->message = $message;
			$this->data    = $data;
		}

		/**
		 * @return string
		 */
		public function get_error_code() {
			return $this->code;
		}
	}
}

if ( ! function_exists( 'is_wp_error' ) ) {
	/**
	 * @param mixed $thing Thing.
	 * @return bool
	 */
	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}
}

if ( ! class_exists( 'Modula_CPT_Fields_Helper', false ) ) {
	/**
	 * Minimal defaults stub.
	 */
	class Modula_CPT_Fields_Helper {
		/**
		 * @return array
		 */
		public static function get_defaults() {
			return array(
				'type' => 'creative-gallery',
			);
		}
	}
}

if ( ! class_exists( 'Modula\\V2\\Beta_Settings', false ) ) {
	/**
	 * Minimal Beta flag stub.
	 */
	class Modula_V2_Beta_Settings_Stub {
		const META_KEY = '_modula_beta';

		/**
		 * @param int $post_id Post ID.
		 * @return void
		 */
		public static function mark_as_beta_gallery( $post_id ) {
			update_post_meta( (int) $post_id, self::META_KEY, '1' );
		}

		/**
		 * @param int $post_id Post ID.
		 * @return bool
		 */
		public static function is_beta_gallery( $post_id ) {
			return '1' === (string) get_post_meta( (int) $post_id, self::META_KEY, true );
		}
	}

	class_alias( 'Modula_V2_Beta_Settings_Stub', 'Modula\\V2\\Beta_Settings' );
}

require MODULA_PATH . 'wpchill-folders/wpchill-folders.php';

$folder_repo     = new \WPChill\Folders\Folders\In_Memory_Folder_Repository();
$membership_repo = new \WPChill\Folders\Memberships\In_Memory_Membership_Repository();
$parent          = $folder_repo->insert(
	array(
		'name'       => 'Weddings',
		'slug'       => 'weddings',
		'parent_id'  => null,
		'menu_order' => 0,
	)
);

$membership_repo->assign( (int) $parent['id'], 10, 'attachment' );
$membership_repo->assign( (int) $parent['id'], 20, 'attachment' );

$membership_service = new \WPChill\Folders\Memberships\Membership_Service(
	$membership_repo,
	$folder_repo,
	new \WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider(
		array(
			array(
				'object_id'   => 10,
				'object_type' => 'attachment',
			),
			array(
				'object_id'   => 20,
				'object_type' => 'attachment',
			),
			array(
				'object_id'   => 40,
				'object_type' => 'attachment',
			),
		)
	)
);

foreach ( array( 10, 20, 40 ) as $attachment_id ) {
	$GLOBALS['modula_test_posts'][ $attachment_id ]                                 = array(
		'ID'           => $attachment_id,
		'post_type'    => 'attachment',
		'post_status'  => 'inherit',
		'post_title'   => 'Attachment ' . $attachment_id,
		'post_content' => 'Description ' . $attachment_id,
		'post_excerpt' => 'Caption ' . $attachment_id,
	);
	$GLOBALS['modula_test_post_meta'][ $attachment_id ]['_wp_attachment_image_alt'] = 'Alt ' . $attachment_id;
}

require MODULA_PATH . 'includes/bound-gallery/bootstrap.php';

\Modula\Bound_Gallery\Bound_Gallery::set_folder_repository( $folder_repo );
\Modula\Bound_Gallery\Bound_Gallery::set_membership_service( $membership_service );

$gallery_id = \Modula\Bound_Gallery\Bound_Gallery::create_from_media_folder( (int) $parent['id'] );
modula_bound_catalog_assert( is_int( $gallery_id ) && $gallery_id > 0, 'bound gallery created for catalog tests' );

$stored = get_post_meta( $gallery_id, 'modula-images', true );
modula_bound_catalog_assert( array( 10, 20 ) === modula_bound_catalog_tile_ids( $stored ), 'create seeds direct members only' );

// --- Append: new folder member appears at end on load (no manual add) ---
$membership_repo->assign( (int) $parent['id'], 40, 'attachment' );
$derived = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog( $gallery_id, $stored );
modula_bound_catalog_assert(
	array( 10, 20, 40 ) === modula_bound_catalog_tile_ids( $derived ),
	'new media folder member appends as a tile at the end on load'
);

// --- Bound-gallery exclusion: hide without unassign or delete ---
\Modula\Bound_Gallery\Bound_Gallery::exclude_attachment( $gallery_id, 10 );
$after_exclude = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog( $gallery_id, $stored );
modula_bound_catalog_assert(
	array( 20, 40 ) === modula_bound_catalog_tile_ids( $after_exclude ),
	'excluded attachment is omitted from the derived catalog'
);

$still_in_folder = false;
foreach ( $membership_service->list_objects( (int) $parent['id'], 'attachment' ) as $row ) {
	if ( isset( $row['object_id'] ) && 10 === (int) $row['object_id'] ) {
		$still_in_folder = true;
		break;
	}
}
modula_bound_catalog_assert( $still_in_folder, 'exclusion does not unassign the file from the media folder' );
modula_bound_catalog_assert( null !== get_post( 10 ), 'exclusion does not delete the attachment' );
modula_bound_catalog_assert(
	array() === $GLOBALS['modula_test_deleted_attachments'],
	'exclusion does not call wp_delete_attachment'
);

// --- Attachment text is canonical on the attachment ---
$GLOBALS['modula_test_posts'][20]['post_title']                   = 'Shared title';
$GLOBALS['modula_test_posts'][20]['post_content']                 = 'Shared caption body';
$GLOBALS['modula_test_post_meta'][20]['_wp_attachment_image_alt'] = 'Shared alt';

$gallery_b = \Modula\Bound_Gallery\Bound_Gallery::create_from_media_folder( (int) $parent['id'] );
modula_bound_catalog_assert( is_int( $gallery_b ) && $gallery_b > 0, 'second bound gallery created from the same folder' );

$stale_a = get_post_meta( $gallery_id, 'modula-images', true );
foreach ( $stale_a as $i => $row ) {
	if ( isset( $row['id'] ) && 20 === (int) $row['id'] ) {
		$stale_a[ $i ]['title']       = 'Stale gallery A title';
		$stale_a[ $i ]['alt']         = 'Stale gallery A alt';
		$stale_a[ $i ]['description'] = 'Stale gallery A description';
	}
}
update_post_meta( $gallery_id, 'modula-images', $stale_a );

$from_a = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog( $gallery_id, $stale_a );
$from_b = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog(
	$gallery_b,
	get_post_meta( $gallery_b, 'modula-images', true )
);

$row_a20 = null;
$row_b20 = null;
foreach ( $from_a as $row ) {
	if ( isset( $row['id'] ) && 20 === (int) $row['id'] ) {
		$row_a20 = $row;
	}
}
foreach ( $from_b as $row ) {
	if ( isset( $row['id'] ) && 20 === (int) $row['id'] ) {
		$row_b20 = $row;
	}
}
modula_bound_catalog_assert( is_array( $row_a20 ) && is_array( $row_b20 ), 'both bound galleries still list attachment 20' );
modula_bound_catalog_assert(
	is_array( $row_a20 ) && 'Shared title' === $row_a20['title'] && 'Shared alt' === $row_a20['alt'] && 'Shared caption body' === $row_a20['description'],
	'first bound gallery reads attachment text, not the modula-images cache'
);
modula_bound_catalog_assert(
	is_array( $row_b20 ) && 'Shared title' === $row_b20['title'] && 'Shared alt' === $row_b20['alt'] && 'Shared caption body' === $row_b20['description'],
	'second bound gallery shows the same attachment text'
);

// --- Gallery-local chrome stays per gallery (order, spans, links, content blocks) ---
$content_block = array(
	'id'         => 'block-1',
	'itemKind'   => 'content_block',
	'embeddedId' => 'block-1',
	'title'      => 'Only on gallery A',
);
$chrome_a      = array(
	array(
		'id'      => 20,
		'title'   => 'ignored',
		'width'   => 4,
		'height'  => 3,
		'link'    => 'https://example.test/a',
		'halign'  => 'left',
		'filters' => 'red',
	),
	$content_block,
	array(
		'id'     => 40,
		'title'  => 'ignored',
		'width'  => 2,
		'height' => 2,
		'link'   => '',
	),
);
update_post_meta( $gallery_id, 'modula-images', $chrome_a );
$local_a = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog( $gallery_id, $chrome_a );

modula_bound_catalog_assert(
	isset( $local_a[0]['id'], $local_a[1]['itemKind'], $local_a[2]['id'] )
		&& 20 === (int) $local_a[0]['id']
		&& 'content_block' === $local_a[1]['itemKind']
		&& 40 === (int) $local_a[2]['id'],
	'gallery A keeps reorder, content block, and remaining tiles'
);
modula_bound_catalog_assert(
	4 === (int) $local_a[0]['width']
		&& 3 === (int) $local_a[0]['height']
		&& 'https://example.test/a' === $local_a[0]['link']
		&& 'left' === $local_a[0]['halign']
		&& 'red' === $local_a[0]['filters'],
	'gallery A keeps spans, link, focus, and filters on the gallery row'
);

$local_b     = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog(
	$gallery_b,
	get_post_meta( $gallery_b, 'modula-images', true )
);
$b_ids       = modula_bound_catalog_tile_ids( $local_b );
$b_has_block = false;
foreach ( $local_b as $row ) {
	if ( is_array( $row ) && isset( $row['itemKind'] ) && 'content_block' === $row['itemKind'] ) {
		$b_has_block = true;
	}
}
modula_bound_catalog_assert(
	array( 10, 20, 40 ) === $b_ids && ! $b_has_block,
	'gallery B keeps source order and does not inherit gallery A content blocks or reorder'
);
modula_bound_catalog_assert(
	isset( $local_b[0]['width'] ) && 2 === (int) $local_b[0]['width'],
	'gallery B does not inherit gallery A spans'
);

// --- Classic / unbound galleries unchanged ---
$classic_id = wp_insert_post(
	array(
		'post_type'   => 'modula-gallery',
		'post_status' => 'publish',
		'post_title'  => 'Classic',
	)
);
update_post_meta(
	$classic_id,
	'modula-images',
	array(
		array(
			'id'    => 10,
			'title' => 'Classic cached title',
		),
	)
);
$classic_derived = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog(
	$classic_id,
	get_post_meta( $classic_id, 'modula-images', true )
);
modula_bound_catalog_assert(
	array( 10 ) === modula_bound_catalog_tile_ids( $classic_derived ),
	'classic gallery does not append bind-target members'
);
modula_bound_catalog_assert(
	'Classic cached title' === $classic_derived[0]['title'],
	'classic gallery keeps per-gallery cached title'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
