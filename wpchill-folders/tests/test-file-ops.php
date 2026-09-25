<?php
/**
 * CLI tests: attachment rename / replace / duplicate + clipboard paste.
 *
 * php wpchill-folders/tests/test-file-ops.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_file_ops_assert( $ok, $msg ) {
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
function wpchill_folders_file_ops_is_error( $value ) {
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

if ( ! function_exists( 'add_filter' ) ) {
	/**
	 * @return true
	 */
	function add_filter() {
		return true;
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Attachments\Clipboard_Service;
use WPChill\Folders\Attachments\File_Ops_Service;
use WPChill\Folders\Attachments\In_Memory_Attachment_Gateway;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Usage\In_Memory_Usage_Repository;
use WPChill\Folders\Usage\Usage_Service;

$gateway = new In_Memory_Attachment_Gateway(
	array(
		10 => array(
			'id'       => 10,
			'title'    => 'Old Title',
			'file'     => '2026/09/old-name.jpg',
			'url'      => 'http://example.test/wp-content/uploads/2026/09/old-name.jpg',
			'mime'     => 'image/jpeg',
			'contents' => 'IMAGEBYTES',
		),
	)
);

$usage_repo = new In_Memory_Usage_Repository();
$usage      = new Usage_Service( $usage_repo );
$usage->index_post(
	100,
	array(
		'post_type'    => 'post',
		'post_content' => 'see <img class="wp-image-10" src="http://example.test/wp-content/uploads/2026/09/old-name.jpg" />',
		'thumbnail_id' => 0,
	)
);
$gateway->seed_post_content( 100, 'see <img class="wp-image-10" src="http://example.test/wp-content/uploads/2026/09/old-name.jpg" />' );

$folders = new In_Memory_Folder_Repository();
$folder_row = $folders->insert(
	array(
		'name' => 'Weddings',
		'slug' => 'weddings',
	)
);
$folder_id = (int) $folder_row['id'];
$members   = new In_Memory_Membership_Repository();
$provider  = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 10,
			'object_type' => 'attachment',
		),
	)
);
$memberships = new Membership_Service( $members, $folders, $provider );
$ops         = new File_Ops_Service( $gateway, $usage, $memberships );

$renamed = $ops->rename(
	array(
		'attachment_id' => 10,
		'filename'      => 'New Name!.jpg',
	)
);
wpchill_folders_file_ops_assert( ! wpchill_folders_file_ops_is_error( $renamed ), 'rename returns payload' );
wpchill_folders_file_ops_assert( 'new-name.jpg' === $renamed['filename'], 'rename sanitizes basename' );
wpchill_folders_file_ops_assert(
	'http://example.test/wp-content/uploads/2026/09/new-name.jpg' === $renamed['url'],
	'rename updates public URL'
);
wpchill_folders_file_ops_assert( 1 === (int) $renamed['urls_rewritten'], 'rename rewrites known usage URLs' );
wpchill_folders_file_ops_assert(
	false !== strpos( $gateway->post_content( 100 ), 'new-name.jpg' ),
	'indexed post content received new URL'
);

$bad = $ops->rename(
	array(
		'attachment_id' => 10,
		'filename'      => '../evil.php',
	)
);
wpchill_folders_file_ops_assert( wpchill_folders_file_ops_is_error( $bad ), 'rename rejects path traversal / bad ext change' );

$gateway->set_attachment(
	10,
	array(
		'id'       => 10,
		'title'    => 'New Name',
		'file'     => '2026/09/new-name.jpg',
		'url'      => 'http://example.test/wp-content/uploads/2026/09/new-name.jpg',
		'mime'     => 'image/jpeg',
		'contents' => 'IMAGEBYTES',
	)
);

$replaced = $ops->replace(
	array(
		'attachment_id' => 10,
		'contents'      => 'NEWBYTES',
		'mime'          => 'image/jpeg',
		'source_name'   => 'upload-from-disk.png',
	)
);
wpchill_folders_file_ops_assert( ! wpchill_folders_file_ops_is_error( $replaced ), 'replace returns payload' );
wpchill_folders_file_ops_assert(
	'http://example.test/wp-content/uploads/2026/09/new-name.jpg' === $replaced['url'],
	'replace keeps URL / basename'
);
wpchill_folders_file_ops_assert( 'NEWBYTES' === $gateway->file_contents( 10 ), 'replace overwrites file bytes' );

$dup = $ops->duplicate(
	array(
		'attachment_id' => 10,
		'folder_id'     => $folder_id,
	)
);
wpchill_folders_file_ops_assert( ! wpchill_folders_file_ops_is_error( $dup ), 'duplicate returns payload' );
wpchill_folders_file_ops_assert( (int) $dup['attachment_id'] !== 10, 'duplicate creates a new attachment id' );
wpchill_folders_file_ops_assert( $folder_id === (int) $dup['folder_id'], 'duplicate assigns target folder' );
wpchill_folders_file_ops_assert(
	$folder_id === (int) $members->folder_for_object( (int) $dup['attachment_id'], 'attachment' ),
	'duplicate membership stored'
);

$clipboard = new Clipboard_Service();
$cut       = $clipboard->cut( array( 'attachment_ids' => array( 10 ) ) );
wpchill_folders_file_ops_assert( 'cut' === $cut['mode'], 'cut sets mode' );
wpchill_folders_file_ops_assert( array( 10 ) === $cut['attachment_ids'], 'cut stores ids' );

$paste_cut = $clipboard->paste(
	array(
		'folder_id' => $folder_id,
	),
	$ops,
	$memberships
);
wpchill_folders_file_ops_assert( ! wpchill_folders_file_ops_is_error( $paste_cut ), 'paste cut succeeds' );
wpchill_folders_file_ops_assert( 1 === (int) $paste_cut['moved'], 'paste cut moves one' );
wpchill_folders_file_ops_assert(
	$folder_id === (int) $members->folder_for_object( 10, 'attachment' ),
	'paste cut assigns folder'
);
wpchill_folders_file_ops_assert( 'idle' === $clipboard->state()['mode'], 'paste cut clears clipboard' );

$clipboard->copy( array( 'attachment_ids' => array( 10 ) ) );
$paste_copy = $clipboard->paste(
	array(
		'folder_id' => $folder_id,
	),
	$ops,
	$memberships
);
wpchill_folders_file_ops_assert( ! wpchill_folders_file_ops_is_error( $paste_copy ), 'paste copy succeeds' );
wpchill_folders_file_ops_assert( 1 === (int) $paste_copy['duplicated'], 'paste copy duplicates one' );
wpchill_folders_file_ops_assert( ! empty( $paste_copy['attachment_ids'] ), 'paste copy returns new ids' );

echo $failures ? "FAILED {$failures}\n" : "ALL PASS\n";
exit( $failures ? 1 : 0 );
