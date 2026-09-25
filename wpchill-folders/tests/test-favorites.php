<?php
/**
 * CLI tests: Favorite star/unstar/list (per-site, foldable object).
 *
 * php wpchill-folders/tests/test-favorites.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_favorites_assert( $ok, $msg ) {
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
function wpchill_folders_favorites_is_error_like( $value ) {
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

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Favorites\Favorite_Service;
use WPChill\Folders\Favorites\In_Memory_Favorite_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;

$favorites = new Favorite_Service( new In_Memory_Favorite_Repository() );

$starred = $favorites->star(
	array(
		'object_id'   => 10,
		'object_type' => 'attachment',
	)
);
wpchill_folders_favorites_assert( ! wpchill_folders_favorites_is_error_like( $starred ), 'star returns payload' );
wpchill_folders_favorites_assert( true === $starred['is_favorite'], 'star marks is_favorite' );
wpchill_folders_favorites_assert( 10 === (int) $starred['object_id'], 'star echoes object_id' );

$list = $favorites->list_payload( 'attachment' );
wpchill_folders_favorites_assert( 1 === count( $list['favorites'] ), 'list has one favorite' );
wpchill_folders_favorites_assert( 10 === (int) $list['favorites'][0]['object_id'], 'list contains starred id' );
wpchill_folders_favorites_assert( 1 === (int) $list['count'], 'list count is 1' );

$again = $favorites->star(
	array(
		'object_id'   => 10,
		'object_type' => 'attachment',
	)
);
wpchill_folders_favorites_assert( ! wpchill_folders_favorites_is_error_like( $again ), 'restar is idempotent' );
wpchill_folders_favorites_assert( 1 === (int) $favorites->list_payload( 'attachment' )['count'], 'restar does not duplicate' );

$unstarred = $favorites->unstar(
	array(
		'object_id'   => 10,
		'object_type' => 'attachment',
	)
);
wpchill_folders_favorites_assert( ! wpchill_folders_favorites_is_error_like( $unstarred ), 'unstar returns payload' );
wpchill_folders_favorites_assert( false === $unstarred['is_favorite'], 'unstar clears is_favorite' );
wpchill_folders_favorites_assert( 0 === (int) $favorites->list_payload( 'attachment' )['count'], 'list empty after unstar' );

$bad = $favorites->star( array( 'object_id' => 0 ) );
wpchill_folders_favorites_assert( wpchill_folders_favorites_is_error_like( $bad ), 'star rejects invalid object_id' );

$provider = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 1,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 2,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 3,
			'object_type' => 'attachment',
		),
	)
);
$folders = new In_Memory_Folder_Repository();
$folders->insert(
	array(
		'name' => 'A',
		'slug' => 'a',
	)
);
$memberships = new Membership_Service(
	new In_Memory_Membership_Repository(),
	$folders,
	$provider
);
$fav_repo = new In_Memory_Favorite_Repository();
$fav_repo->star( 2, 'attachment' );
$fav_repo->star( 3, 'attachment' );
$memberships->set_favorites( $fav_repo );

$fav_list = $memberships->list_payload( 'favorites', 'attachment' );
wpchill_folders_favorites_assert( 'favorites' === $fav_list['folder'], 'objects list accepts favorites view' );
$fav_ids = array_map(
	static function ( $row ) {
		return (int) $row['object_id'];
	},
	$fav_list['objects']
);
sort( $fav_ids );
wpchill_folders_favorites_assert( array( 2, 3 ) === $fav_ids, 'favorites view returns starred objects only' );
wpchill_folders_favorites_assert( ! empty( $fav_list['objects'][0]['is_favorite'] ), 'favorites rows include is_favorite' );

$paged = $memberships->list_payload( 'all', 'attachment', 1, 2 );
wpchill_folders_favorites_assert( 2 === count( $paged['objects'] ), 'pagination limits page size' );
wpchill_folders_favorites_assert( 3 === (int) $paged['total'], 'pagination reports total' );
wpchill_folders_favorites_assert( 1 === (int) $paged['page'], 'pagination echoes page' );
wpchill_folders_favorites_assert( 2 === (int) $paged['per_page'], 'pagination echoes per_page' );

$page2 = $memberships->list_payload( 'all', 'attachment', 2, 2 );
wpchill_folders_favorites_assert( 1 === count( $page2['objects'] ), 'page 2 returns remainder' );

echo $failures ? "FAILED {$failures}\n" : "ALL PASS\n";
exit( $failures ? 1 : 0 );
