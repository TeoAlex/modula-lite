<?php
/**
 * CLI tests: folder colors and duplicate folder tree.
 *
 * php wpchill-folders/tests/test-folder-tree-copy.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_copy_assert( $ok, $msg ) {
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
function wpchill_folders_copy_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;

$repo    = new In_Memory_Folder_Repository();
$members = new In_Memory_Membership_Repository();
$folders = new Folder_Service( $repo, $members );

$weddings = $folders->create( array( 'name' => 'Weddings' ) );
$ceremony = $folders->create(
	array(
		'name'      => 'Ceremony',
		'parent_id' => (int) $weddings['id'],
	)
);
wpchill_folders_copy_assert( null === $weddings['color'], 'a new media folder has no colour' );

$colored = $folders->set_color( (int) $weddings['id'], '#2271b1' );
wpchill_folders_copy_assert( ! wpchill_folders_copy_is_error( $colored ), 'set_color returns the folder' );
wpchill_folders_copy_assert( '#2271b1' === $colored['color'], 'set_color stores a palette colour' );

$bad = $folders->set_color( (int) $weddings['id'], '#ffffff' );
wpchill_folders_copy_assert( wpchill_folders_copy_is_error( $bad ), 'set_color rejects a colour outside the palette' );
wpchill_folders_copy_assert(
	'#2271b1' === $folders->find( (int) $weddings['id'] )['color'],
	'rejected colour does not replace the stored colour'
);

$cleared = $folders->set_color( (int) $weddings['id'], '' );
wpchill_folders_copy_assert( ! wpchill_folders_copy_is_error( $cleared ) && null === $cleared['color'], 'empty colour clears the folder colour' );
$folders->set_color( (int) $weddings['id'], '#2271b1' );
$folders->set_color( (int) $ceremony['id'], '#00a32a' );

$folders->set_residence(
	(int) $weddings['id'],
	array(
		'connection_id' => 'conn-1',
		'remote_prefix' => 'weddings/',
	)
);

$membership = new Membership_Service(
	$members,
	$repo,
	new In_Memory_Foldable_Object_Provider(
		array(
			array(
				'object_id'   => 10,
				'object_type' => 'attachment',
			),
			array(
				'object_id'   => 11,
				'object_type' => 'attachment',
			),
		)
	)
);
$membership->assign(
	array(
		'folder_id' => (int) $weddings['id'],
		'object_id' => 11,
	)
);
$membership->assign(
	array(
		'folder_id' => (int) $ceremony['id'],
		'object_id' => 10,
	)
);

$copy = $folders->duplicate_tree( (int) $weddings['id'] );
wpchill_folders_copy_assert( ! wpchill_folders_copy_is_error( $copy ), 'duplicate_tree returns the new root' );
wpchill_folders_copy_assert( 'Weddings copy' === $copy['name'], 'duplicate renames only the copied root' );
wpchill_folders_copy_assert( (int) $copy['id'] !== (int) $weddings['id'], 'duplicate creates a new media folder id' );
wpchill_folders_copy_assert( '#2271b1' === $copy['color'], 'duplicate copies the root colour' );
wpchill_folders_copy_assert( null === $copy['connection_id'] && null === $copy['remote_prefix'], 'duplicate does not copy folder residence' );
wpchill_folders_copy_assert( null === $copy['parent_id'], 'duplicate sits beside the source, not inside it' );
wpchill_folders_copy_assert(
	'conn-1' === $folders->find( (int) $weddings['id'] )['connection_id'],
	'duplicate leaves the source residence in place'
);

$tree = $folders->list_tree();
$copy_node = null;
foreach ( $tree as $node ) {
	if ( (int) $node['id'] === (int) $copy['id'] ) {
		$copy_node = $node;
		break;
	}
}
wpchill_folders_copy_assert( is_array( $copy_node ), 'copied root is in the local tree' );
wpchill_folders_copy_assert(
	isset( $copy_node['children'][0]['name'] ) && 'Ceremony' === $copy_node['children'][0]['name'],
	'duplicate keeps child names'
);
wpchill_folders_copy_assert(
	'#00a32a' === $copy_node['children'][0]['color'],
	'duplicate copies child colours'
);
$copy_child_id = (int) $copy_node['children'][0]['id'];
wpchill_folders_copy_assert( $copy_child_id !== (int) $ceremony['id'], 'child copy is a new media folder' );

wpchill_folders_copy_assert(
	array( 11 ) === $members->object_ids_in_folder( (int) $weddings['id'], 'attachment' ),
	'source root still lists its member'
);
wpchill_folders_copy_assert(
	array( 11 ) === $members->object_ids_in_folder( (int) $copy['id'], 'attachment' ),
	'copied root lists the same membership'
);
wpchill_folders_copy_assert(
	array( 10 ) === $members->object_ids_in_folder( (int) $ceremony['id'], 'attachment' ),
	'source child still lists its member'
);
wpchill_folders_copy_assert(
	array( 10 ) === $members->object_ids_in_folder( $copy_child_id, 'attachment' ),
	'copied child lists the same membership'
);
wpchill_folders_copy_assert(
	(int) $ceremony['id'] === (int) $members->folder_for_object( 10, 'attachment' ),
	'duplicate does not move the exclusive media folder location'
);

$other = $folders->create( array( 'name' => 'Archive' ) );
$moved = $membership->assign(
	array(
		'folder_id' => (int) $other['id'],
		'object_id' => 10,
	)
);
wpchill_folders_copy_assert( ! wpchill_folders_copy_is_error( $moved ), 'assign still files into one media folder' );
wpchill_folders_copy_assert(
	(int) $other['id'] === (int) $members->folder_for_object( 10, 'attachment' ),
	'assign replaces the exclusive location'
);
wpchill_folders_copy_assert(
	array() === $members->object_ids_in_folder( (int) $ceremony['id'], 'attachment' ),
	'assign removes the object from the source folder'
);
wpchill_folders_copy_assert(
	array() === $members->object_ids_in_folder( $copy_child_id, 'attachment' ),
	'assign removes the object from the copied folder too'
);
wpchill_folders_copy_assert(
	array( 10 ) === $members->object_ids_in_folder( (int) $other['id'], 'attachment' ),
	'assign leaves the object in exactly one media folder'
);

$missing = $folders->duplicate_tree( 9999 );
wpchill_folders_copy_assert( wpchill_folders_copy_is_error( $missing ), 'duplicate rejects a missing media folder' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
