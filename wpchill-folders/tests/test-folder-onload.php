<?php
/**
 * CLI tests: folder onload (folder transfer).
 *
 * php wpchill-folders/tests/test-folder-onload.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_onload_assert( $ok, $msg ) {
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
function wpchill_folders_onload_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

/**
 * @param mixed $value Error value.
 * @return string
 */
function wpchill_folders_onload_error_code( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return (string) $value->get_error_code();
	}
	return isset( $value['code'] ) ? (string) $value['code'] : '';
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_options']  = array();
$GLOBALS['wpchill_folders_test_postmeta'] = array();
$GLOBALS['wpchill_folders_scheduled']     = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @return true
	 */
	function add_action() {
		return true;
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $key     Key.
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
	 * @param string $key   Key.
	 * @param mixed  $value Value.
	 * @return bool
	 */
	function update_option( $key, $value ) {
		$GLOBALS['wpchill_folders_test_options'][ $key ] = $value;
		return true;
	}
}

if ( ! function_exists( 'delete_option' ) ) {
	/**
	 * @param string $key Key.
	 * @return bool
	 */
	function delete_option( $key ) {
		unset( $GLOBALS['wpchill_folders_test_options'][ $key ] );
		return true;
	}
}

if ( ! function_exists( 'sanitize_title' ) ) {
	/**
	 * @param string $title Title.
	 * @return string
	 */
	function sanitize_title( $title ) {
		$title = strtolower( trim( $title ) );
		$title = preg_replace( '/[^a-z0-9]+/', '-', $title );
		return trim( (string) $title, '-' );
	}
}

if ( ! function_exists( 'sanitize_file_name' ) ) {
	/**
	 * @param string $name Name.
	 * @return string
	 */
	function sanitize_file_name( $name ) {
		return (string) $name;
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

if ( ! function_exists( 'wp_generate_uuid4' ) ) {
	/**
	 * @return string
	 */
	function wp_generate_uuid4() {
		return 'bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee';
	}
}

if ( ! function_exists( 'get_post_meta' ) ) {
	/**
	 * @param int    $id     Post id.
	 * @param string $key    Meta key.
	 * @param bool   $single Single.
	 * @return mixed
	 */
	function get_post_meta( $id, $key = '', $single = false ) {
		$id = (int) $id;
		if ( ! isset( $GLOBALS['wpchill_folders_test_postmeta'][ $id ][ $key ] ) ) {
			return $single ? '' : array();
		}
		$value = $GLOBALS['wpchill_folders_test_postmeta'][ $id ][ $key ];
		return $single ? $value : array( $value );
	}
}

if ( ! function_exists( 'update_post_meta' ) ) {
	/**
	 * @param int    $id    Post id.
	 * @param string $key   Meta key.
	 * @param mixed  $value Value.
	 * @return bool
	 */
	function update_post_meta( $id, $key, $value ) {
		$GLOBALS['wpchill_folders_test_postmeta'][ (int) $id ][ $key ] = $value;
		return true;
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

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\Folder_Transfer_Copier;
use WPChill\Folders\Storage\Folder_Transfer_Service;
use WPChill\Folders\Storage\Folder_Transfer_State;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Provider_Map_Repository;

/**
 * Fake copier for folder onload CLI tests.
 */
final class WPChill_Folders_Onload_Recording_Copier implements Folder_Transfer_Copier {

	/**
	 * @var array[]
	 */
	public $offload_calls = array();

	/**
	 * @var array[]
	 */
	public $onload_calls = array();

	/**
	 * @var string[] Remote keys deleted during onload.
	 */
	public $deleted_keys = array();

	/**
	 * @var int[]
	 */
	public $fail_onload_ids = array();

	/**
	 * @var In_Memory_Provider_Map_Repository
	 */
	private $maps;

	/**
	 * @var array<string, string> Bucket objects (key => body); unmanaged siblings stay here.
	 */
	public $bucket = array();

	/**
	 * @param In_Memory_Provider_Map_Repository $maps Maps.
	 */
	public function __construct( In_Memory_Provider_Map_Repository $maps ) {
		$this->maps = $maps;
	}

	/**
	 * {@inheritdoc}
	 */
	public function copy_offload( $connection_id, $attachment_id, $destination_key ) {
		$this->offload_calls[] = array(
			'connection_id'   => (string) $connection_id,
			'attachment_id'   => (int) $attachment_id,
			'destination_key' => (string) $destination_key,
		);
		return array(
			'attachment_id' => (int) $attachment_id,
			'key'           => (string) $destination_key,
		);
	}

	/**
	 * {@inheritdoc}
	 */
	public function copy_onload( $connection_id, $attachment_id, $remote_key ) {
		$attachment_id = (int) $attachment_id;
		$remote_key    = (string) $remote_key;
		if ( in_array( $attachment_id, $this->fail_onload_ids, true ) ) {
			return array(
				'code'    => 'wpchill_folders_onload_failed',
				'message' => 'forced fail',
			);
		}
		$this->onload_calls[] = array(
			'connection_id' => (string) $connection_id,
			'attachment_id' => $attachment_id,
			'remote_key'    => $remote_key,
		);
		unset( $this->bucket[ $remote_key ] );
		$this->deleted_keys[] = $remote_key;
		$this->maps->delete( $attachment_id );
		update_post_meta( $attachment_id, '_wp_attached_file', '2026/09/' . basename( $remote_key ) );
		return array(
			'attachment_id' => $attachment_id,
			'local_file'    => '2026/09/' . basename( $remote_key ),
		);
	}
}

$ref  = new ReflectionClass( \WPChill\Folders\Plugin::class );
$prop = $ref->getProperty( 'instance' );
$prop->setAccessible( true );
$prop->setValue( null, null );

wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => true,
	)
);

$conn_repo   = new In_Memory_Connection_Repository();
$connections = new Connection_Service( $conn_repo );
$connection  = $connections->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
wpchill_folders_onload_assert( is_array( $connection ) && ! empty( $connection['id'] ), 'connection create returns id' );
$connection_id = (string) $connection['id'];

$folder_repo = new In_Memory_Folder_Repository();
$member_repo = new In_Memory_Membership_Repository();
$state       = new Folder_Transfer_State();
$folders     = new Folder_Service( $folder_repo, $member_repo, $connections, $state );

$objects = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 401,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 402,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 403,
			'object_type' => 'attachment',
		),
	)
);
$memberships = new Membership_Service( $member_repo, $folder_repo, $objects );
$maps        = new In_Memory_Provider_Map_Repository();
$copier      = new WPChill_Folders_Onload_Recording_Copier( $maps );
$scheduler   = static function ( $hook ) {
	$GLOBALS['wpchill_folders_scheduled'][] = $hook;
};

$transfer = new Folder_Transfer_Service(
	$folders,
	$memberships,
	$connections,
	$maps,
	$copier,
	$state,
	$scheduler
);

$weddings = $folders->create(
	array(
		'name'          => 'Weddings',
		'connection_id' => $connection_id,
		'remote_prefix' => 'weddings/',
	)
);
wpchill_folders_onload_assert( is_array( $weddings ), 'storage Weddings folder creates' );
$weddings_id = (int) $weddings['id'];

$ceremony = $folders->create(
	array(
		'name'      => 'Ceremony',
		'parent_id' => $weddings_id,
	)
);
wpchill_folders_onload_assert(
	is_array( $ceremony )
		&& $connection_id === (string) $ceremony['connection_id']
		&& 'weddings/ceremony/' === (string) $ceremony['remote_prefix'],
	'Ceremony inherits storage residence under Weddings'
);
$ceremony_id = (int) $ceremony['id'];

update_post_meta( 401, '_wp_attached_file', 'weddings/a.jpg' );
update_post_meta( 402, '_wp_attached_file', 'weddings/ceremony/b.jpg' );
update_post_meta( 403, '_wp_attached_file', 'weddings/c.jpg' );

$maps->save(
	401,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'weddings/a.jpg',
	)
);
$maps->save(
	402,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'weddings/ceremony/b.jpg',
	)
);
$maps->save(
	403,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'weddings/c.jpg',
	)
);

$copier->bucket = array(
	'weddings/a.jpg'           => 'bytes-a',
	'weddings/ceremony/b.jpg'  => 'bytes-b',
	'weddings/c.jpg'           => 'bytes-c',
	'weddings/never-owned.txt' => 'unmanaged',
);

$memberships->assign(
	array(
		'folder_id' => $weddings_id,
		'object_id' => 401,
	)
);
$memberships->assign(
	array(
		'folder_id' => $ceremony_id,
		'object_id' => 402,
	)
);
$memberships->assign(
	array(
		'folder_id' => $weddings_id,
		'object_id' => 403,
	)
);

$local_collision = $folders->create( array( 'name' => 'Weddings' ) );
wpchill_folders_onload_assert( is_array( $local_collision ), 'local Weddings folder creates for collision' );

$blocked = $transfer->enqueue_folder_onload( $weddings_id );
wpchill_folders_onload_assert(
	wpchill_folders_onload_is_error( $blocked )
		&& 'wpchill_folders_transfer_name_collision' === wpchill_folders_onload_error_code( $blocked ),
	'local name collision rejects enqueue'
);
$weddings_still = $folders->find( $weddings_id );
wpchill_folders_onload_assert(
	is_array( $weddings_still ) && $connection_id === (string) $weddings_still['connection_id'],
	'name collision leaves residence unchanged'
);

$folders->delete( (int) $local_collision['id'] );

$enqueue = $transfer->enqueue_folder_onload( $weddings_id );
wpchill_folders_onload_assert( ! wpchill_folders_onload_is_error( $enqueue ), 'folder onload enqueues' );
wpchill_folders_onload_assert(
	isset( $enqueue['status'], $enqueue['type'] )
		&& 'running' === $enqueue['status']
		&& Folder_Transfer_Service::TYPE_FOLDER_ONLOAD === $enqueue['type']
		&& 3 === (int) $enqueue['total'],
	'folder onload starts running with three members'
);

$weddings_local = $folders->find( $weddings_id );
wpchill_folders_onload_assert(
	is_array( $weddings_local )
		&& null === $weddings_local['connection_id']
		&& null === $weddings_local['remote_prefix'],
	'residence returns local at enqueue'
);
$ceremony_local = $folders->find( $ceremony_id );
wpchill_folders_onload_assert(
	is_array( $ceremony_local )
		&& null === $ceremony_local['connection_id']
		&& $weddings_id === (int) $ceremony_local['parent_id'],
	'descendants return local and keep nesting under the onloaded root'
);

$tree_ids = array_column( $folders->list_tree(), 'id' );
wpchill_folders_onload_assert(
	in_array( $weddings_id, $tree_ids, true ),
	'after enqueue the folder is in the local tree'
);
wpchill_folders_onload_assert(
	0 === count( $folders->list_for_connection( $connection_id ) ),
	'after enqueue the folder is not under the connection'
);
wpchill_folders_onload_assert(
	true === $transfer->is_folder_locked( $weddings_id )
		&& true === $transfer->is_folder_locked( $ceremony_id ),
	'onload locks the folder and descendants'
);

$busy = $transfer->enqueue_folder_offload( $weddings_id, $connection_id );
wpchill_folders_onload_assert(
	wpchill_folders_onload_is_error( $busy )
		&& 'wpchill_folders_transfer_busy' === wpchill_folders_onload_error_code( $busy ),
	'second transfer enqueue is rejected while onload runs'
);

$batch = $transfer->process_next_batch( 25 );
wpchill_folders_onload_assert( is_array( $batch ) && 'done' === $batch['status'], 'process batch finishes onload' );
wpchill_folders_onload_assert( 3 === count( $copier->onload_calls ), 'onload copies all three members' );
wpchill_folders_onload_assert(
	null === $maps->find_by_attachment( 401 )
		&& null === $maps->find_by_attachment( 402 )
		&& null === $maps->find_by_attachment( 403 ),
	'member provider maps drop so URLs are local uploads'
);
wpchill_folders_onload_assert(
	'2026/09/a.jpg' === (string) get_post_meta( 401, '_wp_attached_file', true ),
	'member attached file is a local uploads path'
);
wpchill_folders_onload_assert(
	! isset( $copier->bucket['weddings/a.jpg'] )
		&& ! isset( $copier->bucket['weddings/ceremony/b.jpg'] )
		&& ! isset( $copier->bucket['weddings/c.jpg'] ),
	'member objects are gone from the bucket'
);
wpchill_folders_onload_assert(
	isset( $copier->bucket['weddings/never-owned.txt'] )
		&& 'unmanaged' === $copier->bucket['weddings/never-owned.txt'],
	'a never-ingested sibling key remains'
);
wpchill_folders_onload_assert(
	false === $transfer->is_folder_locked( $weddings_id ),
	'lock lifts when onload completes'
);

// Child-only onload while parent stays on the connection.
$folder_repo2 = new In_Memory_Folder_Repository();
$member_repo2 = new In_Memory_Membership_Repository();
$state2       = new Folder_Transfer_State();
$folders2     = new Folder_Service( $folder_repo2, $member_repo2, $connections, $state2 );
$objects2     = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 501,
			'object_type' => 'attachment',
		),
	)
);
$memberships2 = new Membership_Service( $member_repo2, $folder_repo2, $objects2 );
$maps2        = new In_Memory_Provider_Map_Repository();
$copier2      = new WPChill_Folders_Onload_Recording_Copier( $maps2 );
$transfer2    = new Folder_Transfer_Service(
	$folders2,
	$memberships2,
	$connections,
	$maps2,
	$copier2,
	$state2,
	$scheduler
);

$parent2 = $folders2->create(
	array(
		'name'          => 'Reception Parent',
		'connection_id' => $connection_id,
		'remote_prefix' => 'reception-parent/',
	)
);
$child2 = $folders2->create(
	array(
		'name'      => 'Reception',
		'parent_id' => (int) $parent2['id'],
	)
);
$parent2_id = (int) $parent2['id'];
$child2_id  = (int) $child2['id'];

update_post_meta( 501, '_wp_attached_file', 'reception-parent/reception/r.jpg' );
$maps2->save(
	501,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'reception-parent/reception/r.jpg',
	)
);
$copier2->bucket['reception-parent/reception/r.jpg'] = 'bytes-r';
$memberships2->assign(
	array(
		'folder_id' => $child2_id,
		'object_id' => 501,
	)
);

$child_enqueue = $transfer2->enqueue_folder_onload( $child2_id );
wpchill_folders_onload_assert( ! wpchill_folders_onload_is_error( $child_enqueue ), 'child-only onload enqueues' );
$child_after = $folders2->find( $child2_id );
wpchill_folders_onload_assert(
	is_array( $child_after )
		&& null === $child_after['connection_id']
		&& null === $child_after['parent_id'],
	'onload of a child while parent stays on the connection places the child at local root'
);
$parent_after = $folders2->find( $parent2_id );
wpchill_folders_onload_assert(
	is_array( $parent_after ) && $connection_id === (string) $parent_after['connection_id'],
	'parent remains on the connection during child-only onload'
);

$transfer2->process_next_batch( 25 );

// Cancel mid-onload.
$folder_repo3 = new In_Memory_Folder_Repository();
$member_repo3 = new In_Memory_Membership_Repository();
$state3       = new Folder_Transfer_State();
$folders3     = new Folder_Service( $folder_repo3, $member_repo3, $connections, $state3 );
$objects3     = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 601,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 602,
			'object_type' => 'attachment',
		),
	)
);
$memberships3 = new Membership_Service( $member_repo3, $folder_repo3, $objects3 );
$maps3        = new In_Memory_Provider_Map_Repository();
$copier3      = new WPChill_Folders_Onload_Recording_Copier( $maps3 );
$transfer3    = new Folder_Transfer_Service(
	$folders3,
	$memberships3,
	$connections,
	$maps3,
	$copier3,
	$state3,
	$scheduler
);

$album = $folders3->create(
	array(
		'name'          => 'Cancel Album',
		'connection_id' => $connection_id,
		'remote_prefix' => 'cancel-album/',
	)
);
$album_id = (int) $album['id'];
update_post_meta( 601, '_wp_attached_file', 'cancel-album/one.jpg' );
update_post_meta( 602, '_wp_attached_file', 'cancel-album/two.jpg' );
$maps3->save(
	601,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'cancel-album/one.jpg',
	)
);
$maps3->save(
	602,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'cancel-album/two.jpg',
	)
);
$copier3->bucket['cancel-album/one.jpg'] = 'one';
$copier3->bucket['cancel-album/two.jpg'] = 'two';
$memberships3->assign(
	array(
		'folder_id' => $album_id,
		'object_id' => 601,
	)
);
$memberships3->assign(
	array(
		'folder_id' => $album_id,
		'object_id' => 602,
	)
);

$cancel_enqueue = $transfer3->enqueue_folder_onload( $album_id );
wpchill_folders_onload_assert( ! wpchill_folders_onload_is_error( $cancel_enqueue ), 'cancel fixture onload enqueues' );
$partial = $transfer3->process_next_batch( 1 );
wpchill_folders_onload_assert(
	is_array( $partial ) && 'running' === $partial['status'] && 1 === (int) $partial['processed'],
	'one member downloads before cancel'
);
wpchill_folders_onload_assert(
	null === $maps3->find_by_attachment( 601 ),
	'already-downloaded member is local before cancel'
);

$cancelled = $transfer3->cancel();
wpchill_folders_onload_assert( ! wpchill_folders_onload_is_error( $cancelled ), 'cancel mid-onload succeeds' );
wpchill_folders_onload_assert(
	false === $transfer3->is_folder_locked( $album_id ),
	'cancel mid-onload lifts the lock'
);
wpchill_folders_onload_assert(
	null === $maps3->find_by_attachment( 601 )
		&& null !== $maps3->find_by_attachment( 602 ),
	'cancel leaves already-downloaded members local; remaining stay mapped'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
