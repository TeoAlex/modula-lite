<?php
/**
 * CLI tests: Folders workspace menu + media folder location apply.
 *
 * php wpchill-folders/tests/test-folders-workspace.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_workspace_assert( $ok, $msg ) {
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

if ( ! function_exists( 'add_filter' ) ) {
	/**
	 * @return true
	 */
	function add_filter() {
		return true;
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function __( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html__( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'esc_attr' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_attr( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'esc_html' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html( $text ) {
		return $text;
	}
}

$GLOBALS['wpchill_folders_test_media_pages'] = array();

if ( ! function_exists( 'add_media_page' ) ) {
	/**
	 * @param string   $page_title Page title.
	 * @param string   $menu_title Menu title.
	 * @param string   $capability Capability.
	 * @param string   $menu_slug  Slug.
	 * @param callable $callback   Render callback.
	 * @return void
	 */
	function add_media_page( $page_title, $menu_title, $capability, $menu_slug, $callback ) {
		$GLOBALS['wpchill_folders_test_media_pages'][] = array(
			'page_title' => $page_title,
			'menu_title' => $menu_title,
			'capability' => $capability,
			'menu_slug'  => $menu_slug,
			'callback'   => $callback,
		);
	}
}

if ( ! function_exists( 'current_user_can' ) ) {
	/**
	 * @return true
	 */
	function current_user_can() {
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

wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders',
		'capability'  => 'upload_files',
		'asset_url'   => 'https://example.test/wpchill-folders/',
		'asset_path'  => '/tmp/',
	)
);

\WPChill\Folders\Admin\Folders_Workspace::register_menu();
wpchill_folders_workspace_assert( 1 === count( $GLOBALS['wpchill_folders_test_media_pages'] ), 'Folders workspace registers Media → Folders' );
$page = $GLOBALS['wpchill_folders_test_media_pages'][0];
wpchill_folders_workspace_assert( 'wpchill-folders' === $page['menu_slug'], 'workspace menu slug is wpchill-folders' );
wpchill_folders_workspace_assert( 'Folders' === $page['menu_title'], 'workspace menu title is Folders' );

wpchill_folders_workspace_assert(
	true === \WPChill\Folders\Admin\Folders_Workspace::is_workspace_screen( 'media_page_wpchill-folders' ),
	'workspace screen detects Folders page'
);
wpchill_folders_workspace_assert(
	false === \WPChill\Folders\Admin\Folders_Workspace::is_workspace_screen( 'media_page_wpchill-folders-storage' ),
	'workspace screen ignores Folders Storage page'
);

use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Rest\Folders_Controller;
use WPChill\Folders\Rest\Memberships_Controller;

$folders = new In_Memory_Folder_Repository();
$folder  = $folders->insert(
	array(
		'name' => 'Docs',
		'slug' => 'docs',
	)
);
$memberships = new Membership_Service(
	new In_Memory_Membership_Repository(),
	$folders,
	new In_Memory_Foldable_Object_Provider(
		array(
			array(
				'object_id'   => 55,
				'object_type' => 'attachment',
			),
		)
	)
);
Memberships_Controller::set_service( $memberships );
Folders_Controller::set_service( new Folder_Service( $folders, new In_Memory_Membership_Repository() ) );

$assigned = \WPChill\Folders\Admin\Attachment_Location::apply_location( 55, (string) $folder['id'] );
wpchill_folders_workspace_assert( ! empty( $assigned['folder_id'] ) && (int) $assigned['folder_id'] === (int) $folder['id'], 'location UI assigns media folder' );

$cleared = \WPChill\Folders\Admin\Attachment_Location::apply_location( 55, '' );
wpchill_folders_workspace_assert( null === $cleared['folder_id'], 'empty location means Uncategorized' );

$html = \WPChill\Folders\Admin\Attachment_Location::folder_options_html( (int) $folder['id'] );
wpchill_folders_workspace_assert( false !== strpos( $html, 'Uncategorized' ), 'location options include Uncategorized' );
wpchill_folders_workspace_assert( false !== strpos( $html, 'Docs' ), 'location options include media folder name' );

echo $failures ? "FAILED {$failures}\n" : "ALL PASS\n";
exit( $failures ? 1 : 0 );
