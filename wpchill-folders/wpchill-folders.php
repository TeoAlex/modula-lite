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
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-folder-color.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-folder-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-in-memory-folder-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-wpdb-folder-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/folders/class-folder-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-membership-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-in-memory-membership-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-wpdb-membership-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/memberships/class-membership-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/collections/class-collection-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/collections/class-in-memory-collection-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/collections/class-wpdb-collection-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/collections/class-collection-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/favorites/class-favorite-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/favorites/class-in-memory-favorite-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/favorites/class-wpdb-favorite-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/favorites/class-favorite-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/usage/class-usage-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/usage/class-in-memory-usage-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/usage/class-wpdb-usage-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/usage/class-usage-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/discovery/class-attachment-content-hasher.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/discovery/class-in-memory-attachment-content-hasher.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/discovery/class-wp-attachment-content-hasher.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/discovery/class-discovery-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/attachments/class-attachment-gateway.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/attachments/class-in-memory-attachment-gateway.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/attachments/class-wp-attachment-gateway.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/class-mutation-lock.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/attachments/class-file-ops-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/attachments/class-clipboard-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-desktop-tree-planner.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-desktop-import-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-importer-table-reader.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-in-memory-importer-table-reader.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-wpdb-importer-table-reader.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-importer-term-reader.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-in-memory-importer-term-reader.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-wp-importer-term-reader.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-folders-importer.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-filebird-folders-importer.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-happyfiles-folders-importer.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-rml-folders-importer.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/import/class-folders-import-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/objects/class-foldable-object-provider.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/objects/class-in-memory-foldable-object-provider.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/objects/class-wp-attachment-object-provider.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-source-group-list-adapter.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-source-group-registry.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-in-memory-source-group-list-adapter.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-row-action-registry.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-connection-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-in-memory-connection-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-option-connection-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-connection-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-connection-tester.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-always-ok-connection-tester.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-s3-compatible-request.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-s3-compatible-public-read.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-s3-compatible-connection-tester.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-bucket-catalog.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-in-memory-bucket-catalog.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-s3-compatible-bucket-catalog.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-s3-compatible-source-group-list-adapter.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-wordpress-image-size-key.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-provider-map-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-in-memory-provider-map-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-option-provider-map-repository.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-ingest-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-cloud-delete-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-object-store.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-in-memory-object-store.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-s3-compatible-object-store.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-conditional-object-store.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-offload-transfer-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-library-offload-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-folder-transfer-copier.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-offload-folder-transfer-copier.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-folder-transfer-state.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-folder-transfer-service.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/storage/class-attachment-url-rewriter.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-status-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-source-groups-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-cloud-delete-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-connections-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-folder-transfers-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-folders-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-memberships-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-favorites-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-usage-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-file-ops-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-import-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-collections-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-folder-parity-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-discovery-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/rest/class-objects-controller.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-attachment-query-filter.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-media-library.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-upload-into-folder.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-attachment-location.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-folders-workspace.php';
	require_once WPCHILL_FOLDERS_PATH . 'includes/admin/class-folders-settings.php';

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
	 *     @type bool   $storage     Storage entitlement (default false).
	 *     @type bool   $folders     Folders entitlement for collections, colors, and tree copy (default false).
	 *     @type string $folders_upsell_url Optional URL shown when Folders entitlement is off.
	 * }
	 * @return bool True if this call booted the library; false if already loaded.
	 */
	function wpchill_folders_init( array $config = array() ) {
		return \WPChill\Folders\Plugin::init( $config );
	}

	/**
	 * Register a source group. No-op when storage entitlement is false.
	 *
	 * @param string                                            $id      Source group id.
	 * @param string                                            $label   Sidebar label.
	 * @param \WPChill\Folders\Storage\Source_Group_List_Adapter $adapter List adapter.
	 * @return bool
	 */
	function wpchill_folders_register_source_group( $id, $label, \WPChill\Folders\Storage\Source_Group_List_Adapter $adapter ) {
		if ( ! \WPChill\Folders\Plugin::is_loaded() ) {
			return false;
		}

		return \WPChill\Folders\Plugin::instance()->source_groups()->register( $id, $label, $adapter );
	}

	/**
	 * Register a host action on a tree-row slot (media_folder or remote_prefix).
	 *
	 * @param string $slot   Slot name.
	 * @param array  $action Action with id and label.
	 * @return bool
	 */
	function wpchill_folders_register_row_action( $slot, array $action ) {
		if ( ! \WPChill\Folders\Plugin::is_loaded() ) {
			return false;
		}

		return \WPChill\Folders\Plugin::instance()->row_actions()->register( $slot, $action );
	}
}
