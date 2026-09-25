<?php
/**
 * CLI tests: desktop folder tree planner + apply folder structure.
 *
 * php wpchill-folders/tests/test-desktop-import.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_desktop_assert( $ok, $msg ) {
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
function wpchill_folders_desktop_is_error( $value ) {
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

if ( ! function_exists( 'sanitize_file_name' ) ) {
	/**
	 * @param string $filename Filename.
	 * @return string
	 */
	function sanitize_file_name( $filename ) {
		return preg_replace( '/[^A-Za-z0-9._-]+/', '-', (string) $filename );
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
use WPChill\Folders\Import\Desktop_Import_Service;
use WPChill\Folders\Import\Desktop_Tree_Planner;

$planner_file = dirname( __DIR__ ) . '/includes/import/class-desktop-tree-planner.php';
wpchill_folders_desktop_assert( is_readable( $planner_file ), 'Desktop_Tree_Planner class file exists' );

if ( is_readable( $planner_file ) ) {
	require_once $planner_file;
}

$plan = Desktop_Tree_Planner::plan(
	array(
		'Photos/a.jpg',
		'Photos/Vacation/b.jpg',
		'Photos/Vacation/c.png',
		'loose.gif',
	)
);

wpchill_folders_desktop_assert( isset( $plan['folders'], $plan['files'] ), 'plan has folders and files' );
wpchill_folders_desktop_assert( 2 === count( $plan['folders'] ), 'two nested media folders from paths' );
wpchill_folders_desktop_assert(
	'Photos' === $plan['folders'][0]['path'] && 'Photos' === $plan['folders'][0]['name'] && '' === $plan['folders'][0]['parent_path'],
	'Photos is root folder in plan'
);
wpchill_folders_desktop_assert(
	'Photos/Vacation' === $plan['folders'][1]['path'] && 'Vacation' === $plan['folders'][1]['name'] && 'Photos' === $plan['folders'][1]['parent_path'],
	'Vacation nests under Photos'
);
wpchill_folders_desktop_assert( 4 === count( $plan['files'] ), 'four files in plan' );
wpchill_folders_desktop_assert(
	'Photos' === $plan['files'][0]['folder_path'] && 'a.jpg' === $plan['files'][0]['filename'],
	'Photos/a.jpg maps to Photos folder'
);
wpchill_folders_desktop_assert(
	'' === $plan['files'][3]['folder_path'] && 'loose.gif' === $plan['files'][3]['filename'],
	'root file has empty folder_path'
);

$empty = Desktop_Tree_Planner::plan( array( '', '   ' ) );
wpchill_folders_desktop_assert( array() === $empty['folders'] && array() === $empty['files'], 'blank paths yield empty plan' );

$service_file = dirname( __DIR__ ) . '/includes/import/class-desktop-import-service.php';
wpchill_folders_desktop_assert( is_readable( $service_file ), 'Desktop_Import_Service class file exists' );

if ( is_readable( $service_file ) ) {
	require_once $service_file;
}

$folders  = new In_Memory_Folder_Repository();
$service  = new Folder_Service( $folders );
$importer = new Desktop_Import_Service( $service );

$applied = $importer->apply_folder_plan( $plan, null );
wpchill_folders_desktop_assert( ! wpchill_folders_desktop_is_error( $applied ), 'apply folder plan succeeds' );
wpchill_folders_desktop_assert( isset( $applied['path_map']['Photos'], $applied['path_map']['Photos/Vacation'] ), 'path_map has both folders' );
wpchill_folders_desktop_assert( 2 === (int) $applied['created'], 'created two folders' );

$photos = $service->find( (int) $applied['path_map']['Photos'] );
$vac    = $service->find( (int) $applied['path_map']['Photos/Vacation'] );
wpchill_folders_desktop_assert( is_array( $photos ) && 'Photos' === $photos['name'], 'Photos folder created' );
wpchill_folders_desktop_assert(
	is_array( $vac ) && 'Vacation' === $vac['name'] && (int) $photos['id'] === (int) $vac['parent_id'],
	'Vacation parent is Photos'
);

$parent = $service->create( array( 'name' => 'Inbox' ) );
$nested = $importer->apply_folder_plan( $plan, (int) $parent['id'] );
wpchill_folders_desktop_assert( ! wpchill_folders_desktop_is_error( $nested ), 'apply under parent succeeds' );
$under = $service->find( (int) $nested['path_map']['Photos'] );
wpchill_folders_desktop_assert(
	is_array( $under ) && (int) $parent['id'] === (int) $under['parent_id'],
	'desktop tree roots under selected parent'
);

$folder_id_for_loose = Desktop_Import_Service::folder_id_for_file( $applied['path_map'], '' );
wpchill_folders_desktop_assert( null === $folder_id_for_loose, 'root files get null folder id (parent upload target)' );
$folder_id_for_photo = Desktop_Import_Service::folder_id_for_file( $applied['path_map'], 'Photos' );
wpchill_folders_desktop_assert( (int) $applied['path_map']['Photos'] === (int) $folder_id_for_photo, 'Photos file maps to Photos id' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll desktop import tests passed.\n";
exit( 0 );
