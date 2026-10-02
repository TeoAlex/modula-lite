<?php
/**
 * CLI tests: un-ingest (remove from WordPress) and delete from bucket.
 *
 * php wpchill-folders/tests/test-cloud-delete.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_cloud_delete_assert( $ok, $msg ) {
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
function wpchill_folders_cloud_delete_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_actions']     = array();
$GLOBALS['wpchill_folders_test_filters']     = array();
$GLOBALS['wpchill_folders_test_options']     = array();
$GLOBALS['wpchill_folders_insert_posts']     = 0;
$GLOBALS['wpchill_folders_test_posts']       = array();
$GLOBALS['wpchill_folders_test_postmeta']    = array();
$GLOBALS['wpchill_folders_next_post_id']     = 100;
$GLOBALS['wpchill_folders_deleted_posts']    = array();
$GLOBALS['wpchill_folders_attachment_meta']  = array();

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

function remove_filter( $hook, $callback, $priority = 10 ) {
	$GLOBALS['wpchill_folders_test_filters'] = array_values( array_filter( $GLOBALS['wpchill_folders_test_filters'], static function ( $row ) use ( $hook, $callback, $priority ) { return $row['hook'] !== $hook || $row['callback'] !== $callback || $row['priority'] !== $priority; } ) );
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

if ( ! function_exists( 'wp_delete_attachment' ) ) {
	/**
	 * @param int  $attachment_id Attachment id.
	 * @param bool $force_delete  Force delete.
	 * @return true
	 */
	function wp_delete_attachment( $attachment_id, $force_delete = false ) {
		$attachment_id = (int) $attachment_id;
		if ( ! empty( $GLOBALS['cloud_delete_refuse'] ) ) { return false; }
		$GLOBALS['wpchill_folders_deleted_posts'][] = $attachment_id;
		unset( $GLOBALS['wpchill_folders_test_posts'][ $attachment_id ] );
		unset( $GLOBALS['wpchill_folders_test_postmeta'][ $attachment_id ] );
		unset( $GLOBALS['wpchill_folders_attachment_meta'][ $attachment_id ] );
		unset( $force_delete );
		return true;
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

if ( ! function_exists( 'delete_post_meta' ) ) {
	/**
	 * @param int    $post_id Post id.
	 * @param string $key     Meta key.
	 * @return bool
	 */
	function delete_post_meta( $post_id, $key ) {
		$post_id = (int) $post_id;
		if ( isset( $GLOBALS['wpchill_folders_test_postmeta'][ $post_id ][ $key ] ) ) {
			unset( $GLOBALS['wpchill_folders_test_postmeta'][ $post_id ][ $key ] );
			return true;
		}
		return false;
	}
}

if ( ! function_exists( 'wp_get_attachment_metadata' ) ) {
	/**
	 * @param int $attachment_id Attachment id.
	 * @return array|false
	 */
	function wp_get_attachment_metadata( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		return isset( $GLOBALS['wpchill_folders_attachment_meta'][ $attachment_id ] )
			? $GLOBALS['wpchill_folders_attachment_meta'][ $attachment_id ]
			: false;
	}
}

if ( ! function_exists( 'wp_update_attachment_metadata' ) ) {
	/**
	 * @param int   $attachment_id Attachment id.
	 * @param array $data          Metadata.
	 * @return bool
	 */
	function wp_update_attachment_metadata( $attachment_id, $data ) {
		$GLOBALS['wpchill_folders_attachment_meta'][ (int) $attachment_id ] = $data;
		return true;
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
	 * @param mixed  $autoload Autoload.
	 * @return bool
	 */
	function update_option( $key, $value, $autoload = null ) {
		$GLOBALS['wpchill_folders_test_options'][ $key ] = $value;
		unset( $autoload );
		return true;
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Rest\Cloud_Delete_Controller;
use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;
use WPChill\Folders\Storage\Cloud_Delete_Service;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Object_Store;
use WPChill\Folders\Storage\In_Memory_Provider_Map_Repository;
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
wpchill_folders_cloud_delete_assert( true === $booted, 'init with storage entitlement succeeds' );

$repo = new In_Memory_Connection_Repository();
$svc  = new Connection_Service( $repo );
Connections_Controller::set_service( $svc );

$folders     = new In_Memory_Folder_Repository();
$folder      = $folders->insert(
	array(
		'name' => 'Vacation',
		'slug' => 'vacation',
	)
);
$folder_id   = (int) $folder['id'];
$member_repo = new In_Memory_Membership_Repository();
$memberships = new Membership_Service(
	$member_repo,
	$folders,
	new In_Memory_Foldable_Object_Provider( array() )
);

$maps   = new In_Memory_Provider_Map_Repository();
$store  = new In_Memory_Object_Store();
$ingest = new Ingest_Service( $svc, $maps, $memberships );
Source_Groups_Controller::set_ingest_service( $ingest );
Source_Groups_Controller::set_provider_maps( $maps );
Cloud_Delete_Controller::set_service( new Cloud_Delete_Service( $maps, $memberships, $store, $svc ) );

$created = $svc->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
wpchill_folders_cloud_delete_assert( is_array( $created ) && ! empty( $created['id'] ), 'connection create returns id' );
$connection_id = (string) $created['id'];
$connection    = $svc->find( $connection_id );

$store->put( $connection, 'cat.jpg', 'original-bytes', 'image/jpeg' );

$ingested = $ingest->ingest( $connection_id, 'cat.jpg', $folder_id );
wpchill_folders_cloud_delete_assert( ! wpchill_folders_cloud_delete_is_error( $ingested ), 'ingest succeeds for un-ingest fixture' );
$attachment_id = (int) $ingested['attachment_id'];

/**
 * Test request stub.
 */
class WPChill_Folders_Cloud_Delete_Test_Request {
	/**
	 * @var array
	 */
	private $params;

	/**
	 * @param array $params Params.
	 */
	public function __construct( array $params ) {
		$this->params = $params;
	}

	/**
	 * @param string $key Key.
	 * @return mixed
	 */
	public function get_param( $key ) {
		return isset( $this->params[ $key ] ) ? $this->params[ $key ] : null;
	}
}

$uningest = Cloud_Delete_Controller::uningest_payload(
	new WPChill_Folders_Cloud_Delete_Test_Request(
		array(
			'id' => $attachment_id,
		)
	)
);
wpchill_folders_cloud_delete_assert( ! wpchill_folders_cloud_delete_is_error( $uningest ), 'un-ingest payload succeeds' );
wpchill_folders_cloud_delete_assert(
	in_array( $attachment_id, $GLOBALS['wpchill_folders_deleted_posts'], true ),
	'un-ingest removes the WordPress attachment'
);
wpchill_folders_cloud_delete_assert(
	null === $maps->find_by_attachment( $attachment_id ),
	'un-ingest removes the provider map'
);
wpchill_folders_cloud_delete_assert(
	null === $maps->find_attachment_id( $connection_id, 'cat.jpg' ),
	'un-ingest clears the key index so the object is no longer ingested'
);
wpchill_folders_cloud_delete_assert(
	null === $member_repo->folder_for_object( $attachment_id, 'attachment' ),
	'un-ingest clears media folder membership'
);
wpchill_folders_cloud_delete_assert(
	isset( $store->objects['cat.jpg'] ),
	'un-ingest leaves the bucket object in place'
);

$store->put( $connection, 'dog.jpg', 'dog-bytes', 'image/jpeg' );
$dog = $ingest->ingest( $connection_id, 'dog.jpg' );
wpchill_folders_cloud_delete_assert( ! wpchill_folders_cloud_delete_is_error( $dog ), 'ingest succeeds for delete-from-bucket fixture' );
$dog_id = (int) $dog['attachment_id'];

$deleted = Cloud_Delete_Controller::delete_from_bucket_payload(
	new WPChill_Folders_Cloud_Delete_Test_Request(
		array(
			'id' => $dog_id,
		)
	)
);
wpchill_folders_cloud_delete_assert( ! wpchill_folders_cloud_delete_is_error( $deleted ), 'delete-from-bucket payload succeeds' );
wpchill_folders_cloud_delete_assert(
	in_array( $dog_id, $GLOBALS['wpchill_folders_deleted_posts'], true ),
	'delete from bucket removes the WordPress attachment'
);
wpchill_folders_cloud_delete_assert(
	null === $maps->find_by_attachment( $dog_id ),
	'delete from bucket removes the provider map'
);
wpchill_folders_cloud_delete_assert(
	! isset( $store->objects['dog.jpg'] ),
	'delete from bucket removes the remote object'
);
wpchill_folders_cloud_delete_assert(
	isset( $store->objects['cat.jpg'] ),
	'delete from bucket does not remove unrelated keys'
);

$local_id = (int) wp_insert_attachment(
	array(
		'post_mime_type' => 'image/jpeg',
		'post_title'     => 'local',
		'post_status'    => 'inherit',
	)
);
$never = Cloud_Delete_Controller::delete_from_bucket_payload(
	new WPChill_Folders_Cloud_Delete_Test_Request(
		array(
			'id' => $local_id,
		)
	)
);
wpchill_folders_cloud_delete_assert(
	wpchill_folders_cloud_delete_is_error( $never ),
	'delete from bucket rejects a never-ingested attachment'
);
$never_uningest = Cloud_Delete_Controller::uningest_payload(
	new WPChill_Folders_Cloud_Delete_Test_Request(
		array(
			'id' => $local_id,
		)
	)
);
wpchill_folders_cloud_delete_assert(
	wpchill_folders_cloud_delete_is_error( $never_uningest ),
	'un-ingest rejects a never-ingested attachment'
);
wpchill_folders_cloud_delete_assert(
	isset( $GLOBALS['wpchill_folders_test_posts'][ $local_id ] ),
	'never-ingested attachment is left in WordPress'
);

$store->put( $connection, 'album/bird.jpg', 'bird-bytes', 'image/jpeg' );
$store->put( $connection, 'album/bird-150x150.jpg', 'thumb-bytes', 'image/jpeg' );
$bird = $ingest->ingest( $connection_id, 'album/bird.jpg' );
wpchill_folders_cloud_delete_assert( ! wpchill_folders_cloud_delete_is_error( $bird ), 'ingest succeeds for sized-object fixture' );
$bird_id = (int) $bird['attachment_id'];
wp_update_attachment_metadata(
	$bird_id,
	array(
		'file'  => 'album/bird.jpg',
		'sizes' => array(
			'thumbnail' => array(
				'file' => 'bird-150x150.jpg',
			),
		),
	)
);

$bird_deleted = Cloud_Delete_Controller::delete_from_bucket_payload(
	new WPChill_Folders_Cloud_Delete_Test_Request(
		array(
			'id' => $bird_id,
		)
	)
);
wpchill_folders_cloud_delete_assert( ! wpchill_folders_cloud_delete_is_error( $bird_deleted ), 'delete-from-bucket with sizes succeeds' );
wpchill_folders_cloud_delete_assert(
	! isset( $store->objects['album/bird.jpg'] ) && ! isset( $store->objects['album/bird-150x150.jpg'] ),
	'delete from bucket removes the original and generated size keys'
);

// A WordPress refusal must happen before any provider bytes disappear.
$store->put( $connection, 'refused.jpg', 'retained', 'image/jpeg' );
$refused = $ingest->ingest( $connection_id, 'refused.jpg' );
$GLOBALS['cloud_delete_refuse'] = true;
$refusal = Cloud_Delete_Controller::delete_from_bucket_payload( new WPChill_Folders_Cloud_Delete_Test_Request( array( 'id' => $refused['attachment_id'] ) ) );
$GLOBALS['cloud_delete_refuse'] = false;
wpchill_folders_cloud_delete_assert( wpchill_folders_cloud_delete_is_error( $refusal ) && isset( $store->objects['refused.jpg'] ) && $maps->find_by_attachment( $refused['attachment_id'] ) && isset( $GLOBALS['wpchill_folders_test_posts'][ $refused['attachment_id'] ] ), 'WordPress refusal preserves remote bytes, mapping and attachment' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
