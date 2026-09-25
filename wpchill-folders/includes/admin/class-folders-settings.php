<?php
/**
 * Folders settings screen (storage connections). Library-owned; not a Modula tab.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Admin;

use WPChill\Folders\Plugin;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folders_Settings
 */
final class Folders_Settings {

	const MENU_SLUG = 'wpchill-folders-storage';

	/**
	 * @return void
	 */
	public static function register_hooks() {
		if ( ! function_exists( 'add_action' ) ) {
			return;
		}

		add_action( 'admin_menu', array( __CLASS__, 'register_menu' ), 20 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
	}

	/**
	 * @return void
	 */
	public static function register_menu() {
		if ( ! function_exists( 'add_submenu_page' ) ) {
			return;
		}

		if ( ! self::storage_enabled() ) {
			return;
		}

		$config     = Plugin::instance()->config();
		$capability = $config->capability();

		add_submenu_page(
			'upload.php',
			__( 'Folders Storage', 'wpchill-folders' ),
			__( 'Folders Storage', 'wpchill-folders' ),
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
		if ( ! self::is_settings_screen( $hook ) ) {
			return;
		}

		if ( ! self::current_user_can_manage() ) {
			return;
		}

		$config = Plugin::instance() ? Plugin::instance()->config() : null;
		if ( null === $config ) {
			return;
		}

		$asset_url  = self::trailing_slash( $config->asset_url() );
		$asset_path = self::trailing_slash( $config->asset_path() );
		$asset_file = $asset_path . 'storage-settings.asset.php';
		$asset      = file_exists( $asset_file ) ? include $asset_file : array(
			'dependencies' => array( 'wp-element', 'wp-api-fetch', 'wp-i18n', 'wp-components' ),
			'version'      => WPCHILL_FOLDERS_VERSION,
		);

		wp_enqueue_style( 'wp-components' );

		$style_path = $asset_path . 'storage-settings.css';
		if ( file_exists( $style_path ) ) {
			wp_enqueue_style(
				'wpchill-folders-storage-settings',
				$asset_url . 'storage-settings.css',
				array( 'wp-components' ),
				isset( $asset['version'] ) ? $asset['version'] : WPCHILL_FOLDERS_VERSION
			);
		}

		wp_enqueue_script(
			'wpchill-folders-storage-settings',
			$asset_url . 'storage-settings.js',
			isset( $asset['dependencies'] ) ? $asset['dependencies'] : array( 'wp-element', 'wp-api-fetch', 'wp-i18n', 'wp-components' ),
			isset( $asset['version'] ) ? $asset['version'] : WPCHILL_FOLDERS_VERSION,
			true
		);

		wp_localize_script(
			'wpchill-folders-storage-settings',
			'wpchillFoldersStorageSettings',
			self::boot_data()
		);
	}

	/**
	 * @return array
	 */
	public static function boot_data() {
		$rest_url = '';
		if ( function_exists( 'rest_url' ) ) {
			$rest_url = self::trailing_slash( rest_url( WPCHILL_FOLDERS_REST_NAMESPACE ) );
		}

		$nonce = '';
		if ( function_exists( 'wp_create_nonce' ) ) {
			$nonce = wp_create_nonce( 'wp_rest' );
		}

		return array(
			'restUrl'   => $rest_url,
			'restNonce' => $nonce,
			'namespace' => WPCHILL_FOLDERS_REST_NAMESPACE,
		);
	}

	/**
	 * @return void
	 */
	public static function render() {
		if ( ! self::current_user_can_manage() ) {
			return;
		}

		echo '<div class="wrap">';
		echo '<h1>' . esc_html__( 'Folders Storage', 'wpchill-folders' ) . '</h1>';
		echo '<div id="wpchill-folders-storage-settings"></div>';
		echo '</div>';
	}

	/**
	 * @param string $hook Admin hook.
	 * @return bool
	 */
	private static function is_settings_screen( $hook ) {
		return is_string( $hook ) && false !== strpos( $hook, self::MENU_SLUG );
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
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}

	/**
	 * @param string $path Path or URL.
	 * @return string
	 */
	private static function trailing_slash( $path ) {
		if ( function_exists( 'trailingslashit' ) ) {
			return trailingslashit( $path );
		}
		return rtrim( (string) $path, '/' ) . '/';
	}
}
