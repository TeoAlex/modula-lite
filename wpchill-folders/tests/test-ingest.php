<?php
/**
 * CLI tests: lazy ingest remote object → attachment + provider map.
 *
 * php wpchill-folders/tests/test-ingest.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_ingest_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

/**
 * @param mixed $value Value.
 * @return bool
 */
function wpchill_folders_ingest_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_actions']  = array();
$GLOBALS['wpchill_folders_test_filters']  = array();
$GLOBALS['wpchill_folders_test_options']  = array();
$GLOBALS['wpchill_folders_insert_posts']  = 0;
$GLOBALS['wpchill_folders_test_posts']    = array();
$GLOBALS['wpchill_folders_test_postmeta'] = array();
$GLOBALS['wpchill_folders_next_post_id']  = 100;

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @param int      $accepted Accepted args.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10, $accepted = 1 ) {
		$GLOBALS['wpchill_folders_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		unset( $accepted );
		return true;
	}
}

if ( ! function_exists( 'add_filter' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @param int      $accepted Accepted args.
	 * @return true
	 */
	function add_filter( $hook, $callback, $priority = 10, $accepted = 1 ) {
		$GLOBALS['wpchill_folders_test_filters'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
			'accepted' => $accepted,
		);
		return true;
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		$args = func_get_args();
		array_shift( $args );
		foreach ( $GLOBALS['wpchill_folders_test_filters'] as $row ) {
			if ( $row['hook'] !== $hook ) {
				continue;
			}
			$accepted = isset( $row['accepted'] ) ? (int) $row['accepted'] : 1;
			$call     = array_slice( $args, 0, max( 1, $accepted ) );
			$value    = call_user_func_array( $row['callback'], $call );
			$args[0]  = $value;
		}
		return $value;
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $key     Option key.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $key, $default = false ) {
		if ( array_key_exists( $key, $GLOBALS['wpchill_folders_test_options'] ) ) {
			return $GLOBALS['wpchill_folders_test_options'][ $key ];
		}
		return $default;
	}
}

if ( ! function_exists( 'update_option' ) ) {
	/**
	 * @param string $key   Option key.
	 * @param mixed  $value Value.
	 * @param bool   $autoload Autoload.
	 * @return bool
	 */
	function update_option( $key, $value, $autoload = null ) {
		$GLOBALS['wpchill_folders_test_options'][ $key ] = $value;
		unset( $autoload );
		return true;
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param string $key Key.
	 * @return string
	 */
	function sanitize_key( $key ) {
		$key = strtolower( (string) $key );
		return (string) preg_replace( '/[^a-z0-9_\-]/', '', $key );
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param string $str String.
	 * @return string
	 */
	function sanitize_text_field( $str ) {
		return trim( strip_tags( (string) $str ) );
	}
}

if ( ! function_exists( 'sanitize_file_name' ) ) {
	/**
	 * @param string $filename Filename.
	 * @return string
	 */
	function sanitize_file_name( $filename ) {
		return preg_replace( '/[^A-Za-z0-9._\-]/', '', (string) $filename );
	}
}

if ( ! function_exists( 'wp_generate_uuid4' ) ) {
	/**
	 * @return string
	 */
	function wp_generate_uuid4() {
		return '22222222-2222-4222-8222-222222222222';
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function __( $text, $domain = 'default' ) {
		unset( $domain );
		return $text;
	}
}

if ( ! function_exists( 'wp_check_filetype' ) ) {
	/**
	 * @param string $filename Filename.
	 * @return array{ext:string|false,type:string|false}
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
		if ( preg_match( '/\.txt$/', $filename ) ) {
			return array(
				'ext'  => 'txt',
				'type' => 'text/plain',
			);
		}
		return array(
			'ext'  => false,
			'type' => false,
		);
	}
}

if ( ! function_exists( 'wp_insert_attachment' ) ) {
	/**
	 * @param array $args Args.
	 * @return int
	 */
	function wp_insert_attachment( $args ) {
		++$GLOBALS['wpchill_folders_insert_posts'];
		$id = (int) $GLOBALS['wpchill_folders_next_post_id'];
		++$GLOBALS['wpchill_folders_next_post_id'];
		$GLOBALS['wpchill_folders_test_posts'][ $id ] = $args;
		return $id;
	}
}

if ( ! function_exists( 'wp_update_post' ) ) {
	/**
	 * @param array $args Args.
	 * @return int
	 */
	function wp_update_post( $args ) {
		$id = isset( $args['ID'] ) ? (int) $args['ID'] : 0;
		if ( $id > 0 && isset( $GLOBALS['wpchill_folders_test_posts'][ $id ] ) ) {
			$GLOBALS['wpchill_folders_test_posts'][ $id ] = array_merge(
				$GLOBALS['wpchill_folders_test_posts'][ $id ],
				$args
			);
		}
		return $id;
	}
}

if ( ! function_exists( 'update_post_meta' ) ) {
	/**
	 * @param int    $post_id Post id.
	 * @param string $key     Meta key.
	 * @param mixed  $value   Value.
	 * @return bool
	 */
	function update_post_meta( $post_id, $key, $value ) {
		$post_id = (int) $post_id;
		if ( ! isset( $GLOBALS['wpchill_folders_test_postmeta'][ $post_id ] ) ) {
			$GLOBALS['wpchill_folders_test_postmeta'][ $post_id ] = array();
		}
		$GLOBALS['wpchill_folders_test_postmeta'][ $post_id ][ $key ] = $value;
		return true;
	}
}

if ( ! function_exists( 'get_post_meta' ) ) {
	/**
	 * @param int    $post_id Post id.
	 * @param string $key     Meta key.
	 * @param bool   $single  Single.
	 * @return mixed
	 */
	function get_post_meta( $post_id, $key = '', $single = false ) {
		$post_id = (int) $post_id;
		$row     = isset( $GLOBALS['wpchill_folders_test_postmeta'][ $post_id ] )
			? $GLOBALS['wpchill_folders_test_postmeta'][ $post_id ]
			: array();
		if ( '' === $key ) {
			return $row;
		}
		if ( ! array_key_exists( $key, $row ) ) {
			return $single ? '' : array();
		}
		return $single ? $row[ $key ] : array( $row[ $key ] );
	}
}

if ( ! function_exists( 'wp_parse_url' ) ) {
	/**
	 * @param string $url       URL.
	 * @param int    $component Component.
	 * @return mixed
	 */
	function wp_parse_url( $url, $component = -1 ) {
		return -1 === $component ? parse_url( $url ) : parse_url( $url, $component );
	}
}

if ( ! function_exists( 'wp_get_attachment_url' ) ) {
	/**
	 * @param int $attachment_id Attachment id.
	 * @return string|false
	 */
	function wp_get_attachment_url( $attachment_id ) {
		$path = get_post_meta( (int) $attachment_id, '_wp_attached_file', true );
		$url  = is_string( $path ) && '' !== $path
			? 'https://example.test/wp-content/uploads/' . ltrim( $path, '/' )
			: false;
		return apply_filters( 'wp_get_attachment_url', $url, (int) $attachment_id );
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;
use WPChill\Folders\Storage\Attachment_Url_Rewriter;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Provider_Map_Repository;
use WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter;
use WPChill\Folders\Storage\Ingest_Service;

$ref  = new ReflectionClass( \WPChill\Folders\Plugin::class );
$prop = $ref->getProperty( 'instance' );
$prop->setAccessible( true );
$prop->setValue( null, null );

$booted = wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => true,
	)
);
wpchill_folders_ingest_assert( true === $booted, 'init with storage entitlement succeeds' );

$repo = new In_Memory_Connection_Repository();
$svc  = new Connection_Service( $repo );
Connections_Controller::set_service( $svc );

$folders      = new In_Memory_Folder_Repository();
$folder       = $folders->insert(
	array(
		'name' => 'Vacation',
		'slug' => 'vacation',
	)
);
$folder_id    = (int) $folder['id'];
$member_repo  = new In_Memory_Membership_Repository();
$memberships  = new Membership_Service(
	$member_repo,
	$folders,
	new In_Memory_Foldable_Object_Provider( array() )
);

$maps   = new In_Memory_Provider_Map_Repository();
$ingest = new Ingest_Service( $svc, $maps, $memberships );
Source_Groups_Controller::set_ingest_service( $ingest );
Source_Groups_Controller::set_provider_maps( $maps );
Attachment_Url_Rewriter::register( $maps, $svc );

$created = $svc->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
wpchill_folders_ingest_assert( is_array( $created ) && ! empty( $created['id'] ), 'connection create returns id' );
$connection_id = $created['id'];

$dummy = new In_Memory_Source_Group_List_Adapter(
	array(
		'' => array(
			array(
				'key'      => 'vacation/',
				'name'     => 'vacation',
				'kind'     => 'prefix',
				'ingested' => false,
			),
			array(
				'key'      => 'cat.jpg',
				'name'     => 'cat.jpg',
				'kind'     => 'object',
				'ingested' => false,
			),
		),
	)
);
wpchill_folders_register_source_group( 'dummy', 'Dummy Drive', $dummy );

class WPChill_Folders_Ingest_Test_Request {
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

	/**
	 * @param string $key     Key.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	public function get_json_params() {
		return $this->params;
	}
}

$GLOBALS['wpchill_folders_insert_posts'] = 0;
$before_browse = Source_Groups_Controller::get_children_payload(
	new WPChill_Folders_Ingest_Test_Request(
		array(
			'id'         => $connection_id,
			'parent_key' => '',
		)
	)
);
unset( $before_browse );
wpchill_folders_ingest_assert(
	0 === $GLOBALS['wpchill_folders_insert_posts'],
	'browsing still does not ingest'
);

$result = Source_Groups_Controller::ingest_payload(
	new WPChill_Folders_Ingest_Test_Request(
		array(
			'id'  => $connection_id,
			'key' => 'cat.jpg',
		)
	)
);
wpchill_folders_ingest_assert( ! wpchill_folders_ingest_is_error( $result ), 'ingest payload succeeds' );
wpchill_folders_ingest_assert(
	isset( $result['attachment_id'] ) && (int) $result['attachment_id'] > 0,
	'ingest returns an attachment id'
);
wpchill_folders_ingest_assert(
	isset( $result['key'] ) && 'cat.jpg' === $result['key'],
	'ingest echoes the remote object key'
);
$attachment_id = (int) $result['attachment_id'];
wpchill_folders_ingest_assert(
	1 === $GLOBALS['wpchill_folders_insert_posts'],
	'ingest creates exactly one attachment post'
);

$post = $GLOBALS['wpchill_folders_test_posts'][ $attachment_id ];
wpchill_folders_ingest_assert(
	isset( $post['post_title'] ) && 'cat' === $post['post_title'],
	'title is a normal attachment field derived from the object name'
);
wpchill_folders_ingest_assert(
	isset( $post['post_mime_type'] ) && 'image/jpeg' === $post['post_mime_type'],
	'mime type is set from the object key'
);

$attached = get_post_meta( $attachment_id, '_wp_attached_file', true );
wpchill_folders_ingest_assert(
	is_string( $attached ) && '' !== $attached && 0 !== strpos( $attached, 'http' ),
	'canonical _wp_attached_file stays a local-looking relative path'
);
wpchill_folders_ingest_assert(
	'cat.jpg' === $attached,
	'_wp_attached_file uses the remote key as the relative path'
);

$map = get_post_meta( $attachment_id, '_wpchill_storage', true );
wpchill_folders_ingest_assert(
	is_array( $map )
		&& isset( $map['connection_id'], $map['bucket'], $map['key'] )
		&& $connection_id === $map['connection_id']
		&& 'photos' === $map['bucket']
		&& 'cat.jpg' === $map['key'],
	'provider map is stored on the attachment'
);

$again = Source_Groups_Controller::ingest_payload(
	new WPChill_Folders_Ingest_Test_Request(
		array(
			'id'  => $connection_id,
			'key' => 'cat.jpg',
		)
	)
);
wpchill_folders_ingest_assert(
	! wpchill_folders_ingest_is_error( $again )
		&& (int) $again['attachment_id'] === $attachment_id,
	're-ingest of the same key returns the existing attachment'
);
wpchill_folders_ingest_assert(
	1 === $GLOBALS['wpchill_folders_insert_posts'],
	're-ingest does not create another attachment'
);

$listed = array(
	array(
		'key'      => 'vacation/',
		'name'     => 'vacation',
		'kind'     => 'prefix',
		'ingested' => false,
	),
	array(
		'key'      => 'cat.jpg',
		'name'     => 'cat.jpg',
		'kind'     => 'object',
		'ingested' => false,
	),
	array(
		'key'      => 'other.txt',
		'name'     => 'other.txt',
		'kind'     => 'object',
		'ingested' => false,
	),
);
$marked = Source_Groups_Controller::mark_ingested_children( $connection_id, $listed );
wpchill_folders_ingest_assert(
	array(
		array(
			'key'      => 'vacation/',
			'name'     => 'vacation',
			'kind'     => 'prefix',
			'ingested' => false,
		),
		array(
			'key'      => 'cat.jpg',
			'name'     => 'cat.jpg',
			'kind'     => 'object',
			'ingested' => true,
		),
		array(
			'key'      => 'other.txt',
			'name'     => 'other.txt',
			'kind'     => 'object',
			'ingested' => false,
		),
	) === $marked,
	'listed keys with a provider map flip ingested to true'
);

$url = wp_get_attachment_url( $attachment_id );
wpchill_folders_ingest_assert(
	is_string( $url ) && false !== strpos( $url, 's3.example.com' ) && false !== strpos( $url, 'cat.jpg' ),
	'wp_get_attachment_url returns the provider URL while the connection is active'
);
wpchill_folders_ingest_assert(
	false === strpos( $url, 'example.test/wp-content/uploads' ),
	'provider URL replaces the local uploads URL'
);

$downsize = apply_filters( 'image_downsize', false, $attachment_id, 'full' );
wpchill_folders_ingest_assert(
	is_array( $downsize )
		&& isset( $downsize[0] )
		&& is_string( $downsize[0] )
		&& false !== strpos( $downsize[0], 's3.example.com' )
		&& false !== strpos( $downsize[0], 'cat.jpg' ),
	'image_downsize returns the provider URL for an ingested attachment'
);

$original = apply_filters( 'wp_get_original_image_url', 'https://example.test/wp-content/uploads/cat.jpg', $attachment_id );
wpchill_folders_ingest_assert(
	is_string( $original ) && false !== strpos( $original, 's3.example.com' ),
	'wp_get_original_image_url rewrites to the provider URL'
);

$with_folder = Source_Groups_Controller::ingest_payload(
	new WPChill_Folders_Ingest_Test_Request(
		array(
			'id'        => $connection_id,
			'key'       => 'album/dog.png',
			'folder_id' => $folder_id,
		)
	)
);
wpchill_folders_ingest_assert(
	! wpchill_folders_ingest_is_error( $with_folder )
		&& isset( $with_folder['attachment_id'], $with_folder['folder_id'] )
		&& $folder_id === (int) $with_folder['folder_id'],
	'ingest can target a media folder id for drag-onto-folder'
);
$dog_id = (int) $with_folder['attachment_id'];
wpchill_folders_ingest_assert(
	$folder_id === (int) $member_repo->folder_for_object( $dog_id, 'attachment' ),
	'ingested attachment can sit in a media folder'
);

$missing = Source_Groups_Controller::ingest_payload(
	new WPChill_Folders_Ingest_Test_Request(
		array(
			'id'  => 'missing-connection',
			'key' => 'gone.jpg',
		)
	)
);
wpchill_folders_ingest_assert(
	wpchill_folders_ingest_is_error( $missing ),
	'ingest rejects an unknown storage connection'
);

$prefix = Source_Groups_Controller::ingest_payload(
	new WPChill_Folders_Ingest_Test_Request(
		array(
			'id'  => $connection_id,
			'key' => 'vacation/',
		)
	)
);
wpchill_folders_ingest_assert(
	wpchill_folders_ingest_is_error( $prefix ),
	'ingest rejects a remote prefix key'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
