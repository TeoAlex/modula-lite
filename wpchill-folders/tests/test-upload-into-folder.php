<?php
/**
 * CLI tests: assign newly uploaded attachments into the selected media folder.
 *
 * php wpchill-folders/tests/test-upload-into-folder.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_upload_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

/**
 * @param array[] $objects Object rows.
 * @return int[]
 */
function wpchill_folders_upload_object_ids( array $objects ) {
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

use WPChill\Folders\Admin\Upload_Into_Folder;
use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;

$class_file = dirname( __DIR__ ) . '/includes/admin/class-upload-into-folder.php';
wpchill_folders_upload_assert( is_readable( $class_file ), 'Upload_Into_Folder class file exists' );

if ( is_readable( $class_file ) ) {
	require_once $class_file;
}

wpchill_folders_upload_assert(
	class_exists( Upload_Into_Folder::class, false ),
	'Upload_Into_Folder is loaded'
);

if ( ! class_exists( Upload_Into_Folder::class, false ) ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

wpchill_folders_upload_assert( 12 === Upload_Into_Folder::folder_id_from_raw( 12 ), 'folder_id_from_raw keeps a positive int' );
wpchill_folders_upload_assert( 12 === Upload_Into_Folder::folder_id_from_raw( '12' ), 'folder_id_from_raw parses a positive id string' );
wpchill_folders_upload_assert( 0 === Upload_Into_Folder::folder_id_from_raw( 'all' ), 'folder_id_from_raw maps all to 0' );
wpchill_folders_upload_assert( 0 === Upload_Into_Folder::folder_id_from_raw( 'uncategorized' ), 'folder_id_from_raw maps uncategorized to 0' );
wpchill_folders_upload_assert( 0 === Upload_Into_Folder::folder_id_from_raw( '' ), 'folder_id_from_raw maps empty to 0' );
wpchill_folders_upload_assert( 0 === Upload_Into_Folder::folder_id_from_raw( 'nope' ), 'folder_id_from_raw maps junk to 0' );
wpchill_folders_upload_assert( 0 === Upload_Into_Folder::folder_id_from_raw( 0 ), 'folder_id_from_raw maps zero to 0' );

$folder_repo     = new In_Memory_Folder_Repository();
$membership_repo = new In_Memory_Membership_Repository();
$objects         = new In_Memory_Foldable_Object_Provider(
	array(
		array( 'object_id' => 501, 'object_type' => 'attachment' ),
		array( 'object_id' => 502, 'object_type' => 'attachment' ),
		array( 'object_id' => 503, 'object_type' => 'attachment' ),
	)
);
$folder_service     = new Folder_Service( $folder_repo, $membership_repo );
$membership_service = new Membership_Service( $membership_repo, $folder_repo, $objects );

$folder    = $folder_service->create( array( 'name' => 'Uploads' ) );
$folder_id = (int) $folder['id'];
wpchill_folders_upload_assert( $folder_id > 0, 'seed media folder created' );

$assigned = Upload_Into_Folder::assign_uploaded_attachment( 501, (string) $folder_id, $membership_service );
wpchill_folders_upload_assert(
	is_array( $assigned ) && 501 === (int) $assigned['object_id'] && $folder_id === (int) $assigned['folder_id'],
	'upload into a selected media folder assigns via Membership_Service'
);

$in_folder = $membership_service->list_objects( $folder_id );
wpchill_folders_upload_assert(
	array( 501 ) === wpchill_folders_upload_object_ids( $in_folder ),
	'uploaded attachment is listed in the selected media folder'
);

$all_skipped = Upload_Into_Folder::assign_uploaded_attachment( 502, 'all', $membership_service );
wpchill_folders_upload_assert( null === $all_skipped, 'upload while All does not assign' );

$uncategorized_skipped = Upload_Into_Folder::assign_uploaded_attachment( 503, 'uncategorized', $membership_service );
wpchill_folders_upload_assert( null === $uncategorized_skipped, 'upload while Uncategorized does not assign' );

$uncategorized = $membership_service->list_objects( 'uncategorized' );
wpchill_folders_upload_assert(
	array( 502, 503 ) === wpchill_folders_upload_object_ids( $uncategorized ),
	'All / Uncategorized uploads stay Uncategorized'
);

$all = $membership_service->list_objects( 'all' );
wpchill_folders_upload_assert(
	array( 501, 502, 503 ) === wpchill_folders_upload_object_ids( $all ),
	'uploaded objects are not lost (still in All)'
);

$invalid = Upload_Into_Folder::assign_uploaded_attachment( 0, (string) $folder_id, $membership_service );
wpchill_folders_upload_assert( null === $invalid, 'invalid attachment_id does not assign' );

$negative = Upload_Into_Folder::assign_uploaded_attachment( -1, (string) $folder_id, $membership_service );
wpchill_folders_upload_assert( null === $negative, 'negative attachment_id does not assign' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
