<?php
/**
 * CLI tests: media folder residence on a storage connection via Folder_Service.
 *
 * php wpchill-folders/tests/test-folder-residence.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_residence_assert( $ok, $msg ) {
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
function wpchill_folders_residence_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @return true
	 */
	function add_action() {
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

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;

$folder_repo      = new In_Memory_Folder_Repository();
$connection_repo  = new In_Memory_Connection_Repository();
$connections      = new Connection_Service( $connection_repo );
$service          = new Folder_Service( $folder_repo, null, $connections );

$connection = $connections->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
wpchill_folders_residence_assert( is_array( $connection ) && ! empty( $connection['id'] ), 'storage connection create returns id' );

$local = $service->create( array( 'name' => 'Hero Shots' ) );
wpchill_folders_residence_assert( is_array( $local ), 'create without connection returns array' );
wpchill_folders_residence_assert( null === $local['connection_id'], 'local media folder has no connection id' );
wpchill_folders_residence_assert( null === $local['remote_prefix'], 'local media folder has no remote prefix' );
wpchill_folders_residence_assert( null === $local['parent_id'], 'local media folder is a local-tree root' );

$tree = $service->list_tree();
wpchill_folders_residence_assert( 1 === count( $tree ) && (int) $local['id'] === (int) $tree[0]['id'], 'list_tree includes the local media folder' );

$http_before = isset( $GLOBALS['wpchill_folders_test_http'] ) ? count( $GLOBALS['wpchill_folders_test_http'] ) : 0;

$weddings = $service->create(
	array(
		'name'          => 'Weddings',
		'connection_id' => $connection['id'],
	)
);
wpchill_folders_residence_assert( is_array( $weddings ), 'create with a connection returns array' );
wpchill_folders_residence_assert( (string) $connection['id'] === (string) $weddings['connection_id'], 'storage-residence folder stores the connection id' );
wpchill_folders_residence_assert( 'weddings/' === $weddings['remote_prefix'], 'storage-residence folder uses a bucket-root remote prefix named from the folder' );
wpchill_folders_residence_assert( null === $weddings['parent_id'], 'storage-residence folder is not nested under a local parent' );

$http_after = isset( $GLOBALS['wpchill_folders_test_http'] ) ? count( $GLOBALS['wpchill_folders_test_http'] ) : 0;
wpchill_folders_residence_assert( $http_before === $http_after, 'empty storage-residence folder does not Put an object' );

$tree_after = $service->list_tree();
wpchill_folders_residence_assert( 1 === count( $tree_after ) && (int) $local['id'] === (int) $tree_after[0]['id'], 'list_tree stays local-residence only' );

$on_connection = $service->list_for_connection( $connection['id'] );
wpchill_folders_residence_assert( 1 === count( $on_connection ), 'list_for_connection has the storage-residence folder' );
wpchill_folders_residence_assert( (int) $weddings['id'] === (int) $on_connection[0]['id'], 'list_for_connection returns that media folder' );

$nested_http_before = isset( $GLOBALS['wpchill_folders_test_http'] ) ? count( $GLOBALS['wpchill_folders_test_http'] ) : 0;
$summer             = $service->create(
	array(
		'name'      => 'Summer',
		'parent_id' => (int) $weddings['id'],
	)
);
wpchill_folders_residence_assert( is_array( $summer ) && ! wpchill_folders_residence_is_error( $summer ), 'create under a storage-residence parent returns array' );
wpchill_folders_residence_assert( is_array( $summer ) && (string) $connection['id'] === (string) $summer['connection_id'], 'nested subfolder inherits the parent connection id' );
wpchill_folders_residence_assert( is_array( $summer ) && 'weddings/summer/' === $summer['remote_prefix'], 'nested subfolder stores a nested remote prefix' );
wpchill_folders_residence_assert( is_array( $summer ) && (int) $weddings['id'] === (int) $summer['parent_id'], 'nested subfolder keeps the storage-residence parent id' );
$nested_http_after = isset( $GLOBALS['wpchill_folders_test_http'] ) ? count( $GLOBALS['wpchill_folders_test_http'] ) : 0;
wpchill_folders_residence_assert( $nested_http_before === $nested_http_after, 'empty nested storage-residence folder does not Put an object' );

$nested_dup = $service->create(
	array(
		'name'      => 'Summer',
		'parent_id' => (int) $weddings['id'],
	)
);
wpchill_folders_residence_assert( wpchill_folders_residence_is_error( $nested_dup ), 'create rejects a duplicate nested remote prefix on the same connection' );

$missing = $service->create(
	array(
		'name'          => 'Ghost',
		'connection_id' => 'not-a-connection',
	)
);
wpchill_folders_residence_assert( wpchill_folders_residence_is_error( $missing ), 'create rejects an unknown storage connection' );

$duplicate = $service->create(
	array(
		'name'          => 'Weddings',
		'connection_id' => $connection['id'],
	)
);
wpchill_folders_residence_assert( wpchill_folders_residence_is_error( $duplicate ), 'create rejects a duplicate remote prefix on the same connection' );

$member_repo       = new In_Memory_Membership_Repository();
$claim_service     = new Folder_Service( $folder_repo, $member_repo, $connections );
$claim_http_before = isset( $GLOBALS['wpchill_folders_test_http'] ) ? count( $GLOBALS['wpchill_folders_test_http'] ) : 0;
$claimed           = $claim_service->create(
	array(
		'name'          => 'Engagements',
		'connection_id' => $connection['id'],
		'remote_prefix' => 'Engagements/',
	)
);
wpchill_folders_residence_assert( is_array( $claimed ) && ! wpchill_folders_residence_is_error( $claimed ), 'Add as media folder creates a media folder for an unmanaged prefix' );
wpchill_folders_residence_assert( is_array( $claimed ) && (string) $connection['id'] === (string) $claimed['connection_id'], 'claimed media folder stores the connection id' );
wpchill_folders_residence_assert( is_array( $claimed ) && 'Engagements/' === $claimed['remote_prefix'], 'claimed media folder keeps the unmanaged prefix as residence' );
wpchill_folders_residence_assert( is_array( $claimed ) && null === $claimed['parent_id'], 'claimed bucket-root media folder has no parent' );
$claim_http_after = isset( $GLOBALS['wpchill_folders_test_http'] ) ? count( $GLOBALS['wpchill_folders_test_http'] ) : 0;
wpchill_folders_residence_assert( $claim_http_before === $claim_http_after, 'Add as media folder does not Put or ingest objects' );
wpchill_folders_residence_assert(
	is_array( $claimed ) && array() === $member_repo->object_ids_in_folder( (int) $claimed['id'] ),
	'after Add as media folder, keys under the prefix are not members'
);

$claim_collision = $claim_service->create(
	array(
		'name'          => 'Weddings again',
		'connection_id' => $connection['id'],
		'remote_prefix' => 'weddings/',
	)
);
wpchill_folders_residence_assert( wpchill_folders_residence_is_error( $claim_collision ), 'Add as media folder rejects a prefix that already has a media folder' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
