<?php
/**
 * Folders workspace admin app (Media → Folders).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Admin;

use WPChill\Folders\Plugin;
use WPChill\Folders\Rest\Source_Groups_Controller;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folders_Workspace
 */
final class Folders_Workspace {

	const MENU_SLUG = 'wpchill-folders';

	/**
	 * @return void
	 */
	public static function register_hooks() {
		if ( ! function_exists( 'add_action' ) ) {
			return;
		}

		add_action( 'admin_menu', array( __CLASS__, 'register_menu' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
	}

	/**
	 * @return void
	 */
	public static function register_menu() {
		if ( ! function_exists( 'add_media_page' ) && ! function_exists( 'add_submenu_page' ) ) {
			return;
		}

		if ( ! self::current_user_can_manage() ) {
			return;
		}

		$config     = Plugin::instance() ? Plugin::instance()->config() : null;
		$capability = $config ? $config->capability() : 'upload_files';

		if ( function_exists( 'add_media_page' ) ) {
			add_media_page(
				__( 'Folders', 'wpchill-folders' ),
				__( 'Folders', 'wpchill-folders' ),
				$capability,
				self::MENU_SLUG,
				array( __CLASS__, 'render' )
			);
			return;
		}

		add_submenu_page(
			'upload.php',
			__( 'Folders', 'wpchill-folders' ),
			__( 'Folders', 'wpchill-folders' ),
			$capability,
			self::MENU_SLUG,
			array( __CLASS__, 'render' )
		);
	}

	/**
	 * @param string $hook Admin page hook.
	 * @return void
	 */
	public static function enqueue( $hook ) {
		if ( ! self::is_workspace_screen( $hook ) ) {
			return;
		}

		if ( ! self::current_user_can_manage() ) {
			return;
		}

		$config = Plugin::instance() ? Plugin::instance()->config() : null;
		if ( null === $config ) {
			return;
		}

		$asset_path = self::trailing_slash( $config->asset_path() );
		$asset_url  = self::trailing_slash( $config->asset_url() );
		$asset_file = $asset_path . 'folders-workspace.asset.php';

		if ( '' === $asset_path || '' === $asset_url || ! is_readable( $asset_file ) ) {
			return;
		}

		$asset = include $asset_file;
		if ( ! is_array( $asset ) ) {
			$asset = array();
		}

		$dependencies = isset( $asset['dependencies'] ) && is_array( $asset['dependencies'] )
			? $asset['dependencies']
			: array( 'wp-element', 'wp-api-fetch', 'wp-i18n', 'wp-components' );
		$version      = isset( $asset['version'] ) ? (string) $asset['version'] : WPCHILL_FOLDERS_VERSION;

		if ( function_exists( 'wp_enqueue_script' ) ) {
			wp_enqueue_script(
				'wpchill-folders-workspace',
				$asset_url . 'folders-workspace.js',
				$dependencies,
				$version,
				true
			);

			if ( function_exists( 'wp_add_inline_script' ) && function_exists( 'wp_json_encode' ) ) {
				wp_add_inline_script(
					'wpchill-folders-workspace',
					'window.wpchillFoldersWorkspace = ' . wp_json_encode( self::boot_data() ) . ';',
					'before'
				);
			} elseif ( function_exists( 'wp_localize_script' ) ) {
				wp_localize_script(
					'wpchill-folders-workspace',
					'wpchillFoldersWorkspace',
					self::boot_data()
				);
			}
		}

		if ( function_exists( 'wp_enqueue_style' ) ) {
			wp_enqueue_style( 'wp-components' );
			if ( is_readable( $asset_path . 'folders-workspace.css' ) ) {
				wp_enqueue_style(
					'wpchill-folders-workspace',
					$asset_url . 'folders-workspace.css',
					array( 'wp-components', 'dashicons' ),
					$version
				);
			}
		}
	}

	/**
	 * @return array
	 */
	public static function boot_data() {
		$storage       = false;
		$folders       = false;
		$folders_url   = '';
		$source_groups = array();
		$row_actions   = array(
			'media_folder'  => array(),
			'remote_prefix' => array(),
		);
		$storage_url   = '';

		if ( Plugin::is_loaded() ) {
			$plugin      = Plugin::instance();
			$storage     = $plugin->config()->storage();
			$folders     = $plugin->config()->folders();
			$folders_url = $plugin->config()->folders_upsell_url();
			if ( $storage ) {
				$payload       = Source_Groups_Controller::get_source_groups_payload();
				$source_groups = isset( $payload['groups'] ) && is_array( $payload['groups'] )
					? $payload['groups']
					: array();
				if ( function_exists( 'admin_url' ) ) {
					$storage_url = admin_url( 'upload.php?page=' . Folders_Settings::MENU_SLUG );
				}
			}
			$row_actions['media_folder']  = $plugin->row_actions()->for_slot( 'media_folder' );
			$row_actions['remote_prefix'] = $plugin->row_actions()->for_slot( 'remote_prefix' );
		}

		return array(
			'restUrl'      => function_exists( 'rest_url' )
				? rest_url( WPCHILL_FOLDERS_REST_NAMESPACE . '/' )
				: '/wp-json/' . WPCHILL_FOLDERS_REST_NAMESPACE . '/',
			'restNonce'    => function_exists( 'wp_create_nonce' ) ? wp_create_nonce( 'wp_rest' ) : '',
			'uploadUrl'    => function_exists( 'admin_url' ) ? admin_url( 'async-upload.php' ) : '',
			'uploadNonce'  => function_exists( 'wp_create_nonce' ) ? wp_create_nonce( 'media-form' ) : '',
			'storage'          => $storage,
			'folders'          => $folders,
			'foldersUpsellUrl' => $folders_url,
			'sourceGroups'     => $source_groups,
			'rowActions'   => $row_actions,
			'storageUrl'   => $storage_url,
			'mediaUrl'     => function_exists( 'admin_url' ) ? admin_url( 'upload.php' ) : '',
		);
	}

	/**
	 * @return void
	 */
	public static function render() {
		if ( ! self::current_user_can_manage() ) {
			return;
		}

		echo '<div class="wrap wpchill-folders-workspace-wrap">';
		echo '<h1 class="wpchill-folders-workspace-title">' . esc_html__( 'Folders', 'wpchill-folders' ) . '</h1>';
		echo '<div id="wpchill-folders-workspace" class="wpchill-folders-workspace"></div>';
		echo '</div>';
	}

	/**
	 * @param string $hook Admin hook.
	 * @return bool
	 */
	public static function is_workspace_screen( $hook ) {
		return is_string( $hook ) && false !== strpos( $hook, self::MENU_SLUG ) && false === strpos( $hook, 'wpchill-folders-storage' );
	}

	/**
	 * @return bool
	 */
	private static function current_user_can_manage() {
		if ( ! Plugin::is_loaded() ) {
			return false;
		}
		$capability = Plugin::instance()->config()->capability();
		return function_exists( 'current_user_can' ) ? current_user_can( $capability ) : true;
	}

	/**
	 * @param string $path Path or URL.
	 * @return string
	 */
	private static function trailing_slash( $path ) {
		if ( function_exists( 'trailingslashit' ) ) {
			return trailingslashit( (string) $path );
		}
		return rtrim( (string) $path, '/' ) . '/';
	}
}
