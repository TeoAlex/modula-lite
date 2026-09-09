<?php
/**
 * CLI tests: library offload of existing attachments onto a storage connection.
 *
 * php wpchill-folders/tests/test-library-offload.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_offload_assert( $ok, $msg ) {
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
function wpchill_folders_offload_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

/**
 * @param string $dir Directory.
 * @return string[] Absolute file paths.
 */
function wpchill_folders_offload_list_files( $dir ) {
	if ( ! is_dir( $dir ) ) {
		return array();
	}

	$files    = array();
	$iterator = new RecursiveIteratorIterator(
		new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS )
	);
	foreach ( $iterator as $file ) {
		if ( $file->isFile() ) {
			$files[] = $file->getPathname();
		}
	}
	sort( $files );
	return $files;
}

/**
 * @param string $dir Directory.
 * @return void
 */
function wpchill_folders_offload_rmdir( $dir ) {
	if ( ! is_dir( $dir ) ) {
		return;
	}
	foreach ( wpchill_folders_offload_list_files( $dir ) as $file ) {
		unlink( $file );
	}
	$iterator = new RecursiveIteratorIterator(
		new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS ),
		RecursiveIteratorIterator::CHILD_FIRST
	);
	foreach ( $iterator as $file ) {
		if ( $file->isDir() ) {
			rmdir( $file->getPathname() );
		}
	}
	rmdir( $dir );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_actions']        = array();
$GLOBALS['wpchill_folders_test_filters']        = array();
$GLOBALS['wpchill_folders_test_options']        = array();
$GLOBALS['wpchill_folders_insert_posts']        = 0;
$GLOBALS['wpchill_folders_test_posts']          = array();
$GLOBALS['wpchill_folders_test_postmeta']       = array();
$GLOBALS['wpchill_folders_next_post_id']        = 100;
$GLOBALS['wpchill_folders_media_handle_upload'] = 0;
$GLOBALS['wpchill_folders_test_http']           = array();
$GLOBALS['wpchill_folders_temp_dir']            = sys_get_temp_dir() . '/wpchill-library-offload-temp-' . uniqid( '', true );
$GLOBALS['wpchill_folders_uploads_dir']         = sys_get_temp_dir() . '/wpchill-library-offload-uploads-' . uniqid( '', true );

mkdir( $GLOBALS['wpchill_folders_temp_dir'], 0700 );
mkdir( $GLOBALS['wpchill_folders_uploads_dir'], 0700 );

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
	 * @param string $key      Option key.
	 * @param mixed  $value    Value.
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
		return '44444444-4444-4444-8444-444444444444';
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

if ( ! function_exists( 'get_temp_dir' ) ) {
	/**
	 * @return string
	 */
	function get_temp_dir() {
		return $GLOBALS['wpchill_folders_temp_dir'];
	}
}

if ( ! function_exists( 'wp_upload_dir' ) ) {
	/**
	 * @return array
	 */
	function wp_upload_dir() {
		return array(
			'path'    => $GLOBALS['wpchill_folders_uploads_dir'],
			'url'     => 'https://example.test/wp-content/uploads',
			'basedir' => $GLOBALS['wpchill_folders_uploads_dir'],
			'baseurl' => 'https://example.test/wp-content/uploads',
		);
	}
}

if ( ! function_exists( 'get_attached_file' ) ) {
	/**
	 * @param int $attachment_id Attachment id.
	 * @return string|false
	 */
	function get_attached_file( $attachment_id ) {
		$relative = get_post_meta( (int) $attachment_id, '_wp_attached_file', true );
		if ( ! is_string( $relative ) || '' === $relative ) {
			return false;
		}
		return $GLOBALS['wpchill_folders_uploads_dir'] . '/' . ltrim( str_replace( '\\', '/', $relative ), '/' );
	}
}

if ( ! function_exists( 'get_post' ) ) {
	/**
	 * @param int $post_id Post id.
	 * @return object|null
	 */
	function get_post( $post_id ) {
		$id = (int) $post_id;
		if ( ! isset( $GLOBALS['wpchill_folders_test_posts'][ $id ] ) ) {
			return null;
		}
		$row = $GLOBALS['wpchill_folders_test_posts'][ $id ];
		return (object) array_merge(
			array(
				'ID'          => $id,
				'post_type'   => 'attachment',
				'post_status' => 'inherit',
			),
			$row
		);
	}
}

if ( ! function_exists( 'get_post_mime_type' ) ) {
	/**
	 * @param int $post_id Post id.
	 * @return string|false
	 */
	function get_post_mime_type( $post_id ) {
		$post = get_post( $post_id );
		if ( ! $post || empty( $post->post_mime_type ) ) {
			return false;
		}
		return (string) $post->post_mime_type;
	}
}

if ( ! function_exists( 'wp_delete_file' ) ) {
	/**
	 * @param string $file Path.
	 * @return bool
	 */
	function wp_delete_file( $file ) {
		if ( is_string( $file ) && is_file( $file ) ) {
			return unlink( $file );
		}
		return false;
	}
}

if ( ! function_exists( 'media_handle_upload' ) ) {
	/**
	 * @param string $file_id File id.
	 * @param int    $post_id Post id.
	 * @return int
	 */
	function media_handle_upload( $file_id, $post_id ) {
		++$GLOBALS['wpchill_folders_media_handle_upload'];
		unset( $file_id, $post_id );
		return 0;
	}
}

if ( ! function_exists( 'wp_generate_attachment_metadata' ) ) {
	/**
	 * @param int    $attachment_id Attachment id.
	 * @param string $file          Absolute path.
	 * @return array
	 */
	function wp_generate_attachment_metadata( $attachment_id, $file ) {
		update_post_meta( (int) $attachment_id, '_wp_attached_file', (string) $file );
		$dir  = dirname( (string) $file );
		$size = $dir . '/cat-150x150.jpg';
		file_put_contents( $size, 'SIZE' );
		return array(
			'width'  => 100,
			'height' => 80,
			'file'   => basename( (string) $file ),
			'sizes'  => array(
				'thumbnail' => array(
					'file'      => 'cat-150x150.jpg',
					'width'     => 150,
					'height'    => 150,
					'mime-type' => 'image/jpeg',
				),
			),
		);
	}
}

if ( ! function_exists( 'wp_update_attachment_metadata' ) ) {
	/**
	 * @param int   $attachment_id Attachment id.
	 * @param array $data          Metadata.
	 * @return bool
	 */
	function wp_update_attachment_metadata( $attachment_id, $data ) {
		update_post_meta( (int) $attachment_id, '_wp_attachment_metadata', $data );
		return true;
	}
}

if ( ! function_exists( 'wp_get_attachment_metadata' ) ) {
	/**
	 * @param int $attachment_id Attachment id.
	 * @return array|false
	 */
	function wp_get_attachment_metadata( $attachment_id ) {
		$meta = get_post_meta( (int) $attachment_id, '_wp_attachment_metadata', true );
		return is_array( $meta ) ? $meta : false;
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

if ( ! function_exists( 'wp_remote_request' ) ) {
	/**
	 * @param string $url  URL.
	 * @param array  $args Args.
	 * @return array
	 */
	function wp_remote_request( $url, $args = array() ) {
		$GLOBALS['wpchill_folders_test_http'][] = array(
			'url'  => $url,
			'args' => $args,
		);
		return array(
			'body'     => '',
			'response' => array(
				'code' => 200,
			),
		);
	}
}

if ( ! function_exists( 'wp_remote_retrieve_response_code' ) ) {
	/**
	 * @param array $response Response.
	 * @return int
	 */
	function wp_remote_retrieve_response_code( $response ) {
		return isset( $response['response']['code'] ) ? (int) $response['response']['code'] : 0;
	}
}

if ( ! function_exists( 'is_wp_error' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	function is_wp_error( $value ) {
		return is_object( $value ) && is_a( $value, 'WP_Error' );
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Folders_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;
use WPChill\Folders\Storage\Attachment_Url_Rewriter;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Object_Store;
use WPChill\Folders\Storage\In_Memory_Provider_Map_Repository;
use WPChill\Folders\Storage\Ingest_Service;
use WPChill\Folders\Storage\Library_Offload_Service;
use WPChill\Folders\Storage\Offload_Transfer_Service;
use WPChill\Folders\Rest\Memberships_Controller;

/**
 * @param int    $id       Attachment id.
 * @param string $relative Relative attached file.
 * @param string $body     Bytes.
 * @param string $mime     MIME type.
 * @return string Absolute path.
 */
function wpchill_folders_offload_seed_attachment( $id, $relative, $body, $mime = 'image/jpeg' ) {
	$id       = (int) $id;
	$relative = ltrim( str_replace( '\\', '/', (string) $relative ), '/' );
	$GLOBALS['wpchill_folders_test_posts'][ $id ] = array(
		'post_mime_type' => $mime,
		'post_title'     => basename( $relative ),
		'post_type'      => 'attachment',
		'post_status'    => 'inherit',
	);
	update_post_meta( $id, '_wp_attached_file', $relative );
	$path = $GLOBALS['wpchill_folders_uploads_dir'] . '/' . $relative;
	$dir  = dirname( $path );
	if ( ! is_dir( $dir ) ) {
		mkdir( $dir, 0700, true );
	}
	file_put_contents( $path, $body );
	return $path;
}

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
wpchill_folders_offload_assert( true === $booted, 'init with storage entitlement succeeds' );

$repo = new In_Memory_Connection_Repository();
$svc  = new Connection_Service( $repo );
Connections_Controller::set_service( $svc );

$maps  = new In_Memory_Provider_Map_Repository();
$store = new In_Memory_Object_Store();

$folders     = new In_Memory_Folder_Repository();
$folder      = $folders->insert(
	array(
		'name' => 'Vacation',
		'slug' => 'vacation',
	)
);
$folder_id   = (int) $folder['id'];
$member_repo = new In_Memory_Membership_Repository();

$local_cat = wpchill_folders_offload_seed_attachment( 201, '2024/01/cat.jpg', 'ORIGINAL' );
$local_dog = wpchill_folders_offload_seed_attachment( 202, '2024/01/dog.jpg', 'DOG' );

$objects     = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 201,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 202,
			'object_type' => 'attachment',
		),
	)
);
$memberships = new Membership_Service( $member_repo, $folders, $objects );
$memberships->assign(
	array(
		'folder_id'   => $folder_id,
		'object_id'   => 201,
		'object_type' => 'attachment',
	)
);
Folders_Controller::set_membership_service( $memberships );

$ingest = new Ingest_Service( $svc, $maps, $memberships );
$xfer   = new Offload_Transfer_Service( $ingest, $store, $svc );
$offload = new Library_Offload_Service( $xfer, $maps, $memberships, $svc );
Source_Groups_Controller::set_ingest_service( $ingest );
Source_Groups_Controller::set_provider_maps( $maps );
Source_Groups_Controller::set_transfer_service( $xfer );
Source_Groups_Controller::set_offload_service( $offload );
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
wpchill_folders_offload_assert( is_array( $created ) && ! empty( $created['id'] ), 'connection create returns id' );
$connection_id = $created['id'];

class WPChill_Folders_Offload_Test_Request {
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

$GLOBALS['wpchill_folders_insert_posts'] = 0;

$selection = Source_Groups_Controller::offload_payload(
	new WPChill_Folders_Offload_Test_Request(
		array(
			'id'             => $connection_id,
			'scope'          => 'selection',
			'attachment_ids' => array( 201 ),
		)
	)
);

wpchill_folders_offload_assert( ! wpchill_folders_offload_is_error( $selection ), 'selection offload payload succeeds' );
wpchill_folders_offload_assert(
	0 === $GLOBALS['wpchill_folders_insert_posts'],
	'library offload does not create a new attachment'
);
wpchill_folders_offload_assert(
	isset( $selection['offloaded'] ) && array( 201 ) === $selection['offloaded'],
	'selection offload copies the chosen attachment'
);
wpchill_folders_offload_assert(
	isset( $store->objects['2024/01/cat.jpg'] ) && 'ORIGINAL' === $store->objects['2024/01/cat.jpg']['body'],
	'selection offload puts the local original onto the connection'
);
wpchill_folders_offload_assert(
	isset( $store->objects['2024/01/cat-150x150.jpg'] ) && 'SIZE' === $store->objects['2024/01/cat-150x150.jpg']['body'],
	'selection offload pushes generated sizes onto the connection'
);

$map = get_post_meta( 201, '_wpchill_storage', true );
wpchill_folders_offload_assert(
	is_array( $map )
		&& isset( $map['connection_id'], $map['bucket'], $map['key'] )
		&& $connection_id === $map['connection_id']
		&& 'photos' === $map['bucket']
		&& '2024/01/cat.jpg' === $map['key'],
	'library offload reuses ingest provider map on the existing attachment'
);

$attached = get_post_meta( 201, '_wp_attached_file', true );
wpchill_folders_offload_assert(
	'2024/01/cat.jpg' === $attached,
	'canonical _wp_attached_file stays the remote key after library offload'
);

$url = wp_get_attachment_url( 201 );
wpchill_folders_offload_assert(
	is_string( $url ) && false !== strpos( $url, 'photos' ) && false !== strpos( $url, '2024/01/cat.jpg' ),
	'wp_get_attachment_url rewrites after library offload'
);

wpchill_folders_offload_assert(
	! is_file( $local_cat ),
	'local original is removed after a successful copy'
);

$temp_files = wpchill_folders_offload_list_files( $GLOBALS['wpchill_folders_temp_dir'] );
wpchill_folders_offload_assert(
	array() === $temp_files,
	'library offload deletes the working temp copy'
);

$again = Source_Groups_Controller::offload_payload(
	new WPChill_Folders_Offload_Test_Request(
		array(
			'id'             => $connection_id,
			'scope'          => 'selection',
			'attachment_ids' => array( 201 ),
		)
	)
);
wpchill_folders_offload_assert(
	! wpchill_folders_offload_is_error( $again )
		&& isset( $again['skipped'] )
		&& array( 201 ) === $again['skipped']
		&& isset( $again['offloaded'] )
		&& array() === $again['offloaded'],
	'already offloaded attachments are skipped'
);

$view = Source_Groups_Controller::offload_payload(
	new WPChill_Folders_Offload_Test_Request(
		array(
			'id'     => $connection_id,
			'scope'  => 'view',
			'folder' => $folder_id,
		)
	)
);
wpchill_folders_offload_assert( ! wpchill_folders_offload_is_error( $view ), 'media-folder view offload succeeds' );
wpchill_folders_offload_assert(
	isset( $view['skipped'] ) && in_array( 201, $view['skipped'], true ),
	'folder view skips the already offloaded member'
);
wpchill_folders_offload_assert(
	! isset( $store->objects['2024/01/dog.jpg'] ),
	'folder view does not offload attachments outside the media folder'
);

$dest_local = wpchill_folders_offload_seed_attachment( 203, '2024/01/bird.jpg', 'BIRD' );
$dest_key   = $xfer->offload_existing( $connection_id, 203, 'weddings/bird.jpg' );
wpchill_folders_offload_assert( ! wpchill_folders_offload_is_error( $dest_key ), 'offload_existing accepts a destination key' );
wpchill_folders_offload_assert(
	isset( $store->objects['weddings/bird.jpg'] ) && 'BIRD' === $store->objects['weddings/bird.jpg']['body'],
	'destination key stores the object under the folder prefix, not uploads/YYYY/MM'
);
wpchill_folders_offload_assert(
	! isset( $store->objects['2024/01/bird.jpg'] ),
	'destination key does not use the original attached-file path as the bucket key'
);
wpchill_folders_offload_assert(
	'weddings/bird.jpg' === get_post_meta( 203, '_wp_attached_file', true ),
	'destination key rewrites the attachment URL key'
);
wpchill_folders_offload_assert(
	! is_file( $dest_local ),
	'destination-key offload still removes the local original after a successful copy'
);

$empty = Source_Groups_Controller::offload_payload(
	new WPChill_Folders_Offload_Test_Request(
		array(
			'id'             => $connection_id,
			'scope'          => 'selection',
			'attachment_ids' => array(),
		)
	)
);
wpchill_folders_offload_assert(
	wpchill_folders_offload_is_error( $empty ),
	'selection offload rejects an empty selection'
);

$missing = Source_Groups_Controller::offload_payload(
	new WPChill_Folders_Offload_Test_Request(
		array(
			'id'             => 'missing',
			'scope'          => 'selection',
			'attachment_ids' => array( 202 ),
		)
	)
);
wpchill_folders_offload_assert(
	wpchill_folders_offload_is_error( $missing ),
	'library offload rejects an unknown storage connection'
);

$library = Source_Groups_Controller::offload_payload(
	new WPChill_Folders_Offload_Test_Request(
		array(
			'id'    => $connection_id,
			'scope' => 'library',
		)
	)
);
wpchill_folders_offload_assert( ! wpchill_folders_offload_is_error( $library ), 'entire-library offload succeeds' );
wpchill_folders_offload_assert(
	isset( $library['offloaded'] ) && array( 202 ) === $library['offloaded'],
	'entire-library offload copies remaining Media Library attachments'
);
wpchill_folders_offload_assert(
	isset( $store->objects['2024/01/dog.jpg'] ) && 'DOG' === $store->objects['2024/01/dog.jpg']['body'],
	'entire-library offload puts remaining originals onto the connection'
);
wpchill_folders_offload_assert(
	! is_file( $local_dog ),
	'entire-library offload removes the local original after a successful copy'
);
wpchill_folders_offload_assert(
	isset( $library['done'] ) && true === $library['done'],
	'entire-library offload reports done when the batch is complete'
);

$storage_folder = $folders->insert(
	array(
		'name'          => 'Weddings',
		'slug'          => 'weddings',
		'connection_id' => $connection_id,
		'remote_prefix' => 'weddings/',
	)
);
$storage_folder_id = (int) $storage_folder['id'];
$assign_local      = wpchill_folders_offload_seed_attachment( 204, '2024/02/ring.jpg', 'RING' );

$folder_service = new \WPChill\Folders\Folders\Folder_Service( $folders, $member_repo, $svc );
Folders_Controller::set_service( $folder_service );
Memberships_Controller::set_service( $memberships );

class WPChill_Folders_Assign_Test_Request {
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

$assigned = Memberships_Controller::assign_membership(
	new WPChill_Folders_Assign_Test_Request(
		array(
			'folder_id'   => $storage_folder_id,
			'object_id'   => 204,
			'object_type' => 'attachment',
		)
	)
);
wpchill_folders_offload_assert( ! wpchill_folders_offload_is_error( $assigned ), 'assign into storage-residence folder succeeds' );
wpchill_folders_offload_assert(
	isset( $store->objects['weddings/ring.jpg'] ) && 'RING' === $store->objects['weddings/ring.jpg']['body'],
	'assign of a local original copies onto the folder prefix destination key'
);
wpchill_folders_offload_assert(
	! isset( $store->objects['2024/02/ring.jpg'] ),
	'assign into storage-residence folder does not use uploads/YYYY/MM as the key'
);
wpchill_folders_offload_assert(
	'weddings/ring.jpg' === get_post_meta( 204, '_wp_attached_file', true ),
	'assign into storage-residence folder rewrites the attachment URL key'
);
wpchill_folders_offload_assert(
	! is_file( $assign_local ),
	'assign into storage-residence folder removes the local original after copy'
);

wpchill_folders_offload_rmdir( $GLOBALS['wpchill_folders_temp_dir'] );
wpchill_folders_offload_rmdir( $GLOBALS['wpchill_folders_uploads_dir'] );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed\n";
exit( 0 );
