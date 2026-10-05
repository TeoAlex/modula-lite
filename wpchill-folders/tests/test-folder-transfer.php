<?php
/**
 * CLI tests: folder transfer (folder offload happy path).
 *
 * php wpchill-folders/tests/test-folder-transfer.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_xfer_assert( $ok, $msg ) {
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
function wpchill_folders_xfer_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_options'] = array();
$GLOBALS['wpchill_folders_test_actions'] = array();
$GLOBALS['wpchill_folders_test_postmeta'] = array();
$GLOBALS['wpchill_folders_scheduled']    = array();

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
		return 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
	}
}

if ( ! function_exists( 'get_post_meta' ) ) {
	/**
	 * @param int    $id   Post id.
	 * @param string $key  Meta key.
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
 * Fake copier for folder transfer CLI tests.
 */
final class WPChill_Folders_Recording_Transfer_Copier implements Folder_Transfer_Copier {

	/**
	 * @var array[]
	 */
	public $calls = array();

	/**
	 * @var int[]
	 */
	public $fail_ids = array();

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
		if ( in_array( $attachment_id, $this->fail_ids, true ) ) {
			return array(
				'code'    => 'wpchill_folders_offload_failed',
				'message' => 'forced fail',
			);
		}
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
		unset( $connection_id );
		$this->maps->delete( (int) $attachment_id );
		return array(
			'attachment_id' => (int) $attachment_id,
			'remote_key'    => (string) $remote_key,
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
wpchill_folders_xfer_assert( is_array( $connection ) && ! empty( $connection['id'] ), 'connection create returns id' );
$connection_id = (string) $connection['id'];

$folder_repo = new In_Memory_Folder_Repository();
$member_repo = new In_Memory_Membership_Repository();
$state       = new Folder_Transfer_State();
$folders     = new Folder_Service( $folder_repo, $member_repo, $connections, $state );

$objects = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 301,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 302,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 303,
			'object_type' => 'attachment',
		),
	)
);
$memberships = new Membership_Service( $member_repo, $folder_repo, $objects );
$maps        = new In_Memory_Provider_Map_Repository();
$copier      = new WPChill_Folders_Recording_Transfer_Copier( $maps );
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
		'name' => 'Weddings',
		'slug' => 'weddings',
	)
);
wpchill_folders_xfer_assert( is_array( $weddings ), 'local Weddings folder creates' );
$weddings_id = (int) $weddings['id'];

update_post_meta( 301, '_wp_attached_file', '2024/01/a.jpg' );
update_post_meta( 302, '_wp_attached_file', '2024/01/b.jpg' );
update_post_meta( 303, '_wp_attached_file', '2024/01/c.jpg' );

$memberships->assign(
	array(
		'folder_id' => $weddings_id,
		'object_id' => 301,
	)
);
$memberships->assign(
	array(
		'folder_id' => $weddings_id,
		'object_id' => 302,
	)
);
$memberships->assign(
	array(
		'folder_id' => $weddings_id,
		'object_id' => 303,
	)
);

$empty = $folders->create( array( 'name' => 'Empty Album' ) );
wpchill_folders_xfer_assert( is_array( $empty ), 'empty local folder creates' );
$empty_id = (int) $empty['id'];

$empty_enqueue = $transfer->enqueue_folder_offload( $empty_id, $connection_id );
wpchill_folders_xfer_assert( ! wpchill_folders_xfer_is_error( $empty_enqueue ), 'empty folder offload enqueues' );
wpchill_folders_xfer_assert(
	isset( $empty_enqueue['status'] ) && 'done' === $empty_enqueue['status'],
	'empty folder offload is done immediately'
);
$empty_after = $folders->find( $empty_id );
wpchill_folders_xfer_assert(
	is_array( $empty_after )
		&& $connection_id === (string) $empty_after['connection_id']
		&& 'empty-album/' === (string) $empty_after['remote_prefix'],
	'empty folder residence flips under the connection at enqueue'
);
wpchill_folders_xfer_assert(
	0 === count( $folders->list_tree() ) || ! in_array( $empty_id, array_column( $folders->list_tree(), 'id' ), true ),
	'empty offloaded folder leaves the local tree'
);
wpchill_folders_xfer_assert(
	1 === count( $folders->list_for_connection( $connection_id ) )
		|| in_array( $empty_id, array_column( $folders->list_for_connection( $connection_id ), 'id' ), true ),
	'empty offloaded folder appears under the connection'
);

$enqueue = $transfer->enqueue_folder_offload( $weddings_id, $connection_id );
wpchill_folders_xfer_assert( ! wpchill_folders_xfer_is_error( $enqueue ), 'folder offload enqueues' );
wpchill_folders_xfer_assert(
	isset( $enqueue['status'] ) && 'running' === $enqueue['status'] && 3 === (int) $enqueue['total'],
	'folder offload starts running with three members'
);
wpchill_folders_xfer_assert(
	in_array( Folder_Transfer_Service::HOOK_PROCESS, $GLOBALS['wpchill_folders_scheduled'], true ),
	'folder offload schedules the process hook (not Action Scheduler tables)'
);

$weddings_after = $folders->find( $weddings_id );
wpchill_folders_xfer_assert(
	is_array( $weddings_after )
		&& $connection_id === (string) $weddings_after['connection_id']
		&& 'weddings/' === (string) $weddings_after['remote_prefix']
		&& null === $weddings_after['parent_id'],
	'residence flips at enqueue under FolderName/'
);
wpchill_folders_xfer_assert(
	true === $transfer->is_folder_locked( $weddings_id ),
	'folder is locked while the transfer runs'
);

$rename_blocked = $folders->rename( $weddings_id, 'Renamed' );
wpchill_folders_xfer_assert(
	wpchill_folders_xfer_is_error( $rename_blocked ),
	'rename is blocked while the folder is transferring'
);

$second = $transfer->enqueue_folder_offload( $weddings_id, $connection_id );
wpchill_folders_xfer_assert(
	wpchill_folders_xfer_is_error( $second )
		&& ( is_object( $second ) ? 'wpchill_folders_transfer_busy' === $second->get_error_code() : 'wpchill_folders_transfer_busy' === $second['code'] ),
	'second transfer enqueue is rejected while one runs'
);

$copier->fail_ids = array( 302 );
$batch            = $transfer->process_next_batch( 25 );
wpchill_folders_xfer_assert( is_array( $batch ) && 'done' === $batch['status'], 'process batch finishes the job' );
wpchill_folders_xfer_assert(
	2 === count( $copier->calls ),
	'failed member is skipped and later members still run'
);
wpchill_folders_xfer_assert(
	isset( $copier->calls[0]['destination_key'] )
		&& 'weddings/a.jpg' === $copier->calls[0]['destination_key']
		&& 'weddings/c.jpg' === $copier->calls[1]['destination_key'],
	'members land under FolderName/, not the original uploads path'
);
wpchill_folders_xfer_assert(
	1 === (int) $batch['failed'] && 2 === (int) $batch['processed'],
	'status counts failed and processed members'
);
wpchill_folders_xfer_assert(
	false === $transfer->is_folder_locked( $weddings_id ),
	'lock lifts when the transfer completes'
);

wpchill_folders_xfer_assert( method_exists( $transfer, 'retained_status' ) && 'done' === $transfer->retained_status( $enqueue['id'] )['status'], 'completed transfer is recoverable by its original id' );

$maps->delete( 301 );
$maps->delete( 303 );
$copier->calls    = array();
$copier->fail_ids = array();

$maps->save(
	301,
	array(
		'connection_id' => $connection_id,
		'bucket'        => 'photos',
		'key'           => 'weddings/a.jpg',
	)
);

$again = $transfer->enqueue_folder_offload( $weddings_id, $connection_id );
wpchill_folders_xfer_assert( ! wpchill_folders_xfer_is_error( $again ), 'retry enqueue is allowed after completion' );
wpchill_folders_xfer_assert( 'running' === $again['status'], 'retry starts a running transfer' );

$partial = $transfer->process_next_batch( 1 );
wpchill_folders_xfer_assert(
	is_array( $partial ) && 'running' === $partial['status'] && 1 === (int) $partial['skipped'],
	'retry skips already mapped members'
);

$cancelled = $transfer->cancel();
wpchill_folders_xfer_assert( ! wpchill_folders_xfer_is_error( $cancelled ), 'cancel succeeds' );
wpchill_folders_xfer_assert(
	'cancelled' === $cancelled['status'],
	'cancel reports cancelled status'
);
wpchill_folders_xfer_assert(
	false === $transfer->is_folder_locked( $weddings_id ),
	'cancel lifts the lock'
);
wpchill_folders_xfer_assert(
	null === $transfer->status(),
	'cancel clears the active transfer'
);

$weddings_still = $folders->find( $weddings_id );
wpchill_folders_xfer_assert(
	is_array( $weddings_still ) && $connection_id === (string) $weddings_still['connection_id'],
	'cancel does not roll back residence or already-copied members'
);


// An acquired storage mutex means the prior worker is no longer performing this item.
$abandoned = array( 'id' => 'abandoned-copy', 'status' => 'running', 'type' => 'folder_offload', 'folder_id' => $weddings_id, 'locked_folder_ids' => array( $weddings_id ), 'members' => array( array( 'attachment_id' => 302 ) ), 'cursor' => 0, 'in_flight' => 0, 'processed' => 0, 'failed' => 0, 'skipped' => 0, 'total' => 1, 'results' => array() );
$state->save( $abandoned );
$interrupted = $transfer->cancel( 'abandoned-copy' );
wpchill_folders_xfer_assert( 'uncertain' === $interrupted['results'][0]['status'] && 0 === $interrupted['remaining'], 'cancel retains the uncertain copied member rather than reporting untouched work' );
$abandoned['id'] = 'abandoned-initialization';
$abandoned['status'] = 'initializing';
unset( $abandoned['in_flight'] );
$state->save( $abandoned );
$interrupted = $transfer->cancel( 'abandoned-initialization' );
wpchill_folders_xfer_assert( 'cancelled' === $interrupted['status'] && ! $state->has_active(), 'interrupted initialization can cancel without permanently blocking the queue' );
$archive = get_option( 'wpchill_folders_transfer_result_abandoned-copy' );
$archive['expires_at'] = time() - 1;
update_option( 'wpchill_folders_transfer_result_abandoned-copy', $archive );
wpchill_folders_xfer_assert( 'expired' === $transfer->retained_status( 'abandoned-copy' )['status'], 'expired results retain an explicit tombstone' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
