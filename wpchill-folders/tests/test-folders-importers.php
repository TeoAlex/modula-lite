<?php
/**
 * CLI tests: Folders importers (FileBird / HappyFiles / RML) preview + apply.
 *
 * php wpchill-folders/tests/test-folders-importers.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_importers_assert( $ok, $msg ) {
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
function wpchill_folders_importers_is_error( $value ) {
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

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param string $str String.
	 * @return string
	 */
	function sanitize_text_field( $str ) {
		return trim( strip_tags( (string) $str ) );
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Import\Filebird_Folders_Importer;
use WPChill\Folders\Import\Folders_Import_Service;
use WPChill\Folders\Import\Happyfiles_Folders_Importer;
use WPChill\Folders\Import\In_Memory_Importer_Table_Reader;
use WPChill\Folders\Import\In_Memory_Importer_Term_Reader;
use WPChill\Folders\Import\Rml_Folders_Importer;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;

foreach (
	array(
		'class-importer-table-reader.php',
		'class-in-memory-importer-table-reader.php',
		'class-importer-term-reader.php',
		'class-in-memory-importer-term-reader.php',
		'class-folders-importer.php',
		'class-filebird-folders-importer.php',
		'class-happyfiles-folders-importer.php',
		'class-rml-folders-importer.php',
		'class-folders-import-service.php',
	) as $file
) {
	$path = dirname( __DIR__ ) . '/includes/import/' . $file;
	wpchill_folders_importers_assert( is_readable( $path ), $file . ' exists' );
	if ( is_readable( $path ) ) {
		require_once $path;
	}
}

$fb_tables = new In_Memory_Importer_Table_Reader(
	array(
		'fbv'                    => array(
			array(
				'id'     => 1,
				'name'   => 'Weddings',
				'parent' => 0,
				'ord'    => 1,
			),
			array(
				'id'     => 2,
				'name'   => '2024',
				'parent' => 1,
				'ord'    => 1,
			),
		),
		'fbv_attachment_folder' => array(
			array(
				'folder_id'     => 1,
				'attachment_id' => 10,
			),
			array(
				'folder_id'     => 2,
				'attachment_id' => 20,
			),
			array(
				'folder_id'     => 2,
				'attachment_id' => 30,
			),
		),
	)
);

$filebird = new Filebird_Folders_Importer( $fb_tables );
wpchill_folders_importers_assert( $filebird->is_available(), 'FileBird available when tables present' );
$fb_preview = $filebird->preview();
wpchill_folders_importers_assert( 2 === (int) $fb_preview['folder_count'], 'FileBird preview folder_count' );
wpchill_folders_importers_assert( 3 === (int) $fb_preview['membership_count'], 'FileBird preview membership_count' );
wpchill_folders_importers_assert( 'Weddings' === $fb_preview['folders'][0]['name'], 'FileBird preview folder name' );

$hf_terms = new In_Memory_Importer_Term_Reader(
	array(
		array(
			'term_id' => 5,
			'name'    => 'Brand',
			'parent'  => 0,
		),
		array(
			'term_id' => 6,
			'name'    => 'Logos',
			'parent'  => 5,
		),
	),
	array(
		5 => array( 100 ),
		6 => array( 100, 101 ), // 100 already in Brand — exclusive: first wins on apply order.
	)
);

$happy = new Happyfiles_Folders_Importer( $hf_terms );
wpchill_folders_importers_assert( $happy->is_available(), 'HappyFiles available when terms present' );
$hf_preview = $happy->preview();
wpchill_folders_importers_assert( 2 === (int) $hf_preview['folder_count'], 'HappyFiles preview folder_count' );
wpchill_folders_importers_assert( 2 === (int) $hf_preview['membership_count'], 'HappyFiles preview membership_count exclusive' );

$rml_tables = new In_Memory_Importer_Table_Reader(
	array(
		'realmedialibrary'       => array(
			array(
				'id'     => 7,
				'name'   => 'Clients',
				'parent' => -1,
				'ord'    => 0,
			),
			array(
				'id'     => 8,
				'name'   => 'Acme',
				'parent' => 7,
				'ord'    => 0,
			),
		),
		'realmedialibrary_posts' => array(
			array(
				'attachment' => 200,
				'fid'        => 7,
				'isShortcut' => 0,
			),
			array(
				'attachment' => 201,
				'fid'        => 8,
				'isShortcut' => 0,
			),
			array(
				'attachment' => 201,
				'fid'        => 7,
				'isShortcut' => 1, // shortcut — ignored for exclusive membership.
			),
		),
	)
);

$rml = new Rml_Folders_Importer( $rml_tables );
wpchill_folders_importers_assert( $rml->is_available(), 'RML available when tables present' );
$rml_preview = $rml->preview();
wpchill_folders_importers_assert( 2 === (int) $rml_preview['folder_count'], 'RML preview folder_count' );
wpchill_folders_importers_assert( 2 === (int) $rml_preview['membership_count'], 'RML preview skips shortcuts' );

$folders_repo     = new In_Memory_Folder_Repository();
$memberships_repo = new In_Memory_Membership_Repository();
$objects          = new In_Memory_Foldable_Object_Provider(
	array(
		10  => array( 'object_id' => 10, 'object_type' => 'attachment', 'title' => 'a' ),
		20  => array( 'object_id' => 20, 'object_type' => 'attachment', 'title' => 'b' ),
		30  => array( 'object_id' => 30, 'object_type' => 'attachment', 'title' => 'c' ),
		100 => array( 'object_id' => 100, 'object_type' => 'attachment', 'title' => 'd' ),
		101 => array( 'object_id' => 101, 'object_type' => 'attachment', 'title' => 'e' ),
		200 => array( 'object_id' => 200, 'object_type' => 'attachment', 'title' => 'f' ),
		201 => array( 'object_id' => 201, 'object_type' => 'attachment', 'title' => 'g' ),
	)
);
$folder_service     = new Folder_Service( $folders_repo );
$membership_service = new Membership_Service( $memberships_repo, $folders_repo, $objects );
$import_service     = new Folders_Import_Service(
	array( $filebird, $happy, $rml ),
	$folder_service,
	$membership_service
);

$list = $import_service->list_importers();
wpchill_folders_importers_assert( 3 === count( $list ), 'lists three wave-1 importers' );
wpchill_folders_importers_assert( 'filebird' === $list[0]['id'] && true === $list[0]['available'], 'FileBird listed available' );

$applied = $import_service->apply( 'filebird' );
wpchill_folders_importers_assert( ! wpchill_folders_importers_is_error( $applied ), 'FileBird apply succeeds' );
wpchill_folders_importers_assert( 2 === (int) $applied['folders_created'], 'FileBird created folders' );
wpchill_folders_importers_assert( 3 === (int) $applied['memberships_assigned'], 'FileBird assigned memberships' );

$weddings = null;
foreach ( $folders_repo->all_flat() as $row ) {
	if ( 'Weddings' === $row['name'] ) {
		$weddings = $row;
	}
}
wpchill_folders_importers_assert( is_array( $weddings ), 'Weddings folder exists after FileBird apply' );
$year = null;
foreach ( $folders_repo->all_flat() as $row ) {
	if ( '2024' === $row['name'] ) {
		$year = $row;
	}
}
wpchill_folders_importers_assert(
	is_array( $year ) && (int) $weddings['id'] === (int) $year['parent_id'],
	'2024 nests under Weddings after FileBird apply'
);
wpchill_folders_importers_assert(
	(int) $weddings['id'] === (int) $memberships_repo->folder_for_object( 10, 'attachment' ),
	'attachment 10 in Weddings'
);
wpchill_folders_importers_assert(
	(int) $year['id'] === (int) $memberships_repo->folder_for_object( 20, 'attachment' ),
	'attachment 20 in 2024'
);

// Source tables untouched.
wpchill_folders_importers_assert( 2 === count( $fb_tables->rows( 'fbv' ) ), 'FileBird source folders unchanged' );
wpchill_folders_importers_assert( 3 === count( $fb_tables->rows( 'fbv_attachment_folder' ) ), 'FileBird source memberships unchanged' );

$hf_apply = $import_service->apply( 'happyfiles' );
wpchill_folders_importers_assert( ! wpchill_folders_importers_is_error( $hf_apply ), 'HappyFiles apply succeeds' );
wpchill_folders_importers_assert(
	null !== $memberships_repo->folder_for_object( 100, 'attachment' ),
	'HappyFiles assigns exclusive location for multi-term attachment'
);

$rml_apply = $import_service->apply( 'rml' );
wpchill_folders_importers_assert( ! wpchill_folders_importers_is_error( $rml_apply ), 'RML apply succeeds' );
wpchill_folders_importers_assert( 2 === (int) $rml_apply['memberships_assigned'], 'RML apply ignores shortcuts' );

$missing = $import_service->apply( 'unknown' );
wpchill_folders_importers_assert( wpchill_folders_importers_is_error( $missing ), 'unknown importer errors' );

$empty_fb = new Filebird_Folders_Importer( new In_Memory_Importer_Table_Reader( array() ) );
wpchill_folders_importers_assert( ! $empty_fb->is_available(), 'FileBird unavailable without tables' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll folders importer tests passed.\n";
exit( 0 );
