<?php
/**
 * CLI tests: offload transfer (browser → provider), then ingest, then sizes.
 *
 * php wpchill-folders/tests/test-offload-transfer.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_transfer_assert( $ok, $msg ) {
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
function wpchill_folders_transfer_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

/**
 * @param string $dir Directory.
 * @return string[] Absolute file paths.
 */
function wpchill_folders_transfer_list_files( $dir ) {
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
function wpchill_folders_transfer_rmdir( $dir ) {
	if ( ! is_dir( $dir ) ) {
		return;
	}
	foreach ( wpchill_folders_transfer_list_files( $dir ) as $file ) {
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
$GLOBALS['wpchill_folders_temp_dir']            = sys_get_temp_dir() . '/wpchill-offload-temp-' . uniqid( '', true );
$GLOBALS['wpchill_folders_uploads_dir']         = sys_get_temp_dir() . '/wpchill-offload-uploads-' . uniqid( '', true );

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
		return '33333333-3333-4333-8333-333333333333';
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

use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Object_Store;
use WPChill\Folders\Storage\In_Memory_Provider_Map_Repository;
use WPChill\Folders\Storage\Ingest_Service;
use WPChill\Folders\Storage\Offload_Transfer_Service;
use WPChill\Folders\Storage\S3_Compatible_Object_Store;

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
wpchill_folders_transfer_assert( true === $booted, 'init with storage entitlement succeeds' );

$repo = new In_Memory_Connection_Repository();
$svc  = new Connection_Service( $repo );
Connections_Controller::set_service( $svc );

$maps   = new In_Memory_Provider_Map_Repository();
$ingest = new Ingest_Service( $svc, $maps );
$store  = new In_Memory_Object_Store();
$xfer   = new Offload_Transfer_Service( $ingest, $store, $svc );
Source_Groups_Controller::set_ingest_service( $ingest );
Source_Groups_Controller::set_transfer_service( $xfer );

$created = $svc->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
wpchill_folders_transfer_assert( is_array( $created ) && ! empty( $created['id'] ), 'connection create returns id' );
$connection_id = $created['id'];

class WPChill_Folders_Transfer_Test_Request {
	/**
	 * @var array
	 */
	private $params;

	/**
	 * @var array
	 */
	private $files;

	/**
	 * @param array $params Params.
	 * @param array $files  File params.
	 */
	public function __construct( array $params = array(), array $files = array() ) {
		$this->params = $params;
		$this->files  = $files;
	}

	/**
	 * @param string $key Key.
	 * @return mixed
	 */
	public function get_param( $key ) {
		return array_key_exists( $key, $this->params ) ? $this->params[ $key ] : null;
	}

	/**
	 * @return array
	 */
	public function get_file_params() {
		return $this->files;
	}
}

$source = $GLOBALS['wpchill_folders_temp_dir'] . '/php-upload-cat.jpg';
file_put_contents( $source, 'ORIGINAL' );

$GLOBALS['wpchill_folders_insert_posts']        = 0;
$GLOBALS['wpchill_folders_media_handle_upload'] = 0;

$result = Source_Groups_Controller::transfer_payload(
	new WPChill_Folders_Transfer_Test_Request(
		array(
			'id'         => $connection_id,
			'parent_key' => 'vacation/',
		),
		array(
			'async-upload' => array(
				'name'     => 'cat.jpg',
				'type'     => 'image/jpeg',
				'tmp_name' => $source,
				'error'    => 0,
				'size'     => 8,
			),
		)
	)
);

wpchill_folders_transfer_assert( ! wpchill_folders_transfer_is_error( $result ), 'transfer payload succeeds' );
wpchill_folders_transfer_assert(
	0 === $GLOBALS['wpchill_folders_media_handle_upload'],
	'offload transfer does not call media_handle_upload'
);
wpchill_folders_transfer_assert(
	isset( $result['attachment_id'] ) && (int) $result['attachment_id'] > 0,
	'transfer returns an attachment id'
);
wpchill_folders_transfer_assert(
	isset( $result['key'] ) && 'vacation/cat.jpg' === $result['key'],
	'object key is the selected remote prefix plus the filename'
);

$attachment_id = (int) $result['attachment_id'];
wpchill_folders_transfer_assert(
	1 === $GLOBALS['wpchill_folders_insert_posts'],
	'transfer reuses ingest (one attachment post)'
);

$attached = get_post_meta( $attachment_id, '_wp_attached_file', true );
wpchill_folders_transfer_assert(
	'vacation/cat.jpg' === $attached,
	'canonical _wp_attached_file stays the remote key after transfer'
);

$map = get_post_meta( $attachment_id, '_wpchill_storage', true );
wpchill_folders_transfer_assert(
	is_array( $map )
		&& $connection_id === $map['connection_id']
		&& 'photos' === $map['bucket']
		&& 'vacation/cat.jpg' === $map['key'],
	'ingest provider map is stored on the transferred attachment'
);

wpchill_folders_transfer_assert(
	isset( $store->objects['vacation/cat.jpg'] )
		&& 'ORIGINAL' === $store->objects['vacation/cat.jpg']['body'],
	'original bytes are on the storage connection'
);
wpchill_folders_transfer_assert(
	isset( $store->objects['vacation/cat-150x150.jpg'] )
		&& 'SIZE' === $store->objects['vacation/cat-150x150.jpg']['body'],
	'generated image size is pushed to the connection'
);

$meta = wp_get_attachment_metadata( $attachment_id );
wpchill_folders_transfer_assert(
	is_array( $meta )
		&& isset( $meta['sizes']['thumbnail']['file'] )
		&& 'cat-150x150.jpg' === $meta['sizes']['thumbnail']['file'],
	'attachment metadata records sizes'
);

$uploads_files = wpchill_folders_transfer_list_files( $GLOBALS['wpchill_folders_uploads_dir'] );
wpchill_folders_transfer_assert(
	array() === $uploads_files,
	'original is not left in uploads/ (temp only)'
);

$temp_files = wpchill_folders_transfer_list_files( $GLOBALS['wpchill_folders_temp_dir'] );
wpchill_folders_transfer_assert(
	array() === $temp_files,
	'working temp original and sizes are deleted after push'
);

$missing = Source_Groups_Controller::transfer_payload(
	new WPChill_Folders_Transfer_Test_Request(
		array(
			'id'         => 'missing-connection',
			'parent_key' => '',
		),
		array(
			'file' => array(
				'name'     => 'gone.jpg',
				'type'     => 'image/jpeg',
				'tmp_name' => $GLOBALS['wpchill_folders_temp_dir'] . '/missing.jpg',
				'error'    => 0,
				'size'     => 1,
			),
		)
	)
);
wpchill_folders_transfer_assert(
	wpchill_folders_transfer_is_error( $missing ),
	'transfer rejects an unknown storage connection'
);

$no_file = Source_Groups_Controller::transfer_payload(
	new WPChill_Folders_Transfer_Test_Request(
		array(
			'id'         => $connection_id,
			'parent_key' => 'vacation/',
		)
	)
);
wpchill_folders_transfer_assert(
	wpchill_folders_transfer_is_error( $no_file ),
	'transfer rejects a request without a file'
);

$GLOBALS['wpchill_folders_test_http'] = array();
$s3_store                             = new S3_Compatible_Object_Store();
$put                                  = $s3_store->put(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	),
	'vacation/cat.jpg',
	'ORIGINAL',
	'image/jpeg'
);
wpchill_folders_transfer_assert( true === $put, 'S3 object store PUT succeeds' );
wpchill_folders_transfer_assert(
	isset( $GLOBALS['wpchill_folders_test_http'][0]['args']['method'] )
		&& 'PUT' === $GLOBALS['wpchill_folders_test_http'][0]['args']['method']
		&& isset( $GLOBALS['wpchill_folders_test_http'][0]['args']['body'] )
		&& 'ORIGINAL' === $GLOBALS['wpchill_folders_test_http'][0]['args']['body'],
	'S3 adapter PUTs the object body to the provider'
);
$put_url = isset( $GLOBALS['wpchill_folders_test_http'][0]['url'] )
	? (string) $GLOBALS['wpchill_folders_test_http'][0]['url']
	: '';
wpchill_folders_transfer_assert(
	false !== strpos( $put_url, 'vacation/cat.jpg' ) || false !== strpos( $put_url, 'vacation%2Fcat.jpg' ),
	'S3 PUT targets the remote object key'
);
$put_headers = isset( $GLOBALS['wpchill_folders_test_http'][0]['args']['headers'] )
	? $GLOBALS['wpchill_folders_test_http'][0]['args']['headers']
	: array();
$put_acl = '';
foreach ( $put_headers as $header_name => $header_value ) {
	if ( 'x-amz-acl' === strtolower( (string) $header_name ) ) {
		$put_acl = (string) $header_value;
		break;
	}
}
wpchill_folders_transfer_assert(
	'public-read' === $put_acl,
	'S3 PUT sends public-read ACL so unsigned object URLs work in the browser'
);

wpchill_folders_transfer_rmdir( $GLOBALS['wpchill_folders_temp_dir'] );
wpchill_folders_transfer_rmdir( $GLOBALS['wpchill_folders_uploads_dir'] );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
