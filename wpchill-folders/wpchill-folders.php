<?php
/**
 * WPChill Folders — portable media-folder library entry.
 *
 * Hard-isolated copy unit. Hosts call wpchill_folders_init() only.
 *
 * @package WPChill_Folders
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'wpchill_folders_init' ) ) {

	define( 'WPCHILL_FOLDERS_VERSION', '0.1.0' );
	define( 'WPCHILL_FOLDERS_PATH', __DIR__ . '/' );
	define( 'WPCHILL_FOLDERS_REST_NAMESPACE', 'wpchill-folders/v1' );

	require_once WPCHILL_FOLDERS_PATH . 'includes/class-config.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/class-plugin.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/class-schema.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-folder-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-in-memory-folder-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-wpdb-folder-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-folder-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-membership-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-in-memory-membership-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-wpdb-membership-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-membership-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/objects/class-foldable-object-provider.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/objects/class-in-memory-foldable-object-provider.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/objects/class-wp-attachment-object-provider.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-status-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-folders-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-memberships-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-objects-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-attachment-query-filter.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-media-library.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-upload-into-folder.php';

	/**
	 * Bootstrap the library. First successful call wins (singleton).
	 *
	 * @param array $config {
	 *     Host configuration.
	 *
	 *     @type string $text_domain Text domain for translations.
	 *     @type string $capability  Capability required for REST (default upload_files).
	 *     @type string $asset_url   Base URL for built assets (optional until UI tickets).
	 *     @type string $asset_path  Base filesystem path for assets (optional).
	 *     @type array  $object_types Foldable object type registry (optional).
	 * }
	 * @return bool True if this call booted the library; false if already loaded.
	 */
	function wpchill_folders_init( array $config = array() ) {
		return \WPChill\Folders\Plugin::init( $config );
	}
}
