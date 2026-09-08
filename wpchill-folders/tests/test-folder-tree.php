<?php
/**
 * CLI tests: media folder nesting, reorder, and tree listing via Folder_Service.
 *
 * php wpchill-folders/tests/test-folder-tree.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_tree_assert( $ok, $msg ) {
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
function wpchill_folders_tree_is_error( $value ) {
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

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Rest\Folders_Controller;

$repo    = new In_Memory_Folder_Repository();
$service = new Folder_Service( $repo );

$root = $service->create( array( 'name' => 'Projects' ) );
wpchill_folders_tree_assert( is_array( $root ) && null === $root['parent_id'], 'root create has null parent_id' );

$child = $service->create(
	array(
		'name'       => 'Hero Shots',
		'parent_id'  => (int) $root['id'],
		'menu_order' => 2,
	)
);
wpchill_folders_tree_assert( is_array( $child ), 'create with parent_id returns array' );
wpchill_folders_tree_assert( (int) $root['id'] === (int) $child['parent_id'], 'create with parent_id sets parent' );

$missing_parent = $service->create(
	array(
		'name'      => 'Orphan',
		'parent_id' => 99999,
	)
);
wpchill_folders_tree_assert( wpchill_folders_tree_is_error( $missing_parent ), 'create rejects missing parent_id' );

$sibling_a = $service->create(
	array(
		'name'       => 'Alpha',
		'parent_id'  => (int) $root['id'],
		'menu_order' => 1,
	)
);
$sibling_b = $service->create(
	array(
		'name'       => 'Beta',
		'parent_id'  => (int) $root['id'],
		'menu_order' => 0,
	)
);

$reordered = $service->update(
	(int) $sibling_a['id'],
	array( 'menu_order' => 0 )
);
$service->update( (int) $sibling_b['id'], array( 'menu_order' => 1 ) );

$flat = $service->list_flat();
$root_children = array_values(
	array_filter(
		$flat,
		static function ( $row ) use ( $root ) {
			return (int) $row['parent_id'] === (int) $root['id'];
		}
	)
);
wpchill_folders_tree_assert( 3 === count( $root_children ), 'root has three children in flat list' );
wpchill_folders_tree_assert( 'Alpha' === $root_children[0]['name'], 'reorder puts Alpha first among siblings' );
wpchill_folders_tree_assert( 'Beta' === $root_children[1]['name'], 'reorder puts Beta second among siblings' );

$moved = $service->update(
	(int) $child['id'],
	array( 'parent_id' => null )
);
wpchill_folders_tree_assert( is_array( $moved ) && null === $moved['parent_id'], 'update can move folder to root' );

$nested = $service->update(
	(int) $child['id'],
	array( 'parent_id' => (int) $root['id'] )
);
wpchill_folders_tree_assert( is_array( $nested ) && (int) $root['id'] === (int) $nested['parent_id'], 'update can nest folder under parent' );

$grandchild = $service->create(
	array(
		'name'      => 'Deep',
		'parent_id' => (int) $child['id'],
	)
);

$cycle = $service->update(
	(int) $root['id'],
	array( 'parent_id' => (int) $grandchild['id'] )
);
wpchill_folders_tree_assert( wpchill_folders_tree_is_error( $cycle ), 'update rejects cycle into descendant' );

$self_parent = $service->update(
	(int) $root['id'],
	array( 'parent_id' => (int) $root['id'] )
);
wpchill_folders_tree_assert( wpchill_folders_tree_is_error( $self_parent ), 'update rejects self as parent' );

$tree = $service->list_tree();
wpchill_folders_tree_assert( is_array( $tree ) && 1 === count( $tree ), 'list_tree returns one root node' );
wpchill_folders_tree_assert( (int) $root['id'] === (int) $tree[0]['id'], 'list_tree root id matches' );
wpchill_folders_tree_assert( isset( $tree[0]['children'] ) && is_array( $tree[0]['children'] ), 'list_tree root has children array' );
wpchill_folders_tree_assert( 3 === count( $tree[0]['children'] ), 'list_tree root has three children' );

$deep_node = null;
foreach ( $tree[0]['children'] as $node ) {
	if ( (int) $node['id'] === (int) $child['id'] ) {
		$deep_node = $node;
		break;
	}
}
wpchill_folders_tree_assert( null !== $deep_node, 'list_tree includes nested child folder' );
wpchill_folders_tree_assert(
	isset( $deep_node['children'] ) && 1 === count( $deep_node['children'] ),
	'list_tree includes grandchild under child'
);

$deleted_subtree = $service->delete( (int) $child['id'] );
wpchill_folders_tree_assert( true === $deleted_subtree, 'delete nested folder returns true' );
wpchill_folders_tree_assert( null === $repo->find( (int) $child['id'] ), 'delete removes nested folder row' );
wpchill_folders_tree_assert( null === $repo->find( (int) $grandchild['id'] ), 'delete removes descendant folder rows' );
$tree_after_delete = $service->list_tree();
wpchill_folders_tree_assert( 1 === count( $tree_after_delete ), 'list_tree still has root after subtree delete' );
wpchill_folders_tree_assert( 2 === count( $tree_after_delete[0]['children'] ), 'list_tree no longer lists deleted branch' );

/**
 * @param array[] $nodes Tree nodes.
 * @param int     $id    Media folder id.
 * @return array|null
 */
function wpchill_folders_tree_find_node( array $nodes, $id ) {
	foreach ( $nodes as $node ) {
		if ( (int) $node['id'] === (int) $id ) {
			return $node;
		}
		if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
			$found = wpchill_folders_tree_find_node( $node['children'], $id );
			if ( null !== $found ) {
				return $found;
			}
		}
	}
	return null;
}

$count_folder_repo     = new In_Memory_Folder_Repository();
$count_membership_repo = new In_Memory_Membership_Repository();
$count_objects         = new In_Memory_Foldable_Object_Provider(
	array(
		array( 'object_id' => 201, 'object_type' => 'attachment' ),
		array( 'object_id' => 202, 'object_type' => 'attachment' ),
		array( 'object_id' => 203, 'object_type' => 'attachment' ),
		array( 'object_id' => 204, 'object_type' => 'attachment' ),
	)
);
$count_folder_service     = new Folder_Service( $count_folder_repo, $count_membership_repo );
$count_membership_service = new Membership_Service( $count_membership_repo, $count_folder_repo, $count_objects );

$parent_folder = $count_folder_service->create( array( 'name' => 'Events' ) );
$child_folder  = $count_folder_service->create(
	array(
		'name'      => 'Weddings',
		'parent_id' => (int) $parent_folder['id'],
	)
);
$empty_folder = $count_folder_service->create( array( 'name' => 'Unused' ) );

$count_membership_service->assign(
	array(
		'folder_id'   => (int) $parent_folder['id'],
		'object_id'   => 201,
		'object_type' => 'attachment',
	)
);
$count_membership_service->assign(
	array(
		'folder_id'   => (int) $child_folder['id'],
		'object_id'   => 202,
		'object_type' => 'attachment',
	)
);
$count_membership_service->assign(
	array(
		'folder_id'   => (int) $child_folder['id'],
		'object_id'   => 203,
		'object_type' => 'attachment',
	)
);

Folders_Controller::set_service( $count_folder_service );
Folders_Controller::set_membership_service( $count_membership_service );

$payload = Folders_Controller::list_folder_tree();
wpchill_folders_tree_assert( is_array( $payload ), 'tree GET returns an array payload' );
wpchill_folders_tree_assert( isset( $payload['tree'] ) && is_array( $payload['tree'] ), 'tree GET wraps nested nodes in tree' );
wpchill_folders_tree_assert( isset( $payload['all_count'] ), 'tree GET includes all_count' );
wpchill_folders_tree_assert( isset( $payload['uncategorized_count'] ), 'tree GET includes uncategorized_count' );

$listed_all            = $count_membership_service->list_objects( 'all' );
$listed_uncategorized  = $count_membership_service->list_objects( 'uncategorized' );
$listed_parent         = $count_membership_service->list_objects( (int) $parent_folder['id'] );
$listed_child          = $count_membership_service->list_objects( (int) $child_folder['id'] );
$listed_empty          = $count_membership_service->list_objects( (int) $empty_folder['id'] );

wpchill_folders_tree_assert(
	count( $listed_all ) === (int) $payload['all_count'],
	'all_count matches listing objects for All'
);
wpchill_folders_tree_assert(
	count( $listed_uncategorized ) === (int) $payload['uncategorized_count'],
	'uncategorized_count matches listing objects for Uncategorized'
);
wpchill_folders_tree_assert( 4 === (int) $payload['all_count'], 'all_count is four foldable objects' );
wpchill_folders_tree_assert( 1 === (int) $payload['uncategorized_count'], 'uncategorized_count is the one unassigned object' );

$parent_node = wpchill_folders_tree_find_node( $payload['tree'], (int) $parent_folder['id'] );
$child_node  = wpchill_folders_tree_find_node( $payload['tree'], (int) $child_folder['id'] );
$empty_node  = wpchill_folders_tree_find_node( $payload['tree'], (int) $empty_folder['id'] );

wpchill_folders_tree_assert( is_array( $parent_node ) && isset( $parent_node['object_count'] ), 'parent node has object_count' );
wpchill_folders_tree_assert(
	count( $listed_parent ) === (int) $parent_node['object_count'],
	'parent object_count matches listing objects for that media folder'
);
wpchill_folders_tree_assert(
	1 === (int) $parent_node['object_count'],
	'parent object_count is direct membership only'
);
wpchill_folders_tree_assert(
	count( $listed_child ) === (int) $child_node['object_count'] && 2 === (int) $child_node['object_count'],
	'child object_count matches its two direct memberships'
);
wpchill_folders_tree_assert(
	count( $listed_empty ) === (int) $empty_node['object_count'] && 0 === (int) $empty_node['object_count'],
	'empty media folder object_count is 0'
);
wpchill_folders_tree_assert(
	1 === (int) $parent_node['object_count'] && 2 === (int) $child_node['object_count'],
	'parent object_count does not include descendant memberships'
);

$bare_tree = $count_folder_service->list_tree();
wpchill_folders_tree_assert( isset( $bare_tree[0]['id'] ) && ! isset( $bare_tree['tree'] ), 'list_tree remains a nested node array' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
