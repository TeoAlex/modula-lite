<?php
/**
 * CLI tests: entire-library folder transfer.
 *
 * php wpchill-folders/tests/test-folder-library-transfer.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_libxfer_assert( $ok, $msg ) {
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
function wpchill_folders_libxfer_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

/**
 * @param mixed $value Error value.
 * @return string
 */
function wpchill_folders_libxfer_error_code( $value ) {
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
		return 'cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee';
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
 * Fake copier for library transfer CLI tests.
 */
final class WPChill_Folders_Library_Recording_Copier implements Folder_Transfer_Copier {

	/**
	 * @var array[]
	 */
	public $calls = array();

	/**
	 * @var In_Memory_Provider_Map_Repository
	 */
	private $maps;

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
		$attachment_id = (int) $attachment_id;
		$this->calls[] = array(
			'connection_id'   => (string) $connection_id,
			'attachment_id'   => $attachment_id,
			'destination_key' => (string) $destination_key,
		);
		$this->maps->save(
			$attachment_id,
			array(
				'connection_id' => (string) $connection_id,
				'bucket'        => 'photos',
				'key'           => (string) $destination_key,
			)
		);
		return array(
			'attachment_id' => $attachment_id,
			'key'           => (string) $destination_key,
		);
	}

	/**
	 * {@inheritdoc}
	 */
	public function copy_onload( $connection_id, $attachment_id, $remote_key ) {
		unset( $connection_id, $attachment_id, $remote_key );
		return array(
			'code'    => 'wpchill_folders_onload_unexpected',
			'message' => 'onload not expected in library test',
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
wpchill_folders_libxfer_assert( is_array( $connection ) && ! empty( $connection['id'] ), 'connection create returns id' );
$connection_id = (string) $connection['id'];

$folder_repo = new In_Memory_Folder_Repository();
$member_repo = new In_Memory_Membership_Repository();
$state       = new Folder_Transfer_State();
$folders     = new Folder_Service( $folder_repo, $member_repo, $connections, $state );

$objects = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 701,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 702,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 703,
			'object_type' => 'attachment',
		),
	)
);
$memberships = new Membership_Service( $member_repo, $folder_repo, $objects );
$maps        = new In_Memory_Provider_Map_Repository();
$copier      = new WPChill_Folders_Library_Recording_Copier( $maps );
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

$album = $folders->create( array( 'name' => 'Local Album' ) );
wpchill_folders_libxfer_assert( is_array( $album ), 'local album creates' );
$album_id = (int) $album['id'];

update_post_meta( 701, '_wp_attached_file', '2024/01/one.jpg' );
update_post_meta( 702, '_wp_attached_file', '2024/02/two.jpg' );
update_post_meta( 703, '_wp_attached_file', '2024/03/three.jpg' );

$memberships->assign(
	array(
		'folder_id' => $album_id,
		'object_id' => 701,
	)
);
// 702 and 703 stay uncategorized (still in All).

$enqueue = $transfer->enqueue_library( $connection_id );
wpchill_folders_libxfer_assert( ! wpchill_folders_libxfer_is_error( $enqueue ), 'entire-library enqueue succeeds' );
wpchill_folders_libxfer_assert(
	isset( $enqueue['type'], $enqueue['status'], $enqueue['total'] )
		&& Folder_Transfer_Service::TYPE_LIBRARY === $enqueue['type']
		&& 'running' === $enqueue['status']
		&& 3 === (int) $enqueue['total']
		&& null === $enqueue['folder_id'],
	'library transfer reports type library with all attachments and no folder id'
);

$album_during = $folders->find( $album_id );
wpchill_folders_libxfer_assert(
	is_array( $album_during )
		&& null === $album_during['connection_id']
		&& null === $album_during['remote_prefix'],
	'media folders remain local after entire-library enqueue'
);
wpchill_folders_libxfer_assert(
	false === $transfer->is_folder_locked( $album_id ),
	'library transfer does not lock media folders'
);

$busy = $transfer->enqueue_folder_offload( $album_id, $connection_id );
wpchill_folders_libxfer_assert(
	wpchill_folders_libxfer_is_error( $busy )
		&& 'wpchill_folders_transfer_busy' === wpchill_folders_libxfer_error_code( $busy ),
	'a running library transfer causes folder offload enqueue to fail with the one-transfer error'
);

$batch = $transfer->process_next_batch( 25 );
wpchill_folders_libxfer_assert( is_array( $batch ) && 'done' === $batch['status'], 'library process batch finishes' );
wpchill_folders_libxfer_assert( 3 === count( $copier->calls ), 'library copies three attachments' );
wpchill_folders_libxfer_assert(
	'2024/01/one.jpg' === $copier->calls[0]['destination_key']
		&& '2024/02/two.jpg' === $copier->calls[1]['destination_key']
		&& '2024/03/three.jpg' === $copier->calls[2]['destination_key'],
	'destination keys stay the uploads-relative path'
);

$album_after = $folders->find( $album_id );
wpchill_folders_libxfer_assert(
	is_array( $album_after ) && null === $album_after['connection_id'],
	'media folders remain local after entire-library completes'
);
wpchill_folders_libxfer_assert(
	in_array( $album_id, array_column( $folders->list_tree(), 'id' ), true ),
	'local album stays in the local tree after library transfer'
);

// One-transfer lock: running folder offload blocks library enqueue.
$folder_repo2 = new In_Memory_Folder_Repository();
$member_repo2 = new In_Memory_Membership_Repository();
$state2       = new Folder_Transfer_State();
$folders2     = new Folder_Service( $folder_repo2, $member_repo2, $connections, $state2 );
$objects2     = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 801,
			'object_type' => 'attachment',
		),
	)
);
$memberships2 = new Membership_Service( $member_repo2, $folder_repo2, $objects2 );
$maps2        = new In_Memory_Provider_Map_Repository();
$copier2      = new WPChill_Folders_Library_Recording_Copier( $maps2 );
$transfer2    = new Folder_Transfer_Service(
	$folders2,
	$memberships2,
	$connections,
	$maps2,
	$copier2,
	$state2,
	$scheduler
);

$local = $folders2->create( array( 'name' => 'Busy Album' ) );
$local_id = (int) $local['id'];
update_post_meta( 801, '_wp_attached_file', '2024/04/busy.jpg' );
$memberships2->assign(
	array(
		'folder_id' => $local_id,
		'object_id' => 801,
	)
);

$offload = $transfer2->enqueue_folder_offload( $local_id, $connection_id );
wpchill_folders_libxfer_assert( ! wpchill_folders_libxfer_is_error( $offload ), 'folder offload enqueues for lock fixture' );

$blocked = $transfer2->enqueue_library( $connection_id );
wpchill_folders_libxfer_assert(
	wpchill_folders_libxfer_is_error( $blocked )
		&& 'wpchill_folders_transfer_busy' === wpchill_folders_libxfer_error_code( $blocked ),
	'a running folder offload causes entire-library enqueue to fail with the one-transfer error'
);

// A later source edit must fail that member rather than silently copying newer bytes.
$state->clear();
$fresh_maps = new In_Memory_Provider_Map_Repository();
$fresh_copier = new WPChill_Folders_Library_Recording_Copier( $fresh_maps );
$fresh_transfer = new Folder_Transfer_Service( $folders, $memberships, $connections, $fresh_maps, $fresh_copier, $state, $scheduler );
$fresh_transfer->enqueue_library( $connection_id );
update_post_meta( 701, '_wp_attached_file', '2024/01/intervening.jpg' );
$conflict = $fresh_transfer->process_next_batch();
wpchill_folders_libxfer_assert( 1 === $conflict['failed'] && 2 === $conflict['processed'] && 'source_changed' === $conflict['results'][0]['code'], 'library detects a source change after admission and reports partial per-item results' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
