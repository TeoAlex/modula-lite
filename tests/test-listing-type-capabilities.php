<?php
/**
 * CLI tests: the listing and the duplicator check each post type's own caps.
 *
 * With Pro Roles, galleries use gallery caps (edit_galleries…) and albums use
 * album caps (edit_albums…). The stubs model that: no user here holds a post or
 * page cap unless a case grants it.
 *
 * Seams: Content_Page_Controller::listable_post_types(), check_list_access(),
 * get_listing(); Content_Page_Admin::register_menu(), redirect_cpt_list(),
 * render_page(); the duplicator's create and admin-action functions.
 *
 * php tests/test-listing-type-capabilities.php
 *
 * @package Modula
 */

use Modula\V2\Admin\Content_Page_Admin;
use Modula\V2\Rest\Content_Page_Controller;

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_type_caps_test_assert( $ok, $msg ) {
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
if ( ! defined( 'MINUTE_IN_SECONDS' ) ) {
	define( 'MINUTE_IN_SECONDS', 60 );
}

/**
 * Thrown by the wp_die / redirect stubs in place of exiting.
 */
class Modula_Type_Caps_Test_Halt extends Exception {
	/** @var array<string, mixed> */
	public $args;

	/**
	 * @param string               $message Reason.
	 * @param array<string, mixed> $args    Call details.
	 */
	public function __construct( $message, $args = array() ) {
		parent::__construct( $message );
		$this->args = $args;
	}
}

/**
 * Minimal WP_Error for the CLI.
 */
class WP_Error {
	/** @var string */
	public $code;
	/** @var array */
	public $data;

	/**
	 * @param string $code    Code.
	 * @param string $message Message.
	 * @param array  $data    Data.
	 */
	public function __construct( $code, $message = '', $data = array() ) {
		$this->code = $code;
		$this->data = $data;
	}
}

/**
 * WP_Query stub that records its arguments and finds nothing.
 */
class WP_Query {
	/** @var array<string, mixed>|null */
	public static $last_args = null;
	/** @var array */
	public $posts = array();
	/** @var int */
	public $found_posts = 0;
	/** @var int */
	public $max_num_pages = 0;

	/**
	 * @param array<string, mixed> $args Query args.
	 */
	public function __construct( $args ) {
		self::$last_args = $args;
	}
}

/**
 * REST request stub.
 */
class Modula_Type_Caps_Test_Request {
	/** @var array<string, mixed> */
	private $params;

	/**
	 * @param array<string, mixed> $params Params.
	 */
	public function __construct( $params ) {
		$this->params = $params;
	}

	/**
	 * @param string $key Param.
	 * @return mixed
	 */
	public function get_param( $key ) {
		return isset( $this->params[ $key ] ) ? $this->params[ $key ] : null;
	}
}

/**
 * Builds a post type object whose caps use the type's own plural.
 *
 * @param string $plural Plural, e.g. galleries.
 * @return object
 */
function modula_type_caps_test_type( $plural ) {
	return (object) array(
		'cap' => (object) array(
			'edit_posts'        => "edit_{$plural}",
			'create_posts'      => "edit_{$plural}",
			'publish_posts'     => "publish_{$plural}",
			'edit_others_posts' => "edit_others_{$plural}",
		),
	);
}

$GLOBALS['modula_type_caps_test'] = array();

/**
 * Resets the site and user state for one case.
 *
 * @param string[] $caps          Primitive caps the user holds.
 * @param bool     $albums        Whether modula-album is registered.
 * @param int[]    $editable_ids  Post IDs that pass edit_post.
 * @return void
 */
function modula_type_caps_test_reset( $caps, $albums = true, $editable_ids = array() ) {
	$types = array( 'modula-gallery' => modula_type_caps_test_type( 'galleries' ) );
	if ( $albums ) {
		$types['modula-album'] = modula_type_caps_test_type( 'albums' );
	}
	$GLOBALS['modula_type_caps_test'] = array(
		'types'        => $types,
		'caps'         => array_fill_keys( $caps, true ),
		'editable_ids' => $editable_ids,
		'transients'   => array(),
		'counts'       => array(
			'modula-gallery' => (object) array(
				'publish' => 3,
				'draft'   => 1,
			),
			'modula-album'   => (object) array(
				'publish' => 2,
				'private' => 4,
			),
		),
		'submenu_cap'  => null,
		'inserted'     => null,
	);

	WP_Query::$last_args = null;
}

/**
 * @param string $post_type Post type.
 * @return object|null
 */
function get_post_type_object( $post_type ) {
	return $GLOBALS['modula_type_caps_test']['types'][ $post_type ] ?? null;
}

/**
 * @param string $post_type Post type.
 * @return bool
 */
function post_type_exists( $post_type ) {
	return null !== get_post_type_object( $post_type );
}

/**
 * @param string $cap  Capability.
 * @param mixed  ...$args Object ID for meta caps.
 * @return bool
 */
function current_user_can( $cap, ...$args ) {
	if ( 'edit_post' === $cap ) {
		return in_array( (int) $args[0], $GLOBALS['modula_type_caps_test']['editable_ids'], true );
	}
	return isset( $GLOBALS['modula_type_caps_test']['caps'][ $cap ] );
}

/**
 * @param string $post_type Post type.
 * @return object
 */
function wp_count_posts( $post_type ) {
	return $GLOBALS['modula_type_caps_test']['counts'][ $post_type ];
}

/**
 * @return array
 */
function get_posts() {
	return array();
}

/**
 * @param string $key Transient.
 * @return mixed
 */
function get_transient( $key ) {
	return $GLOBALS['modula_type_caps_test']['transients'][ $key ] ?? false;
}

/**
 * @param string $key   Transient.
 * @param mixed  $value Value.
 * @return bool
 */
function set_transient( $key, $value ) {
	$GLOBALS['modula_type_caps_test']['transients'][ $key ] = $value;
	return true;
}

/**
 * @param mixed $value Value.
 * @return mixed
 */
function rest_ensure_response( $value ) {
	return $value;
}

/**
 * @param mixed $value Value.
 * @return bool
 */
function rest_sanitize_boolean( $value ) {
	return (bool) $value;
}

/**
 * @param string $text Text.
 * @return string
 */
function __( $text ) {
	return $text;
}

/**
 * @param string $text Text.
 * @return string
 */
function esc_html__( $text ) {
	return $text;
}

/**
 * @param string $path Path.
 * @return string
 */
function admin_url( $path = '' ) {
	return 'https://example.test/wp-admin/' . $path;
}

/**
 * @param string $key Key.
 * @return string
 */
function sanitize_key( $key ) {
	return strtolower( preg_replace( '/[^a-z0-9_\-]/i', '', $key ) );
}

/**
 * @param mixed $value Value.
 * @return mixed
 */
function wp_unslash( $value ) {
	return $value;
}

/**
 * Records the submenu capability.
 *
 * @param string $parent_slug Parent slug.
 * @param string $page_title  Title.
 * @param string $menu_title  Menu title.
 * @param string $capability  Capability.
 * @return string
 */
function add_submenu_page( $parent_slug, $page_title, $menu_title, $capability ) {
	$GLOBALS['modula_type_caps_test']['submenu_cap'] = $capability;
	return 'hook';
}

/**
 * @param string $location URL.
 * @throws Modula_Type_Caps_Test_Halt Always.
 */
function wp_safe_redirect( $location ) {
	throw new Modula_Type_Caps_Test_Halt( 'redirect', array( 'location' => $location ) );
}

/**
 * @param string $message Message.
 * @param string $title   Title.
 * @param array  $args    Args.
 * @throws Modula_Type_Caps_Test_Halt Always.
 */
function wp_die( $message = '', $title = '', $args = array() ) {
	throw new Modula_Type_Caps_Test_Halt( 'die', array( 'response' => $args['response'] ?? null ) );
}

/**
 * @param mixed $value Value.
 * @return int
 */
function absint( $value ) {
	return abs( (int) $value );
}

/**
 * @return int
 */
function check_admin_referer() {
	return 1;
}

/**
 * @param int $id Post ID.
 * @return WP_Post|object|null
 */
function get_post( $id ) {
	return $GLOBALS['modula_type_caps_test']['posts'][ $id ] ?? null;
}

/**
 * @return object
 */
function wp_get_current_user() {
	return (object) array( 'ID' => 7 );
}

/**
 * @param mixed $value Value.
 * @return mixed
 */
function wp_slash( $value ) {
	return $value;
}

/**
 * Records the inserted post.
 *
 * @param array $postarr Post data.
 * @return int
 */
function wp_insert_post( $postarr ) {
	$GLOBALS['modula_type_caps_test']['inserted'] = $postarr;
	return 99;
}

/**
 * @param mixed $thing Value.
 * @return bool
 */
function is_wp_error( $thing ) {
	return $thing instanceof WP_Error;
}

/**
 * @return void
 */
function do_action() {}

/**
 * @return bool
 */
function add_filter() {
	return true;
}

/**
 * @return bool
 */
function remove_filter() {
	return true;
}

/**
 * @return bool
 */
function delete_post_meta() {
	return true;
}

/**
 * @return bool
 */
function add_post_meta() {
	return true;
}

require dirname( __DIR__ ) . '/includes/v2/rest/class-content-page-controller.php';
require dirname( __DIR__ ) . '/includes/v2/admin/class-content-page-admin.php';
require dirname( __DIR__ ) . '/includes/features/duplicator/modula-duplicator-functions.php';

/**
 * Runs a callable that ends in wp_die or a redirect.
 *
 * @param callable $run Code under test.
 * @return Modula_Type_Caps_Test_Halt|null The halt, or null when it returned.
 */
function modula_type_caps_test_halt( $run ) {
	try {
		$run();
	} catch ( Modula_Type_Caps_Test_Halt $halt ) {
		return $halt;
	}
	return null;
}

$gallery_caps = array( 'edit_galleries', 'publish_galleries', 'edit_others_galleries' );
$album_caps   = array( 'edit_albums', 'publish_albums', 'edit_others_albums' );

// Listable types follow each type's own edit cap.
modula_type_caps_test_reset( array_merge( $gallery_caps, $album_caps ) );
modula_type_caps_test_assert( array( 'modula-gallery', 'modula-album' ) === Content_Page_Controller::listable_post_types(), 'gallery and album editor lists both types' );
modula_type_caps_test_reset( $album_caps );
modula_type_caps_test_assert( array( 'modula-album' ) === Content_Page_Controller::listable_post_types(), 'album-only role lists albums only' );
modula_type_caps_test_reset( $gallery_caps );
modula_type_caps_test_assert( array( 'modula-gallery' ) === Content_Page_Controller::listable_post_types(), 'gallery-only role lists galleries only' );
modula_type_caps_test_reset( array( 'edit_posts', 'edit_pages' ) );
modula_type_caps_test_assert( array() === Content_Page_Controller::listable_post_types(), 'post and page editor without type caps lists nothing' );
modula_type_caps_test_reset( $album_caps, false );
modula_type_caps_test_assert( array() === Content_Page_Controller::listable_post_types(), 'album caps list nothing while albums are not registered' );

// REST gate.
modula_type_caps_test_reset( array( 'edit_posts' ) );
$denied = Content_Page_Controller::check_list_access( null );
modula_type_caps_test_assert( $denied instanceof WP_Error && 403 === $denied->data['status'], 'REST listing refuses a user who can edit neither type (403)' );
modula_type_caps_test_reset( $album_caps );
modula_type_caps_test_assert( true === Content_Page_Controller::check_list_access( null ), 'REST listing admits an album-only role' );

// Rows: the query asks only for types the user can edit.
modula_type_caps_test_reset( $gallery_caps );
$listing = Content_Page_Controller::get_listing( new Modula_Type_Caps_Test_Request( array() ) );
modula_type_caps_test_assert( array( 'modula-gallery' ) === WP_Query::$last_args['post_type'], 'mixed listing for a gallery-only role queries galleries only' );
modula_type_caps_test_assert( 4 === $listing['totals']['rows'], 'header totals for a gallery-only role count galleries only' );
modula_type_caps_test_assert( 3 === $listing['statusCounts']['publish'] && 0 === $listing['statusCounts']['private'], 'status counts for a gallery-only role skip album statuses' );

WP_Query::$last_args = null;

$albums_only = Content_Page_Controller::get_listing( new Modula_Type_Caps_Test_Request( array( 'type' => 'album' ) ) );
// Only the Proofing tab count (galleries) may run.
$queried_albums = null !== WP_Query::$last_args && in_array( 'modula-album', (array) WP_Query::$last_args['post_type'], true );
modula_type_caps_test_assert( ! $queried_albums && array() === $albums_only['rows'], 'album filter for a gallery-only role returns no rows without querying albums' );
modula_type_caps_test_assert( 0 === $albums_only['sectionCounts']['albums'] && 4 === $albums_only['sectionCounts']['galleries'], 'section counts for a gallery-only role count no albums' );

modula_type_caps_test_reset( $album_caps );
$listing = Content_Page_Controller::get_listing( new Modula_Type_Caps_Test_Request( array() ) );
modula_type_caps_test_assert( array( 'modula-album' ) === WP_Query::$last_args['post_type'], 'mixed listing for an album-only role queries albums only' );
modula_type_caps_test_assert( 6 === $listing['totals']['rows'] && 4 === $listing['statusCounts']['private'], 'totals and status counts for an album-only role count albums only' );

modula_type_caps_test_reset( array_merge( $gallery_caps, $album_caps ) );
$GLOBALS['modula_type_caps_test']['transients']['modula_v2_listing_totals'] = array(
	'rows'  => 50,
	'items' => 9,
);
$listing = Content_Page_Controller::get_listing( new Modula_Type_Caps_Test_Request( array() ) );
modula_type_caps_test_assert( array( 'modula-gallery', 'modula-album' ) === WP_Query::$last_args['post_type'], 'mixed listing for a role with both caps queries both types' );
modula_type_caps_test_assert( 10 === $listing['totals']['rows'], 'a flat totals cache from before per-type caching is rebuilt' );

// Admin entry points.
modula_type_caps_test_reset( $album_caps );
Content_Page_Admin::register_menu();
modula_type_caps_test_assert( 'edit_albums' === $GLOBALS['modula_type_caps_test']['submenu_cap'], 'listing submenu opens for an album-only role on edit_albums' );
modula_type_caps_test_reset( array( 'edit_posts' ) );
Content_Page_Admin::register_menu();
modula_type_caps_test_assert( 'edit_galleries' === $GLOBALS['modula_type_caps_test']['submenu_cap'], 'listing submenu stays closed on edit_galleries for a user with neither type' );

modula_type_caps_test_reset( $album_caps );
$_GET = array( 'post_type' => 'modula-album' );
$halt = modula_type_caps_test_halt( array( Content_Page_Admin::class, 'redirect_cpt_list' ) );
modula_type_caps_test_assert( $halt && 'redirect' === $halt->getMessage(), 'album CPT list redirects an album-only role to the listing' );
$_GET = array( 'post_type' => 'modula-gallery' );
modula_type_caps_test_assert( null === modula_type_caps_test_halt( array( Content_Page_Admin::class, 'redirect_cpt_list' ) ), 'gallery CPT list does not redirect an album-only role' );
$_GET = array();

ob_start();
$halt      = modula_type_caps_test_halt( array( Content_Page_Admin::class, 'render_page' ) );
$page_html = ob_get_clean();
modula_type_caps_test_assert( null === $halt && false !== strpos( $page_html, 'modula-gallery-listing-root' ), 'listing page renders for an album-only role' );
modula_type_caps_test_reset( array( 'edit_posts' ) );
$halt = modula_type_caps_test_halt( array( Content_Page_Admin::class, 'render_page' ) );
modula_type_caps_test_assert( $halt && 'die' === $halt->getMessage(), 'listing page dies for a user who can edit neither type' );

// Duplicator: status and author follow the source type's caps.
$album = (object) array(
	'ID'                    => 5,
	'post_type'             => 'modula-album',
	'post_status'           => 'publish',
	'post_author'           => 3,
	'post_title'            => 'Trips',
	'menu_order'            => 0,
	'comment_status'        => 'closed',
	'ping_status'           => 'closed',
	'post_content'          => '',
	'post_content_filtered' => '',
	'post_excerpt'          => '',
	'post_mime_type'        => '',
	'post_parent'           => 0,
	'post_password'         => '',
	'post_name'             => 'trips',
);

modula_type_caps_test_reset( $album_caps );
modula_duplicate_gallery_create_duplicate( $album );
$inserted = $GLOBALS['modula_type_caps_test']['inserted'];
modula_type_caps_test_assert( 'publish' === $inserted['post_status'], 'album copy stays published with publish_albums and no publish_pages' );
modula_type_caps_test_assert( 3 === $inserted['post_author'], 'album copy keeps the source author with edit_others_albums' );

modula_type_caps_test_reset( array( 'edit_albums', 'publish_pages', 'edit_others_pages' ) );
modula_duplicate_gallery_create_duplicate( $album );
$inserted = $GLOBALS['modula_type_caps_test']['inserted'];
modula_type_caps_test_assert( 'pending' === $inserted['post_status'], 'album copy goes pending without publish_albums, even with publish_pages' );
modula_type_caps_test_assert( 7 === $inserted['post_author'], 'album copy belongs to the current user without edit_others_albums' );

$gallery = clone $album;

$gallery->ID        = 6;
$gallery->post_type = 'modula-gallery';
modula_type_caps_test_reset( array( 'edit_galleries', 'publish_posts' ) );
modula_duplicate_gallery_create_duplicate( $gallery );
modula_type_caps_test_assert( 'pending' === $GLOBALS['modula_type_caps_test']['inserted']['post_status'], 'gallery copy goes pending without publish_galleries, even with publish_posts' );

// Duplicator admin action: source edit and type create caps.
$run_action = static function () {
	$_GET = array( 'post' => '5' );
	return modula_type_caps_test_halt( 'modula_duplicate_gallery_save_as_new_post' );
};

modula_type_caps_test_reset( $album_caps );
$GLOBALS['modula_type_caps_test']['posts'] = array( 5 => $album );

$halt = $run_action();
modula_type_caps_test_assert( $halt && 'die' === $halt->getMessage() && 403 === $halt->args['response'], 'admin-action duplicate refuses without edit_post on the source (403)' );
modula_type_caps_test_assert( null === $GLOBALS['modula_type_caps_test']['inserted'], 'refused admin-action duplicate inserts nothing' );

modula_type_caps_test_reset( array( 'edit_posts' ), true, array( 5 ) );
$GLOBALS['modula_type_caps_test']['posts'] = array( 5 => $album );

$halt = $run_action();
modula_type_caps_test_assert( $halt && 403 === $halt->args['response'] && null === $GLOBALS['modula_type_caps_test']['inserted'], 'admin-action duplicate refuses without the album create cap (403)' );
$_GET = array();

echo $failures ? "\n{$failures} failure(s)\n" : "\nAll passed\n";
exit( $failures ? 1 : 0 );
