<?php
/**
 * Thin Modula host bootstrap for wpchill-folders (outside the copy unit).
 *
 * @package Modula
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Load and init the portable media-folder library.
 *
 * @return void
 */
function modula_bootstrap_wpchill_folders() {
	$entry = MODULA_PATH . 'wpchill-folders/wpchill-folders.php';
	if ( ! is_readable( $entry ) ) {
		return;
	}

	require_once $entry;

	if ( ! function_exists( 'wpchill_folders_init' ) ) {
		return;
	}

	wpchill_folders_init(
		array(
			'text_domain'  => 'modula-best-grid-gallery',
			'capability'   => 'upload_files',
			'asset_url'    => MODULA_URL . 'wpchill-folders/build/',
			'asset_path'   => MODULA_PATH . 'wpchill-folders/build/',
			'object_types' => array( 'attachment' ),
		)
	);
}

modula_bootstrap_wpchill_folders();
