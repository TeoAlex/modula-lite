<?php
/**
 * Loads the canonical v2 settings schema document from PHP (types, defaults, items, metadata).
 * The array lives in includes/v2/settings/data/settings-v2-document.php.
 *
 * @package Modula
 */

namespace Modula\V2\Settings;

defined( 'ABSPATH' ) || exit;

/**
 * Class Settings_Schema_Document
 */
class Settings_Schema_Document {

	/**
	 * @var array<string, mixed>|null
	 */
	private static $document = null;

	/**
	 * Full document: $schema, $id, title, description, version, settings, items, flatToGroupedMapping*, etc.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_document() {
		if ( null !== self::$document ) {
			return self::$document;
		}
		$data_file = __DIR__ . '/data/settings-v2-document.php';
		if ( ! is_readable( $data_file ) ) {
			self::$document = array();
			return self::$document;
		}
		/** @var array<string, mixed> $loaded */
		$loaded         = require $data_file;
		self::$document = is_array( $loaded ) ? $loaded : array();
		return self::$document;
	}

	/**
	 * Uncached tree under `settings` (not filtered — use Registry::get_schema() for filtered settings).
	 *
	 * @return array<string, array<string, array<string, mixed>>>
	 */
	public static function get_settings_tree_raw() {
		$doc = self::get_document();
		return isset( $doc['settings'] ) && is_array( $doc['settings'] ) ? $doc['settings'] : array();
	}

	/**
	 * Remove keys used only by the settings editor export (labels, select option text, product gates). Keeps runtime / REST schema lean.
	 *
	 * @param array<string, array<string, mixed>> $settings Group => field key => definition.
	 * @return array<string, array<string, mixed>>
	 */
	public static function strip_editor_presentation_keys_from_settings( array $settings ) {
		$out = array();
		foreach ( $settings as $group => $fields ) {
			if ( ! is_array( $fields ) ) {
				$out[ $group ] = $fields;
				continue;
			}
			$out[ $group ] = array();
			foreach ( $fields as $key => $def ) {
				if ( is_array( $def ) && ! empty( $def['editorPresentationOnly'] ) ) {
					continue;
				}
				if ( ! is_array( $def ) ) {
					$out[ $group ][ $key ] = $def;
					continue;
				}
				$clean = $def;
				unset(
					$clean['editorLabel'],
					$clean['enumOptionLabels'],
					$clean['editorControl'],
					$clean['editorDescription'],
					$clean['proEnhancements'],
					$clean['editorGalleryTypeUpsell'],
					$clean['editorLightboxLiteUpsell'],
					$clean['editorShowInLite'],
					$clean['editorDisabledInLite'],
					$clean['editorOmitControlInLite'],
					$clean['editorOmitFromSettingsSidebar'],
					$clean['editorRequiresExtensionEnabled'],
					$clean['editorPresentationOnly']
				);
				$out[ $group ][ $key ] = $clean;
			}
		}
		return $out;
	}

	/**
	 * Reset cached document (tests / late-loaded overrides).
	 */
	public static function reset() {
		self::$document = null;
	}
}
