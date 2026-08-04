<?php
/**
 * Modula 3.0 beta opt-in (general settings → React gallery + settings editor).
 *
 * @package Modula
 */

namespace Modula\V2;

defined( 'ABSPATH' ) || exit;

/**
 * Class Beta_Settings
 */
final class Beta_Settings {

	/**
	 * wp_options key (also the general-settings field name).
	 */
	public const OPTION = 'modula_modern_beta';

	/**
	 * @return void
	 */
	public static function init() {
		add_filter( 'modula_use_modern_shortcode', array( __CLASS__, 'filter_modern_shortcode' ), 5 );
		add_filter( 'modula_enable_modern_settings_editor', array( __CLASS__, 'filter_settings_editor' ), 5 );
	}

	/**
	 * Whether the site opted into the v2 frontend shortcode and React settings editor.
	 *
	 * @return bool
	 */
	public static function is_enabled() {
		return (bool) get_option( self::OPTION, false );
	}

	/**
	 * @param bool $_enabled Unused prior value; beta flag is the sole gate.
	 * @return bool
	 */
	public static function filter_modern_shortcode( $_enabled ) {
		return self::is_enabled();
	}

	/**
	 * @param bool $_enabled Unused prior value; beta flag is the sole gate.
	 * @return bool
	 */
	public static function filter_settings_editor( $_enabled ) {
		return self::is_enabled();
	}
}
