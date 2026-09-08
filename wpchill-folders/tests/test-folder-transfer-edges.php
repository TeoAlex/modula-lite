<?php
/**
 * CLI tests: folder offload edges (recursive, child-only root, prefix collision).
 *
 * php wpchill-folders/tests/test-folder-transfer-edges.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_xfer_edges_assert( $ok, $msg ) {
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
function wpchill_folders_xfer_edges_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

/**
 * @param mixed $value Value.
 * @return string
 */
function wpchill_folders_xfer_edges_error_code( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return (string) $value->get_error_code();
	}
	return is_array( $value ) && isset( $value['code'] ) ? (string) $value['code'] : '';
}

/**
 * @param array[] $tree Nested list_tree nodes.
 * @param int     $id   Folder id.
 * @return array|null
 */
function wpchill_folders_xfer_edges_tree_node( array $tree, $id ) {
	foreach ( $tree as $node ) {
		if ( ! is_array( $node ) ) {
			continue;
		}
		if ( (int) $node['id'] === (int) $id ) {
			return $node;
		}
		if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
			$found = wpchill_folders_xfer_edges_tree_node( $node['children'], $id );
			if ( null !== $found ) {
				return $found;
			}
		}
	}
	return null;
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_options']  = array();
$GLOBALS['wpchill_folders_test_actions']  = array();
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
		return 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff';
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
use WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter;

/**
 * Fake copier for folder transfer edge CLI tests.
 */
final class WPChill_Folders_Edges_Transfer_Copier implements Folder_Transfer_Copier {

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
		unset( $connection_id );
		$this->maps->delete( (int) $attachment_id );
		return array(
			'attachment_id' => (int) $attachment_id,
			'remote_key'    => (string) $remote_key,
		);
	}
}

/**
 * @param callable|null $list_adapter_factory Optional live-list factory.
 * @return array{folders:Folder_Service,memberships:Membership_Service,transfer:Folder_Transfer_Service,copier:WPChill_Folders_Edges_Transfer_Copier,connection_id:string}
 */
function wpchill_folders_xfer_edges_stack( $list_adapter_factory = null ) {
	$GLOBALS['wpchill_folders_test_options'] = array();
	$GLOBALS['wpchill_folders_scheduled']    = array();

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
	$copier      = new WPChill_Folders_Edges_Transfer_Copier( $maps );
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
		$scheduler,
		$list_adapter_factory
	);

	return array(
		'folders'        => $folders,
		'memberships'    => $memberships,
		'transfer'       => $transfer,
		'copier'         => $copier,
		'connection_id'  => $connection_id,
	);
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

$stack         = wpchill_folders_xfer_edges_stack();
$folders       = $stack['folders'];
$memberships   = $stack['memberships'];
$transfer      = $stack['transfer'];
$copier        = $stack['copier'];
$connection_id = $stack['connection_id'];

$weddings = $folders->create(
	array(
		'name' => 'Weddings',
		'slug' => 'weddings',
	)
);
wpchill_folders_xfer_edges_assert( is_array( $weddings ), 'local Weddings folder creates' );
$weddings_id = (int) $weddings['id'];

$ceremony = $folders->create(
	array(
		'name'      => 'Ceremony',
		'parent_id' => $weddings_id,
	)
);
wpchill_folders_xfer_edges_assert( is_array( $ceremony ), 'local Ceremony folder creates under Weddings' );
$ceremony_id = (int) $ceremony['id'];

$reception = $folders->create(
	array(
		'name'      => 'Reception',
		'parent_id' => $ceremony_id,
	)
);
wpchill_folders_xfer_edges_assert( is_array( $reception ), 'local Reception folder creates under Ceremony' );
$reception_id = (int) $reception['id'];

update_post_meta( 401, '_wp_attached_file', '2024/01/vow.jpg' );
update_post_meta( 402, '_wp_attached_file', '2024/01/kiss.jpg' );
update_post_meta( 403, '_wp_attached_file', '2024/01/cake.jpg' );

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
		'folder_id' => $reception_id,
		'object_id' => 403,
	)
);

$enqueue = $transfer->enqueue_folder_offload( $weddings_id, $connection_id );
wpchill_folders_xfer_edges_assert( ! wpchill_folders_xfer_edges_is_error( $enqueue ), 'recursive folder offload enqueues' );
wpchill_folders_xfer_edges_assert(
	is_array( $enqueue ) && 3 === (int) $enqueue['total'],
	'recursive offload queues members from Weddings, Ceremony, and Reception'
);

$weddings_after  = $folders->find( $weddings_id );
$ceremony_after  = $folders->find( $ceremony_id );
$reception_after = $folders->find( $reception_id );

wpchill_folders_xfer_edges_assert(
	is_array( $weddings_after )
		&& $connection_id === (string) $weddings_after['connection_id']
		&& 'weddings/' === (string) $weddings_after['remote_prefix']
		&& null === $weddings_after['parent_id'],
	'Weddings residence is weddings/ at the connection root'
);
wpchill_folders_xfer_edges_assert(
	is_array( $ceremony_after )
		&& $connection_id === (string) $ceremony_after['connection_id']
		&& 'weddings/ceremony/' === (string) $ceremony_after['remote_prefix']
		&& $weddings_id === (int) $ceremony_after['parent_id'],
	'Ceremony nested prefix matches the tree under Weddings'
);
wpchill_folders_xfer_edges_assert(
	is_array( $reception_after )
		&& $connection_id === (string) $reception_after['connection_id']
		&& 'weddings/ceremony/reception/' === (string) $reception_after['remote_prefix']
		&& $ceremony_id === (int) $reception_after['parent_id'],
	'Reception nested prefix matches the tree under Ceremony'
);

$local_tree = $folders->list_tree();
wpchill_folders_xfer_edges_assert(
	null === wpchill_folders_xfer_edges_tree_node( $local_tree, $weddings_id )
		&& null === wpchill_folders_xfer_edges_tree_node( $local_tree, $ceremony_id )
		&& null === wpchill_folders_xfer_edges_tree_node( $local_tree, $reception_id ),
	'offloaded tree leaves the local media folder list'
);

$on_connection = $folders->list_for_connection( $connection_id );
$on_ids        = array_map( 'intval', array_column( $on_connection, 'id' ) );
wpchill_folders_xfer_edges_assert(
	in_array( $weddings_id, $on_ids, true )
		&& in_array( $ceremony_id, $on_ids, true )
		&& in_array( $reception_id, $on_ids, true ),
	'Weddings, Ceremony, and Reception appear under the connection'
);
wpchill_folders_xfer_edges_assert(
	true === $transfer->is_folder_locked( $ceremony_id )
		&& true === $transfer->is_folder_locked( $reception_id ),
	'descendant folders lock with the recursive transfer'
);

$batch = $transfer->process_next_batch( 25 );
wpchill_folders_xfer_edges_assert( is_array( $batch ) && 'done' === $batch['status'], 'recursive process batch finishes' );

$keys = array();
foreach ( $copier->calls as $call ) {
	$keys[ (int) $call['attachment_id'] ] = (string) $call['destination_key'];
}
wpchill_folders_xfer_edges_assert(
	isset( $keys[401], $keys[402], $keys[403] )
		&& 'weddings/vow.jpg' === $keys[401]
		&& 'weddings/ceremony/kiss.jpg' === $keys[402]
		&& 'weddings/ceremony/reception/cake.jpg' === $keys[403],
	'members land under nested prefixes matching the tree'
);

$child_stack         = wpchill_folders_xfer_edges_stack();
$child_folders       = $child_stack['folders'];
$child_memberships   = $child_stack['memberships'];
$child_transfer      = $child_stack['transfer'];
$child_copier        = $child_stack['copier'];
$child_connection_id = $child_stack['connection_id'];

$local_weddings = $child_folders->create( array( 'name' => 'Weddings' ) );
wpchill_folders_xfer_edges_assert( is_array( $local_weddings ), 'child-only: local Weddings creates' );
$local_weddings_id = (int) $local_weddings['id'];

$local_ceremony = $child_folders->create(
	array(
		'name'      => 'Ceremony',
		'parent_id' => $local_weddings_id,
	)
);
wpchill_folders_xfer_edges_assert( is_array( $local_ceremony ), 'child-only: Ceremony creates under local Weddings' );
$local_ceremony_id = (int) $local_ceremony['id'];

$local_reception = $child_folders->create(
	array(
		'name'      => 'Reception',
		'parent_id' => $local_ceremony_id,
	)
);
wpchill_folders_xfer_edges_assert( is_array( $local_reception ), 'child-only: Reception creates under Ceremony' );
$local_reception_id = (int) $local_reception['id'];

update_post_meta( 401, '_wp_attached_file', '2024/02/aisle.jpg' );
update_post_meta( 402, '_wp_attached_file', '2024/02/toast.jpg' );
$child_memberships->assign(
	array(
		'folder_id' => $local_ceremony_id,
		'object_id' => 401,
	)
);
$child_memberships->assign(
	array(
		'folder_id' => $local_reception_id,
		'object_id' => 402,
	)
);

$child_enqueue = $child_transfer->enqueue_folder_offload( $local_ceremony_id, $child_connection_id );
wpchill_folders_xfer_edges_assert( ! wpchill_folders_xfer_edges_is_error( $child_enqueue ), 'child-only folder offload enqueues' );

$ceremony_only = $child_folders->find( $local_ceremony_id );
$weddings_still = $child_folders->find( $local_weddings_id );
wpchill_folders_xfer_edges_assert(
	is_array( $ceremony_only )
		&& $child_connection_id === (string) $ceremony_only['connection_id']
		&& 'ceremony/' === (string) $ceremony_only['remote_prefix']
		&& null === $ceremony_only['parent_id'],
	'offloading Ceremony only uses ceremony/ at the connection root'
);
$reception_only = $child_folders->find( $local_reception_id );
wpchill_folders_xfer_edges_assert(
	is_array( $reception_only )
		&& $child_connection_id === (string) $reception_only['connection_id']
		&& 'ceremony/reception/' === (string) $reception_only['remote_prefix']
		&& $local_ceremony_id === (int) $reception_only['parent_id'],
	'child-only offload moves Ceremony descendants under ceremony/'
);
wpchill_folders_xfer_edges_assert(
	is_array( $weddings_still )
		&& null === $weddings_still['connection_id']
		&& null === $weddings_still['remote_prefix'],
	'Weddings stays local when only Ceremony is offloaded'
);

$child_tree     = $child_folders->list_tree();
$weddings_node  = wpchill_folders_xfer_edges_tree_node( $child_tree, $local_weddings_id );
$ceremony_local = wpchill_folders_xfer_edges_tree_node( $child_tree, $local_ceremony_id );
$reception_local = wpchill_folders_xfer_edges_tree_node( $child_tree, $local_reception_id );
wpchill_folders_xfer_edges_assert(
	is_array( $weddings_node ) && null === $ceremony_local && null === $reception_local,
	'local Weddings no longer lists Ceremony'
);
wpchill_folders_xfer_edges_assert(
	is_array( $weddings_node )
		&& ( ! isset( $weddings_node['children'] ) || array() === $weddings_node['children'] ),
	'local Weddings children do not include a phantom Ceremony row'
);

$child_on_connection = $child_folders->list_for_connection( $child_connection_id );
$child_on_ids        = array_map( 'intval', array_column( $child_on_connection, 'id' ) );
wpchill_folders_xfer_edges_assert(
	in_array( $local_ceremony_id, $child_on_ids, true )
		&& in_array( $local_reception_id, $child_on_ids, true )
		&& ! in_array( $local_weddings_id, $child_on_ids, true ),
	'Ceremony and Reception appear under the connection; Weddings does not'
);

$child_batch = $child_transfer->process_next_batch( 25 );
wpchill_folders_xfer_edges_assert(
	is_array( $child_batch ) && 'done' === $child_batch['status'],
	'child-only process batch finishes'
);
$child_keys = array();
foreach ( $child_copier->calls as $call ) {
	$child_keys[ (int) $call['attachment_id'] ] = (string) $call['destination_key'];
}
wpchill_folders_xfer_edges_assert(
	isset( $child_keys[401], $child_keys[402] )
		&& 'ceremony/aisle.jpg' === $child_keys[401]
		&& 'ceremony/reception/toast.jpg' === $child_keys[402],
	'Ceremony members land under ceremony/, not weddings/ceremony/'
);

$unmanaged_factory = static function () {
	return new In_Memory_Source_Group_List_Adapter(
		array(
			'' => array(
				array(
					'key'      => 'weddings/',
					'name'     => 'Weddings',
					'kind'     => 'prefix',
					'ingested' => false,
				),
			),
		)
	);
};

$collide_stack         = wpchill_folders_xfer_edges_stack( $unmanaged_factory );
$collide_folders       = $collide_stack['folders'];
$collide_transfer      = $collide_stack['transfer'];
$collide_connection_id = $collide_stack['connection_id'];

$collide_local = $collide_folders->create( array( 'name' => 'Weddings' ) );
wpchill_folders_xfer_edges_assert( is_array( $collide_local ), 'collision: local Weddings creates' );
$collide_id = (int) $collide_local['id'];

$collide_enqueue = $collide_transfer->enqueue_folder_offload( $collide_id, $collide_connection_id );
wpchill_folders_xfer_edges_assert(
	wpchill_folders_xfer_edges_is_error( $collide_enqueue )
		&& 'wpchill_folders_prefix_exists' === wpchill_folders_xfer_edges_error_code( $collide_enqueue ),
	'enqueue refuses when unmanaged Weddings/ already exists on the connection'
);

$collide_after = $collide_folders->find( $collide_id );
wpchill_folders_xfer_edges_assert(
	is_array( $collide_after )
		&& null === $collide_after['connection_id']
		&& null === $collide_after['remote_prefix']
		&& null === $collide_after['parent_id'],
	'refused enqueue leaves local Weddings residence unchanged'
);
wpchill_folders_xfer_edges_assert(
	1 === count( $collide_folders->list_tree() )
		&& $collide_id === (int) $collide_folders->list_tree()[0]['id'],
	'refused enqueue keeps Weddings in the local tree'
);
wpchill_folders_xfer_edges_assert(
	array() === $collide_folders->list_for_connection( $collide_connection_id ),
	'refused enqueue does not place Weddings under the connection'
);
wpchill_folders_xfer_edges_assert(
	null === $collide_transfer->status(),
	'refused enqueue does not start a folder transfer'
);

$taken_stack         = wpchill_folders_xfer_edges_stack();
$taken_folders       = $taken_stack['folders'];
$taken_transfer      = $taken_stack['transfer'];
$taken_connection_id = $taken_stack['connection_id'];

$existing = $taken_folders->create(
	array(
		'name'          => 'Weddings',
		'connection_id' => $taken_connection_id,
	)
);
wpchill_folders_xfer_edges_assert(
	is_array( $existing ) && 'weddings/' === $existing['remote_prefix'],
	'another media folder already lives at weddings/'
);

$local_same_slug = $taken_folders->create( array( 'name' => 'Weddings' ) );
wpchill_folders_xfer_edges_assert( is_array( $local_same_slug ), 'local Weddings with the same destination prefix creates' );
$local_same_slug_id = (int) $local_same_slug['id'];

$taken_enqueue = $taken_transfer->enqueue_folder_offload( $local_same_slug_id, $taken_connection_id );
wpchill_folders_xfer_edges_assert(
	wpchill_folders_xfer_edges_is_error( $taken_enqueue )
		&& 'wpchill_folders_prefix_exists' === wpchill_folders_xfer_edges_error_code( $taken_enqueue ),
	'enqueue refuses when another media folder already has that remote prefix'
);

$taken_after = $taken_folders->find( $local_same_slug_id );
wpchill_folders_xfer_edges_assert(
	is_array( $taken_after ) && null === $taken_after['connection_id'] && null === $taken_after['remote_prefix'],
	'refused other-folder collision leaves local residence unchanged'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
