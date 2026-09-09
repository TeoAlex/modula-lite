<?php
/**
 * CLI seam tests: bind a Beta gallery to a remote prefix (ticket 03).
 *
 * php scripts/test-bound-gallery-bind-remote-prefix.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_bound_prefix_assert( $ok, $msg ) {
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
function modula_bound_prefix_tile_ids( $rows ) {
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

/**
 * @return int
 */
function modula_bound_prefix_gallery_count() {
	$count = 0;
	foreach ( $GLOBALS['modula_test_posts'] as $post ) {
		if ( isset( $post['post_type'] ) && 'modula-gallery' === $post['post_type'] ) {
			++$count;
		}
	}
	return $count;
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

$GLOBALS['modula_test_posts']               = array();
$GLOBALS['modula_test_post_meta']           = array();
$GLOBALS['modula_test_next_post']           = 100;
$GLOBALS['modula_test_actions']             = array();
$GLOBALS['modula_test_attachment_inserts']  = 0;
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

if ( ! function_exists( 'wp_generate_uuid4' ) ) {
	/**
	 * @return string
	 */
	function wp_generate_uuid4() {
		return '33333333-3333-4333-8333-333333333333';
	}
}

if ( ! function_exists( 'wp_check_filetype' ) ) {
	/**
	 * @param string $filename Filename.
	 * @return array
	 */
	function wp_check_filetype( $filename ) {
		$filename = strtolower( (string) $filename );
		if ( preg_match( '/\.jpe?g$/', $filename ) ) {
			return array(
				'ext'  => 'jpg',
				'type' => 'image/jpeg',
			);
		}
		if ( preg_match( '/\.png$/', $filename ) ) {
			return array(
				'ext'  => 'png',
				'type' => 'image/png',
			);
		}
		return array(
			'ext'  => false,
			'type' => false,
		);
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

if ( ! function_exists( 'wp_insert_attachment' ) ) {
	/**
	 * @param array $args Args.
	 * @return int
	 */
	function wp_insert_attachment( $args ) {
		++$GLOBALS['modula_test_attachment_inserts'];
		$id                                  = $GLOBALS['modula_test_next_post']++;
		$GLOBALS['modula_test_posts'][ $id ] = array_merge(
			array(
				'ID'           => $id,
				'post_type'    => 'attachment',
				'post_status'  => 'inherit',
				'post_title'   => '',
				'post_content' => '',
				'post_excerpt' => '',
			),
			$args,
			array(
				'ID'        => $id,
				'post_type' => 'attachment',
			)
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

if ( ! function_exists( 'get_posts' ) ) {
	/**
	 * @param array $args Query args.
	 * @return array
	 */
	function get_posts( $args = array() ) {
		$post_type = isset( $args['post_type'] ) ? (string) $args['post_type'] : 'post';
		$fields    = isset( $args['fields'] ) ? (string) $args['fields'] : 'all';
		$limit     = isset( $args['posts_per_page'] ) ? (int) $args['posts_per_page'] : -1;
		$meta      = isset( $args['meta_query'] ) && is_array( $args['meta_query'] ) ? $args['meta_query'] : array();
		$ids       = array();

		foreach ( $GLOBALS['modula_test_posts'] as $id => $post ) {
			if ( ! isset( $post['post_type'] ) || $post['post_type'] !== $post_type ) {
				continue;
			}

			$matches = true;
			foreach ( $meta as $clause_key => $clause ) {
				if ( 'relation' === $clause_key || ! is_array( $clause ) ) {
					continue;
				}
				$key    = isset( $clause['key'] ) ? (string) $clause['key'] : '';
				$wanted = isset( $clause['value'] ) ? (string) $clause['value'] : '';
				$actual = isset( $GLOBALS['modula_test_post_meta'][ $id ][ $key ] )
					? (string) $GLOBALS['modula_test_post_meta'][ $id ][ $key ]
					: '';
				if ( $actual !== $wanted ) {
					$matches = false;
					break;
				}
			}

			if ( $matches ) {
				$ids[] = (int) $id;
			}
		}

		if ( $limit > 0 ) {
			$ids = array_slice( $ids, 0, $limit );
		}

		return 'ids' === $fields ? $ids : $ids;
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

		/**
		 * @return string
		 */
		public function get_error_message() {
			return $this->message;
		}

		/**
		 * @return mixed
		 */
		public function get_error_data() {
			return $this->data;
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

use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Provider_Map_Repository;
use WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter;
use WPChill\Folders\Storage\Ingest_Service;

$ref  = new ReflectionClass( \WPChill\Folders\Plugin::class );
$prop = $ref->getProperty( 'instance' );
$prop->setAccessible( true );
$prop->setValue( null, null );

wpchill_folders_init(
	array(
		'text_domain'  => 'modula-best-grid-gallery',
		'capability'   => 'upload_files',
		'asset_url'    => MODULA_URL . 'wpchill-folders/build/',
		'asset_path'   => MODULA_PATH . 'wpchill-folders/build/',
		'object_types' => array( 'attachment' ),
		'storage'      => true,
	)
);

$connections = new Connection_Service( new In_Memory_Connection_Repository() );
Connections_Controller::set_service( $connections );

$created = $connections->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
modula_bound_prefix_assert( is_array( $created ) && ! empty( $created['id'] ), 'storage connection exists for prefix bind' );
$connection_id = $created['id'];

$prefix_children = array(
	''                 => array(
		array(
			'key'      => 'vacation/',
			'name'     => 'vacation',
			'kind'     => 'prefix',
			'ingested' => false,
		),
	),
	'vacation/'        => array(
		array(
			'key'      => 'vacation/beach.jpg',
			'name'     => 'beach.jpg',
			'kind'     => 'object',
			'ingested' => false,
		),
		array(
			'key'      => 'vacation/pier.jpg',
			'name'     => 'pier.jpg',
			'kind'     => 'object',
			'ingested' => false,
		),
		array(
			'key'      => 'vacation/nested/',
			'name'     => 'nested',
			'kind'     => 'prefix',
			'ingested' => false,
		),
	),
	'vacation/nested/' => array(
		array(
			'key'      => 'vacation/nested/hidden.jpg',
			'name'     => 'hidden.jpg',
			'kind'     => 'object',
			'ingested' => false,
		),
	),
);

wpchill_folders_register_source_group(
	$connection_id,
	'Photos',
	new In_Memory_Source_Group_List_Adapter( $prefix_children )
);

$maps   = new In_Memory_Provider_Map_Repository();
$ingest = new Ingest_Service( $connections, $maps );
Source_Groups_Controller::set_ingest_service( $ingest );
Source_Groups_Controller::set_provider_maps( $maps );

require MODULA_PATH . 'includes/bound-gallery/bootstrap.php';

class Modula_Bound_Prefix_Test_Request {
	/**
	 * @var array
	 */
	private $params;

	/**
	 * @param array $params Params.
	 */
	public function __construct( array $params = array() ) {
		$this->params = $params;
	}

	/**
	 * @param string $key Key.
	 * @return mixed
	 */
	public function get_param( $key ) {
		return array_key_exists( $key, $this->params ) ? $this->params[ $key ] : null;
	}
}

modula_bound_prefix_assert(
	class_exists( '\\Modula\\Bound_Gallery\\Host', false )
		&& class_exists( '\\Modula\\Bound_Gallery\\Bound_Gallery', false ),
	'bound gallery host code is loadable from includes/bound-gallery'
);

// --- Browse never-ingested prefix: no gallery ---
$before_browse_galleries   = modula_bound_prefix_gallery_count();
$before_browse_attachments = $GLOBALS['modula_test_attachment_inserts'];
$listed                    = Source_Groups_Controller::get_children_payload(
	new Modula_Bound_Prefix_Test_Request(
		array(
			'id'         => $connection_id,
			'parent_key' => 'vacation/',
		)
	)
);
modula_bound_prefix_assert( is_array( $listed ) && isset( $listed['children'] ), 'browsing a remote prefix lists children' );
modula_bound_prefix_assert(
	$before_browse_galleries === modula_bound_prefix_gallery_count(),
	'browsing a never-ingested prefix does not create a gallery'
);
modula_bound_prefix_assert(
	$before_browse_attachments === $GLOBALS['modula_test_attachment_inserts'],
	'browsing a remote prefix does not ingest keys'
);

// --- Lite: no CPT ---
if ( defined( 'MODULA_PRO_VERSION' ) ) {
	modula_bound_prefix_assert( false, 'test harness must not define MODULA_PRO_VERSION yet' );
} else {
	modula_bound_prefix_assert( true, 'Lite harness has no MODULA_PRO_VERSION' );
}

$lite_result = \Modula\Bound_Gallery\Bound_Gallery::create_from_remote_prefix( $connection_id, 'vacation/' );
modula_bound_prefix_assert( is_wp_error( $lite_result ), 'Lite create_from_remote_prefix refuses without Pro' );
modula_bound_prefix_assert( 0 === modula_bound_prefix_gallery_count(), 'Lite create does not insert a modula-gallery CPT' );
modula_bound_prefix_assert(
	0 === $GLOBALS['modula_test_attachment_inserts'],
	'Lite create does not ingest remote keys'
);

// --- Pro: ingest direct keys, create Beta bound gallery ---
define( 'MODULA_PRO_VERSION', '2.0.0-test' );

$empty_root = \Modula\Bound_Gallery\Bound_Gallery::create_from_remote_prefix( $connection_id, '' );
modula_bound_prefix_assert( is_wp_error( $empty_root ), 'bucket root without a prefix is rejected' );

$pro_result = \Modula\Bound_Gallery\Bound_Gallery::create_from_remote_prefix( $connection_id, 'vacation/' );
modula_bound_prefix_assert( ! is_wp_error( $pro_result ) && is_int( $pro_result ), 'Pro create_from_remote_prefix returns gallery id' );

$gallery_id = (int) $pro_result;
modula_bound_prefix_assert(
	'modula-gallery' === get_post_type( $gallery_id ),
	'Pro creates a modula-gallery CPT'
);
modula_bound_prefix_assert(
	\Modula\V2\Beta_Settings::is_beta_gallery( $gallery_id ),
	'created gallery is marked Beta (_modula_beta)'
);
modula_bound_prefix_assert(
	'remote_prefix' === get_post_meta( $gallery_id, \Modula\Bound_Gallery\Bound_Gallery::META_TARGET_TYPE, true ),
	'bind target type is remote_prefix'
);
modula_bound_prefix_assert(
	$connection_id . '::vacation/' === (string) get_post_meta( $gallery_id, \Modula\Bound_Gallery\Bound_Gallery::META_TARGET_ID, true ),
	'bind target id is the connection and remote prefix'
);

$images   = get_post_meta( $gallery_id, 'modula-images', true );
$tile_ids = modula_bound_prefix_tile_ids( is_array( $images ) ? $images : array() );
modula_bound_prefix_assert( 2 === $GLOBALS['modula_test_attachment_inserts'], 'bind ingests the two direct object keys' );
modula_bound_prefix_assert( 2 === count( $tile_ids ), 'tiles match ingested direct keys only' );

$beach  = $maps->find_attachment_id( $connection_id, 'vacation/beach.jpg' );
$pier   = $maps->find_attachment_id( $connection_id, 'vacation/pier.jpg' );
$nested = $maps->find_attachment_id( $connection_id, 'vacation/nested/hidden.jpg' );
modula_bound_prefix_assert( is_int( $beach ) && $beach > 0, 'direct key vacation/beach.jpg was ingested' );
modula_bound_prefix_assert( is_int( $pier ) && $pier > 0, 'direct key vacation/pier.jpg was ingested' );
modula_bound_prefix_assert( null === $nested, 'descendant key under nested prefix is not ingested' );
modula_bound_prefix_assert(
	array( $beach, $pier ) === $tile_ids,
	'tiles are the ingested direct attachments in list order (descendants excluded)'
);

$settings = get_post_meta( $gallery_id, 'modula-settings', true );
modula_bound_prefix_assert( is_array( $settings ) && ! empty( $settings ), 'gallery has default modula-settings for shortcode' );

// --- Create/open: second action reuses the gallery and ingests new direct keys ---
$prefix_children['vacation/'][] = array(
	'key'      => 'vacation/new.jpg',
	'name'     => 'new.jpg',
	'kind'     => 'object',
	'ingested' => false,
);
wpchill_folders_register_source_group(
	$connection_id,
	'Photos',
	new In_Memory_Source_Group_List_Adapter( $prefix_children )
);

$opened = \Modula\Bound_Gallery\Bound_Gallery::create_from_remote_prefix( $connection_id, 'vacation/' );
modula_bound_prefix_assert( (int) $opened === $gallery_id, 'second bind opens the existing gallery for that prefix' );
modula_bound_prefix_assert( 1 === modula_bound_prefix_gallery_count(), 'second bind does not create another CPT' );
$new_id = $maps->find_attachment_id( $connection_id, 'vacation/new.jpg' );
modula_bound_prefix_assert( is_int( $new_id ) && $new_id > 0, 're-bind ingests a new direct key that appeared in the prefix' );

$stored_after_rebind = get_post_meta( $gallery_id, 'modula-images', true );
modula_bound_prefix_assert(
	in_array( $new_id, modula_bound_prefix_tile_ids( is_array( $stored_after_rebind ) ? $stored_after_rebind : array() ), true ),
	're-bind writes the newly ingested key onto the stored catalog'
);

$derived = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog(
	$gallery_id,
	get_post_meta( $gallery_id, 'modula-images', true )
);
modula_bound_prefix_assert(
	array( $beach, $pier, $new_id ) === modula_bound_prefix_tile_ids( $derived ),
	'catalog follows the prefix: new ingested direct key appends at the end'
);

// --- Bound-gallery exclusion on a remote-prefix catalog ---
\Modula\Bound_Gallery\Bound_Gallery::exclude_attachment( $gallery_id, $beach );
$after_exclude = \Modula\Bound_Gallery\Bound_Gallery::apply_derived_catalog(
	$gallery_id,
	get_post_meta( $gallery_id, 'modula-images', true )
);
modula_bound_prefix_assert(
	array( $pier, $new_id ) === modula_bound_prefix_tile_ids( $after_exclude ),
	'excluded attachment is omitted from the remote-prefix catalog'
);
modula_bound_prefix_assert(
	is_int( $maps->find_attachment_id( $connection_id, 'vacation/beach.jpg' ) ),
	'exclusion does not delete the remote object or its ingested attachment'
);
modula_bound_prefix_assert(
	array() === $GLOBALS['modula_test_deleted_attachments'],
	'exclusion does not call wp_delete_attachment'
);

// --- Host row action registration ---
\Modula\Bound_Gallery\Host::register_row_action();

$boot           = \WPChill\Folders\Admin\Media_Library::boot_data();
$prefix_actions = isset( $boot['rowActions']['remote_prefix'] ) ? $boot['rowActions']['remote_prefix'] : array();
$found          = false;
foreach ( $prefix_actions as $action ) {
	if ( isset( $action['id'] ) && \Modula\Bound_Gallery\Bound_Gallery::ACTION_ID === $action['id'] ) {
		$found = true;
		modula_bound_prefix_assert(
			isset( $action['label'] ) && '' !== $action['label'],
			'bound gallery remote_prefix row action has a label'
		);
	}
}
modula_bound_prefix_assert( $found, 'bound gallery registers create action on remote_prefix slot' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
