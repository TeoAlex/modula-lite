<?php
/**
 * CLI tests: collections are coloured labels, not media folders.
 *
 * php wpchill-folders/tests/test-collections.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_collections_assert( $ok, $msg ) {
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
function wpchill_folders_collections_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Collections\Collection_Service;
use WPChill\Folders\Collections\In_Memory_Collection_Repository;
use WPChill\Folders\Folders\Folder_Color;
use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;

$palette = Folder_Color::palette();
wpchill_folders_collections_assert( count( $palette ) >= 2, 'palette has more than one colour' );
wpchill_folders_collections_assert( '#d63638' === $palette[0], 'first palette colour is red' );

$collections = new Collection_Service( new In_Memory_Collection_Repository() );
$created     = $collections->create( array( 'name' => 'Hero' ) );
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $created ), 'create returns a collection' );
wpchill_folders_collections_assert( 'Hero' === $created['name'], 'create keeps the name' );
wpchill_folders_collections_assert( $palette[0] === $created['color'], 'omitted colour defaults to the first palette colour' );
wpchill_folders_collections_assert( ! array_key_exists( 'parent_id', $created ), 'a collection has no parent' );
wpchill_folders_collections_assert( ! array_key_exists( 'connection_id', $created ), 'a collection has no folder residence' );
wpchill_folders_collections_assert( ! array_key_exists( 'remote_prefix', $created ), 'a collection has no remote prefix' );

$nested = $collections->create(
	array(
		'name'      => 'Nested',
		'parent_id' => (int) $created['id'],
	)
);
wpchill_folders_collections_assert( wpchill_folders_collections_is_error( $nested ), 'a collection cannot be nested' );

$remote = $collections->create(
	array(
		'name'          => 'Remote',
		'connection_id' => 'conn-1',
		'remote_prefix' => 'hero/',
	)
);
wpchill_folders_collections_assert( wpchill_folders_collections_is_error( $remote ), 'a collection cannot take folder residence' );

$colored = $collections->create(
	array(
		'name'  => 'Selects',
		'color' => '#2271b1',
	)
);
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $colored ), 'create accepts a palette colour' );
wpchill_folders_collections_assert( '#2271b1' === $colored['color'], 'create stores the palette colour' );

$bad_color = $collections->create(
	array(
		'name'  => 'Nope',
		'color' => '#ffffff',
	)
);
wpchill_folders_collections_assert( wpchill_folders_collections_is_error( $bad_color ), 'create rejects a colour outside the palette' );

$folders_repo = new In_Memory_Folder_Repository();
$members_repo = new In_Memory_Membership_Repository();
$folders      = new Folder_Service( $folders_repo, $members_repo );
$folder       = $folders->create( array( 'name' => 'Weddings' ) );
$members      = new Membership_Service(
	$members_repo,
	$folders_repo,
	new In_Memory_Foldable_Object_Provider(
		array(
			array(
				'object_id'   => 10,
				'object_type' => 'attachment',
			),
		)
	)
);
$assigned = $members->assign(
	array(
		'folder_id'   => (int) $folder['id'],
		'object_id'   => 10,
		'object_type' => 'attachment',
	)
);
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $assigned ), 'object keeps a single media folder' );

$labeled = $collections->label(
	array(
		'collection_id' => (int) $created['id'],
		'object_id'      => 10,
	)
);
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $labeled ), 'label returns a payload' );
wpchill_folders_collections_assert( true === $labeled['labeled'], 'label marks the object' );
$also = $collections->label(
	array(
		'collection_id' => (int) $colored['id'],
		'object_id'      => 10,
	)
);
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $also ), 'a second collection label is allowed' );
$on_object = $collections->collection_ids_for_object( 10, 'attachment' );
sort( $on_object );
$expected_ids = array( (int) $created['id'], (int) $colored['id'] );
sort( $expected_ids );
wpchill_folders_collections_assert( $expected_ids === $on_object, 'an object can carry 0..N collections' );
wpchill_folders_collections_assert(
	(int) $folder['id'] === (int) $members_repo->folder_for_object( 10, 'attachment' ),
	'labeling does not change the media folder location'
);

$again = $collections->label(
	array(
		'collection_id' => (int) $created['id'],
		'object_id'      => 10,
	)
);
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $again ), 'labeling twice is idempotent' );
wpchill_folders_collections_assert(
	1 === count( $collections->object_ids( (int) $created['id'], 'attachment' ) ),
	'idempotent label does not duplicate the object'
);

$cleared = $collections->unlabel(
	array(
		'collection_id' => (int) $colored['id'],
		'object_id'      => 10,
	)
);
wpchill_folders_collections_assert( ! wpchill_folders_collections_is_error( $cleared ), 'unlabel returns a payload' );
wpchill_folders_collections_assert( false === $cleared['labeled'], 'unlabel clears that label only' );
wpchill_folders_collections_assert(
	array( (int) $created['id'] ) === $collections->collection_ids_for_object( 10, 'attachment' ),
	'the other collection label stays'
);
wpchill_folders_collections_assert(
	(int) $folder['id'] === (int) $members_repo->folder_for_object( 10, 'attachment' ),
	'unlabel does not change the media folder location'
);

$deleted = $collections->delete( (int) $created['id'] );
wpchill_folders_collections_assert( true === $deleted, 'delete returns true' );
wpchill_folders_collections_assert(
	array() === $collections->collection_ids_for_object( 10, 'attachment' ),
	'deleting a collection removes only that label'
);
wpchill_folders_collections_assert(
	(int) $folder['id'] === (int) $members_repo->folder_for_object( 10, 'attachment' ),
	'deleting a collection does not unassign the media folder'
);
wpchill_folders_collections_assert(
	null === $collections->find( (int) $created['id'] ),
	'deleted collection is gone'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
