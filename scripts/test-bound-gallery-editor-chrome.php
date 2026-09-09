<?php
/**
 * CLI seam tests: bound gallery editor chrome (hide/exclusion bulk, bind summary, Restore).
 *
 * php scripts/test-bound-gallery-editor-chrome.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_bound_chrome_assert( $ok, $msg ) {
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
function modula_bound_chrome_tile_ids( $rows ) {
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
$GLOBALS['modula_test_filters']             = array();
$GLOBALS['modula_test_deleted_attachments'] = array();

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

if ( ! function_exists( 'add_filter' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @return true
	 */
	function add_filter( $hook, $callback, $priority = 10 ) {
		$GLOBALS['modula_test_filters'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		return true;
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook    Hook.
	 * @param mixed  $value   Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		$args = func_get_args();
		array_shift( $args );
		$out = $value;
		foreach ( $GLOBALS['modula_test_filters'] as $entry ) {
			if ( $entry['hook'] !== $hook ) {
				continue;
			}
			$out = call_user_func_array( $entry['callback'], $args );
			$args[0] = $out;
		}
		return $out;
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

if ( ! function_exists( 'delete_post_meta' ) ) {
	/**
	 * @param int    $post_id Post ID.
	 * @param string $key     Meta key.
	 * @return bool
	 */
	function delete_post_meta( $post_id, $key ) {
		$post_id = (int) $post_id;
		unset( $GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] );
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

if ( ! function_exists( 'admin_url' ) ) {
	/**
	 * @param string $path Path.
	 * @return string
	 */
	function admin_url( $path = '' ) {
		return 'https://example.test/wp-admin/' . ltrim( (string) $path, '/' );
	}
}

if ( ! function_exists( 'add_query_arg' ) ) {
	/**
	 * @param string|array $key   Key or args.
	 * @param mixed        $value Value or url.
	 * @param string|null  $url   URL.
	 * @return string
	 */
	function add_query_arg( $key, $value = null, $url = null ) {
		if ( is_array( $key ) ) {
			$url  = (string) $value;
			$args = $key;
		} else {
			$args = array( (string) $key => $value );
			$url  = (string) $url;
		}
		$sep = false !== strpos( $url, '?' ) ? '&' : '?';
		$qs  = array();
		foreach ( $args as $k => $v ) {
			$qs[] = rawurlencode( (string) $k ) . '=' . rawurlencode( (string) $v );
		}
		return $url . $sep . implode( '&', $qs );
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
$membership_repo->assign( (int) $parent['id'], 40, 'attachment' );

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

foreach ( array( 10, 20, 40, 50 ) as $attachment_id ) {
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

$BG = \Modula\Bound_Gallery\Bound_Gallery::class;

$gallery_id = $BG::create_from_media_folder( (int) $parent['id'] );
modula_bound_chrome_assert( is_int( $gallery_id ) && $gallery_id > 0, 'bound gallery created for editor chrome tests' );

$stored = get_post_meta( $gallery_id, 'modula-images', true );
modula_bound_chrome_assert(
	array( 10, 20, 40 ) === modula_bound_chrome_tile_ids( $stored ),
	'create seeds direct folder members'
);

// --- Ticket 01: single Hide writes exclusion (remove-by-index contract) ---
$BG::exclude_attachment( $gallery_id, 10 );
modula_bound_chrome_assert(
	in_array( 10, $BG::get_exclusions( $gallery_id ), true ),
	'single Hide writes a bound-gallery exclusion'
);
$after_single = $BG::apply_derived_catalog( $gallery_id, $stored );
modula_bound_chrome_assert(
	array( 20, 40 ) === modula_bound_chrome_tile_ids( $after_single ),
	'single Hide keeps the tile out after derive'
);
$still_in_folder = false;
foreach ( $membership_service->list_objects( (int) $parent['id'], 'attachment' ) as $row ) {
	if ( isset( $row['object_id'] ) && 10 === (int) $row['object_id'] ) {
		$still_in_folder = true;
		break;
	}
}
modula_bound_chrome_assert( $still_in_folder, 'Hide does not unassign the attachment from the media folder' );
modula_bound_chrome_assert( null !== get_post( 10 ), 'Hide does not delete the attachment' );

// Clear exclusion so bulk path can be tested fresh on a second gallery.
$gallery_bulk = $BG::create_from_media_folder( (int) $parent['id'] );
modula_bound_chrome_assert( is_int( $gallery_bulk ) && $gallery_bulk > 0, 'second bound gallery for bulk exclusion parity' );
$bulk_stored  = get_post_meta( $gallery_bulk, 'modula-images', true );
$content_block = array(
	'id'         => 'block-chrome-1',
	'itemKind'   => 'content_block',
	'embeddedId' => 'block-chrome-1',
	'title'      => 'Keep me',
);
$kept_items = array(
	array(
		'id'    => 20,
		'title' => 'kept',
	),
	$content_block,
	array(
		'id'    => 40,
		'title' => 'kept',
	),
);

// Ticket 01: bulk omit of source tiles (save-merged shape) writes exclusions.
$BG::exclude_omitted_source_attachments( $gallery_bulk, $bulk_stored, $kept_items );
modula_bound_chrome_assert(
	array( 10 ) === $BG::get_exclusions( $gallery_bulk ),
	'bulk omit writes exclusions for omitted source attachment ids only'
);
$after_bulk = $BG::apply_derived_catalog( $gallery_bulk, $kept_items );
modula_bound_chrome_assert(
	array( 20, 40 ) === modula_bound_chrome_tile_ids( $after_bulk ),
	'bulk-omitted source stays out after derive'
);
$has_block = false;
foreach ( $after_bulk as $row ) {
	if ( is_array( $row ) && isset( $row['itemKind'] ) && 'content_block' === $row['itemKind'] ) {
		$has_block = true;
	}
}
modula_bound_chrome_assert( $has_block, 'gallery-local content block is not an exclusion write and remains' );

// New bind-target member still appends after hides.
$membership_repo->assign( (int) $parent['id'], 50, 'attachment' );
$after_append = $BG::apply_derived_catalog( $gallery_bulk, $kept_items );
modula_bound_chrome_assert(
	array( 20, 40, 50 ) === modula_bound_chrome_tile_ids( $after_append ),
	'new bind-target members still append after hides'
);

// Unbound gallery: omit does not write exclusions.
$unbound_id = wp_insert_post(
	array(
		'post_type'   => 'modula-gallery',
		'post_status' => 'publish',
		'post_title'  => 'Unbound Beta',
	)
);
\Modula\V2\Beta_Settings::mark_as_beta_gallery( $unbound_id );
update_post_meta(
	$unbound_id,
	'modula-images',
	array(
		array( 'id' => 10 ),
		array( 'id' => 20 ),
	)
);
$BG::exclude_omitted_source_attachments(
	$unbound_id,
	array(
		array( 'id' => 10 ),
		array( 'id' => 20 ),
	),
	array(
		array( 'id' => 20 ),
	)
);
modula_bound_chrome_assert(
	array() === $BG::get_exclusions( $unbound_id ),
	'unbound gallery omit does not write bound-gallery exclusions'
);

// --- Ticket 02: bind summary ---
$summary = $BG::get_bind_summary( $gallery_id );
modula_bound_chrome_assert( is_array( $summary ), 'bound gallery exposes a bind summary' );
modula_bound_chrome_assert( ! empty( $summary['bound'] ), 'bind summary bound=true' );
modula_bound_chrome_assert( ! empty( $summary['entitled'] ), 'bind summary entitled when Pro is present' );
modula_bound_chrome_assert(
	'media_folder' === ( $summary['targetType'] ?? '' ),
	'bind summary targetType is media_folder'
);
modula_bound_chrome_assert(
	'Weddings' === ( $summary['displayName'] ?? '' ),
	'bind summary displayName is the media folder name'
);
modula_bound_chrome_assert( empty( $summary['missing'] ), 'bind summary missing=false when folder exists' );
modula_bound_chrome_assert(
	is_string( $summary['openInMediaLibraryUrl'] ?? null )
		&& false !== strpos( (string) $summary['openInMediaLibraryUrl'], 'wpchill_folder=' . (int) $parent['id'] ),
	'bind summary Open in Media Library URL focuses the media folder'
);

$unbound_summary = $BG::get_bind_summary( $unbound_id );
modula_bound_chrome_assert( null === $unbound_summary, 'unbound Beta gallery has no bind summary' );

// Missing bind target: folder deleted, meta retained.
$missing_gallery = $BG::create_from_media_folder( (int) $parent['id'] );
update_post_meta( $missing_gallery, \Modula\Bound_Gallery\Bound_Gallery::META_TARGET_ID, '99999' );
$missing_summary = $BG::get_bind_summary( $missing_gallery );
modula_bound_chrome_assert( is_array( $missing_summary ) && ! empty( $missing_summary['missing'] ), 'missing bind target sets missing=true' );
modula_bound_chrome_assert(
	empty( $missing_summary['openInMediaLibraryUrl'] ),
	'missing bind target omits Open in Media Library URL'
);
modula_bound_chrome_assert(
	'99999' === (string) get_post_meta( $missing_gallery, \Modula\Bound_Gallery\Bound_Gallery::META_TARGET_ID, true ),
	'missing bind target does not auto-clear bind meta'
);

// Lite / not entitled: summary still exists with entitled=false.
$BG::set_entitled_override( false );
$lite_summary = $BG::get_bind_summary( $gallery_id );
modula_bound_chrome_assert( is_array( $lite_summary ) && empty( $lite_summary['entitled'] ), 'not entitled bind summary sets entitled=false' );
modula_bound_chrome_assert( empty( $lite_summary['openInMediaLibraryUrl'] ), 'not entitled omits Open in Media Library URL' );
modula_bound_chrome_assert( array() === ( $lite_summary['hiddenItems'] ?? null ), 'not entitled hides Restore list behind locked chrome' );
$BG::set_entitled_override( null );

$entitled_was = $BG::is_entitled();
modula_bound_chrome_assert( $entitled_was, 'harness starts entitled' );
// get_bind_summary reads is_entitled(); test via filter on editor config instead of undefining constant.
$host_config = apply_filters(
	'modula_settings_editor_config',
	array(
		'galleryId' => $gallery_id,
		'isPro'     => true,
	),
	$gallery_id
);
modula_bound_chrome_assert(
	isset( $host_config['boundGallery'] ) && is_array( $host_config['boundGallery'] ),
	'editor bootstrap receives boundGallery bind summary from host filter'
);
modula_bound_chrome_assert(
	! empty( $host_config['boundGallery']['bound'] ),
	'editor bootstrap boundGallery.bound is true for a bound gallery'
);

$unbound_config = apply_filters(
	'modula_settings_editor_config',
	array(
		'galleryId' => $unbound_id,
		'isPro'     => true,
	),
	$unbound_id
);
modula_bound_chrome_assert(
	! array_key_exists( 'boundGallery', $unbound_config )
		|| null === $unbound_config['boundGallery'],
	'editor bootstrap omits live boundGallery for unbound galleries'
);

// --- Ticket 03: hidden-from-gallery list + Restore ---
$hidden = $BG::get_hidden_from_gallery_items( $gallery_id );
modula_bound_chrome_assert( is_array( $hidden ) && 1 === count( $hidden ), 'hidden-from-gallery list has the excluded attachment' );
modula_bound_chrome_assert(
	10 === (int) ( $hidden[0]['id'] ?? 0 )
		&& 'Attachment 10' === ( $hidden[0]['title'] ?? '' ),
	'hidden row identity includes attachment id and title'
);

$empty_hidden = $BG::get_hidden_from_gallery_items( $gallery_bulk );
// gallery_bulk has exclusion 10 from bulk test.
modula_bound_chrome_assert( is_array( $empty_hidden ), 'hidden list is always an array' );

$gallery_restore = $BG::create_from_media_folder( (int) $parent['id'] );
$BG::exclude_attachment( $gallery_restore, 20 );
modula_bound_chrome_assert(
	in_array( 20, $BG::get_exclusions( $gallery_restore ), true ),
	'Restore setup: attachment 20 is excluded'
);
$BG::restore_attachment( $gallery_restore, 20 );
modula_bound_chrome_assert(
	! in_array( 20, $BG::get_exclusions( $gallery_restore ), true ),
	'Restore clears that exclusion only'
);
$restored_catalog = $BG::apply_derived_catalog(
	$gallery_restore,
	get_post_meta( $gallery_restore, 'modula-images', true )
);
modula_bound_chrome_assert(
	in_array( 20, modula_bound_chrome_tile_ids( $restored_catalog ), true ),
	'after Restore a still-present bind-target member reappears on derive'
);

// Restore does not affect a sibling bound gallery's exclusions.
modula_bound_chrome_assert(
	in_array( 10, $BG::get_exclusions( $gallery_id ), true ),
	'Restore on one gallery does not clear another gallery exclusions'
);

// Departed member: restore clears exclusion but derive keeps it absent.
$BG::exclude_attachment( $gallery_restore, 40 );
$membership_service->unassign(
	array(
		'object_id'   => 40,
		'object_type' => 'attachment',
	)
);
$BG::restore_attachment( $gallery_restore, 40 );
$departed = $BG::apply_derived_catalog(
	$gallery_restore,
	get_post_meta( $gallery_restore, 'modula-images', true )
);
modula_bound_chrome_assert(
	! in_array( 40, modula_bound_chrome_tile_ids( $departed ), true ),
	'Restore of a departed bind-target member stays absent on derive'
);

// Empty exclusions: empty list.
$gallery_empty = $BG::create_from_media_folder( (int) $parent['id'] );
modula_bound_chrome_assert(
	array() === $BG::get_hidden_from_gallery_items( $gallery_empty ),
	'empty exclusions yield an empty hidden-from-gallery list'
);

echo $failures > 0 ? "\n{$failures} failure(s)\n" : "\nAll bound gallery editor chrome seam tests passed.\n";
exit( $failures > 0 ? 1 : 0 );
