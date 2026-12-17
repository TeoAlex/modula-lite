<?php
/**
 * Native Divi 5 registration of the Divi module (ADR 0060).
 *
 * Only Divi 5 fires these hooks, so on Divi 4 and with the Divi Builder plugin (4.x) no Divi 5
 * code is loaded. The Divi 4 registration (divi-extension/) stays and renders unconverted pages.
 *
 * @package Modula
 */

use ET\Builder\VisualBuilder\Assets\PackageBuildManager;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Modula_Divi5 {

	/**
	 * Build output of apps/divi-module, relative to the plugin root: the builder bundle, its
	 * asset file, module.json and conversion-outline.json.
	 */
	const BUILD_DIR = 'assets/js/divi-module/';

	public function __construct() {
		// Divi 5 bootstraps its module library on `init` priority 0, after plugins load.
		add_action( 'divi_module_library_modules_dependency_tree', array( $this, 'add_module' ) );
		add_action( 'divi_visual_builder_assets_before_enqueue_scripts', array( $this, 'register_builder_script' ) );
		add_action( 'divi_visual_builder_assets_before_enqueue_app_window_scripts', array( Modula_Divi_Gallery::class, 'enqueue_builder_preview_assets' ) );
	}

	/**
	 * Add the Modula Gallery module to Divi 5's module library.
	 *
	 * @param \ET\Builder\Framework\DependencyManagement\DependencyTree $dependency_tree Divi 5 module dependencies.
	 * @return void
	 */
	public function add_module( $dependency_tree ): void {
		// Implements a Divi 5 interface, so it can only be loaded once Divi 5 is running.
		require_once __DIR__ . '/class-modula-divi5-gallery-module.php';

		$dependency_tree->add_dependency( new Modula_Divi5_Gallery_Module( MODULA_PATH . self::BUILD_DIR ) );
	}

	/**
	 * Load the module's builder script in the Visual Builder app window, where Divi renders modules.
	 * It hands the Builder preview to the shared script, which the app-window enqueue loads.
	 *
	 * @return void
	 */
	public function register_builder_script(): void {
		$asset_file = MODULA_PATH . self::BUILD_DIR . 'index.asset.php';

		if ( ! file_exists( $asset_file ) ) {
			return;
		}

		$asset = require $asset_file;

		PackageBuildManager::register_package_build(
			array(
				'name'    => 'modula-divi-module',
				'version' => $asset['version'],
				'script'  => array(
					'src'                => MODULA_URL . self::BUILD_DIR . 'index.js',
					'deps'               => array_merge( $asset['dependencies'], array( 'modula-builder-preview' ) ),
					'enqueue_top_window' => false,
					'enqueue_app_window' => true,
				),
			)
		);
	}
}

new Modula_Divi5();
