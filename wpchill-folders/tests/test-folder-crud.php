<?php
/**
 * CLI tests: media folder flat CRUD via Folder_Service (REST façade).
 *
 * php wpchill-folders/tests/test-folder-crud.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_crud_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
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

$repo    = new In_Memory_Folder_Repository();
$service = new Folder_Service( $repo );

$created = $service->create( array( 'name' => 'Hero Shots' ) );
wpchill_folders_crud_assert( is_array( $created ), 'create returns array' );
wpchill_folders_crud_assert( ! empty( $created['id'] ), 'create returns id' );
wpchill_folders_crud_assert( 'Hero Shots' === $created['name'], 'create keeps name' );
wpchill_folders_crud_assert( null === $created['parent_id'], 'flat create has null parent_id' );

$list = $service->list_flat();
wpchill_folders_crud_assert( 1 === count( $list ), 'list_flat has one media folder' );

$renamed = $service->rename( (int) $created['id'], 'Heroes' );
wpchill_folders_crud_assert( is_array( $renamed ) && 'Heroes' === $renamed['name'], 'rename updates name' );

$missing = $service->rename( 99999, 'Nope' );
wpchill_folders_crud_assert( is_wp_error_like( $missing ), 'rename missing id fails' );

$deleted = $service->delete( (int) $created['id'] );
wpchill_folders_crud_assert( true === $deleted, 'delete returns true' );
wpchill_folders_crud_assert( 0 === count( $service->list_flat() ), 'list_flat empty after delete' );

$delete_missing = $service->delete( (int) $created['id'] );
wpchill_folders_crud_assert( is_wp_error_like( $delete_missing ), 'delete missing id fails' );

$empty_name = $service->create( array( 'name' => '   ' ) );
wpchill_folders_crud_assert( is_wp_error_like( $empty_name ), 'empty name rejected' );

/**
 * @param mixed $value Value.
 * @return bool
 */
function is_wp_error_like( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	// CLI without WP_Error: service returns array shape { code, message }.
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
