<?php
/**
 * CLI tests: membership assign/list/unassign + delete-folder → Uncategorized.
 *
 * php wpchill-folders/tests/test-membership.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_membership_assert( $ok, $msg ) {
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
function wpchill_folders_is_error_like( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

/**
 * @param array[] $objects Object rows.
 * @return int[]
 */
function wpchill_folders_object_ids( array $objects ) {
	$ids = array();
	foreach ( $objects as $row ) {
		$ids[] = (int) $row['object_id'];
	}
	sort( $ids );
	return $ids;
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
use WPChill\Folders\Rest\Memberships_Controller;
use WPChill\Folders\Rest\Objects_Controller;

$folder_repo      = new In_Memory_Folder_Repository();
$membership_repo  = new In_Memory_Membership_Repository();
$object_provider  = new In_Memory_Foldable_Object_Provider(
	array(
		array( 'object_id' => 101, 'object_type' => 'attachment' ),
		array( 'object_id' => 102, 'object_type' => 'attachment' ),
		array( 'object_id' => 103, 'object_type' => 'attachment' ),
	)
);
$folder_service     = new Folder_Service( $folder_repo, $membership_repo );
$membership_service = new Membership_Service( $membership_repo, $folder_repo, $object_provider );

$folder_a = $folder_service->create( array( 'name' => 'Folder A' ) );
$folder_b = $folder_service->create( array( 'name' => 'Folder B' ) );
wpchill_folders_membership_assert( is_array( $folder_a ) && is_array( $folder_b ), 'seed folders created' );

$folder_a_id = (int) $folder_a['id'];
$folder_b_id = (int) $folder_b['id'];

$assigned = $membership_service->assign(
	array(
		'folder_id'   => $folder_a_id,
		'object_id'   => 101,
		'object_type' => 'attachment',
	)
);
wpchill_folders_membership_assert(
	is_array( $assigned ) && 101 === (int) $assigned['object_id'] && $folder_a_id === (int) $assigned['folder_id'],
	'assign attachment to folder A'
);

$in_a = $membership_service->list_objects( $folder_a_id );
wpchill_folders_membership_assert(
	array( 101 ) === wpchill_folders_object_ids( $in_a ),
	'list by folder A returns assigned attachment'
);

$uncategorized = $membership_service->list_objects( 'uncategorized' );
wpchill_folders_membership_assert(
	array( 102, 103 ) === wpchill_folders_object_ids( $uncategorized ),
	'list uncategorized excludes folder A member'
);

$all = $membership_service->list_objects( 'all' );
wpchill_folders_membership_assert( 3 === count( $all ), 'list all returns every foldable object' );
wpchill_folders_membership_assert(
	$folder_a_id === (int) $all[0]['folder_id'] || $folder_a_id === (int) $all[1]['folder_id'] || $folder_a_id === (int) $all[2]['folder_id'],
	'list all includes folder_id for assigned object'
);

$moved = $membership_service->assign(
	array(
		'folder_id'   => $folder_b_id,
		'object_id'   => 101,
		'object_type' => 'attachment',
	)
);
wpchill_folders_membership_assert(
	is_array( $moved ) && $folder_b_id === (int) $moved['folder_id'],
	'move replaces previous folder membership (single-folder UX)'
);

$in_a_after_move = $membership_service->list_objects( $folder_a_id );
wpchill_folders_membership_assert(
	0 === count( $in_a_after_move ),
	'previous folder membership cleared after move'
);

$in_b = $membership_service->list_objects( $folder_b_id );
wpchill_folders_membership_assert(
	array( 101 ) === wpchill_folders_object_ids( $in_b ),
	'object appears only in destination folder'
);

$deleted = $folder_service->delete( $folder_b_id );
wpchill_folders_membership_assert( true === $deleted, 'delete folder B succeeds' );

$uncategorized_after_delete = $membership_service->list_objects( 'uncategorized' );
wpchill_folders_membership_assert(
	array( 101, 102, 103 ) === wpchill_folders_object_ids( $uncategorized_after_delete ),
	'delete folder clears memberships; objects become uncategorized'
);

$all_after_delete = $membership_service->list_objects( 'all' );
wpchill_folders_membership_assert( 3 === count( $all_after_delete ), 'all objects still listed after folder delete' );
wpchill_folders_membership_assert(
	3 === count( $object_provider->list_objects( 'attachment' ) ),
	'foldable objects were not destroyed when folder deleted'
);

$missing_folder = $membership_service->assign(
	array(
		'folder_id'   => 99999,
		'object_id'   => 102,
		'object_type' => 'attachment',
	)
);
wpchill_folders_membership_assert(
	wpchill_folders_is_error_like( $missing_folder ),
	'assign to missing folder fails'
);

// REST façade (service injection, no full WordPress REST stack).
Memberships_Controller::set_service( $membership_service );
Objects_Controller::set_service( $membership_service );

$rest_assign = Memberships_Controller::assign_membership(
	new class( $folder_a_id ) {
		/** @var int */
		private $folder_id;

		/**
		 * @param int $folder_id Folder id.
		 */
		public function __construct( $folder_id ) {
			$this->folder_id = $folder_id;
		}

		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_param( $key ) {
			if ( 'folder_id' === $key ) {
				return $this->folder_id;
			}
			if ( 'object_id' === $key ) {
				return 102;
			}
			if ( 'object_type' === $key ) {
				return 'attachment';
			}
			return null;
		}
	}
);
wpchill_folders_membership_assert(
	is_array( $rest_assign ) && 102 === (int) $rest_assign['object_id'],
	'REST assign membership returns object row'
);

$rest_list = Objects_Controller::list_objects(
	new class( $folder_a_id ) {
		/** @var int */
		private $folder_id;

		/**
		 * @param int $folder_id Folder id.
		 */
		public function __construct( $folder_id ) {
			$this->folder_id = $folder_id;
		}

		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_param( $key ) {
			if ( 'folder' === $key ) {
				return (string) $this->folder_id;
			}
			if ( 'object_type' === $key ) {
				return 'attachment';
			}
			return null;
		}
	}
);
wpchill_folders_membership_assert(
	is_array( $rest_list ) && isset( $rest_list['objects'] ) && array( 102 ) === wpchill_folders_object_ids( $rest_list['objects'] ),
	'REST list objects by folder id'
);

$unassigned = $membership_service->unassign(
	array(
		'object_id'   => 102,
		'object_type' => 'attachment',
	)
);
wpchill_folders_membership_assert(
	is_array( $unassigned ) && 102 === (int) $unassigned['object_id'] && 'attachment' === $unassigned['object_type'] && null === $unassigned['folder_id'],
	'unassign returns present row with folder_id null'
);

$uncategorized_after_unassign = $membership_service->list_objects( 'uncategorized' );
wpchill_folders_membership_assert(
	array( 101, 102, 103 ) === wpchill_folders_object_ids( $uncategorized_after_unassign ),
	'unassign puts object in Uncategorized list'
);

$in_a_after_unassign = $membership_service->list_objects( $folder_a_id );
wpchill_folders_membership_assert(
	0 === count( $in_a_after_unassign ),
	'unassign removes object from previous folder list'
);

$unassign_again = $membership_service->unassign(
	array(
		'object_id'   => 102,
		'object_type' => 'attachment',
	)
);
wpchill_folders_membership_assert(
	is_array( $unassign_again ) && 102 === (int) $unassign_again['object_id'] && null === $unassign_again['folder_id'],
	'unassign already-uncategorized object succeeds (idempotent)'
);

$unassign_default_type = $membership_service->unassign( array( 'object_id' => 103 ) );
wpchill_folders_membership_assert(
	is_array( $unassign_default_type ) && 'attachment' === $unassign_default_type['object_type'] && null === $unassign_default_type['folder_id'],
	'unassign defaults object_type to attachment'
);

$unassign_missing_id = $membership_service->unassign( array() );
wpchill_folders_membership_assert(
	wpchill_folders_is_error_like( $unassign_missing_id ),
	'unassign missing object_id fails'
);

$unassign_invalid_id = $membership_service->unassign( array( 'object_id' => 0 ) );
wpchill_folders_membership_assert(
	wpchill_folders_is_error_like( $unassign_invalid_id ),
	'unassign invalid object_id fails'
);

$membership_service->assign(
	array(
		'folder_id'   => $folder_a_id,
		'object_id'   => 102,
		'object_type' => 'attachment',
	)
);

$rest_unassign = Memberships_Controller::unassign_membership(
	new class() {
		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_param( $key ) {
			if ( 'object_id' === $key ) {
				return 102;
			}
			if ( 'object_type' === $key ) {
				return 'attachment';
			}
			return null;
		}
	}
);
wpchill_folders_membership_assert(
	is_array( $rest_unassign ) && 102 === (int) $rest_unassign['object_id'] && null === $rest_unassign['folder_id'],
	'REST unassign membership returns object row with folder_id null'
);

$rest_uncategorized = $membership_service->list_objects( 'uncategorized' );
wpchill_folders_membership_assert(
	in_array( 102, wpchill_folders_object_ids( $rest_uncategorized ), true ),
	'REST unassign places object in Uncategorized'
);

$rest_in_a = $membership_service->list_objects( $folder_a_id );
wpchill_folders_membership_assert(
	! in_array( 102, wpchill_folders_object_ids( $rest_in_a ), true ),
	'REST unassign removes object from previous folder list'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
