<?php
/**
 * Read side of the animation catalog (data/animation-catalog.php): the hover
 * builder primitives, the built-in presets and the curated Motion menus.
 *
 * @package Modula
 */

namespace Modula\V2\Motion;

defined( 'ABSPATH' ) || exit;

/**
 * Settings schema enums, the sanitizer, the hover builder policy and the
 * frontend read the catalog through this class. The editor reads the same
 * data from the generated `modula-animation-catalog.js`.
 */
final class Animation_Catalog {
	/**
	 * Gallery types value meaning "every gallery type".
	 */
	public const ALL_TYPES = 'all';

	/**
	 * @var array<string,mixed>|null
	 */
	private static $data = null;

	/**
	 * The whole catalog, as data/animation-catalog.php declares it.
	 *
	 * @return array{primitives:array<string,array{builderFields:array<int,string>,items:array<int,array<string,mixed>>}>,presets:array<int,array<string,mixed>>,menus:array<string,array<string,mixed>>}
	 */
	public static function data(): array {
		if ( null === self::$data ) {
			self::$data = require __DIR__ . '/data/animation-catalog.php';
		}
		return self::$data;
	}

	/**
	 * @param string $kind Primitive kind: `card`, `graphic` or `layer`.
	 * @return array<int,array<string,mixed>> The kind's primitives in menu order; empty for an unknown kind.
	 */
	public static function primitives( string $kind ): array {
		return self::data()['primitives'][ $kind ]['items'] ?? array();
	}

	/**
	 * @param string $kind Primitive kind.
	 * @return array<int,string>
	 */
	public static function primitive_ids( string $kind ): array {
		return array_column( self::primitives( $kind ), 'id' );
	}

	/**
	 * Allowed values of a `hover.builder` key that stores a primitive id
	 * (`cardTreatment`, `graphicElement`, `titleEnter`, …).
	 *
	 * @param string $field Builder key.
	 * @return array<int,string> Empty when no primitive kind owns the key.
	 */
	public static function builder_field_ids( string $field ): array {
		foreach ( self::data()['primitives'] as $kind => $definition ) {
			if ( in_array( $field, $definition['builderFields'], true ) ) {
				return self::primitive_ids( $kind );
			}
		}
		return array();
	}

	/**
	 * @param string $kind Preset kind: `hover` (or `entrance`, once the catalog has them).
	 * @return array<string,array<string,mixed>> Presets keyed by id, in catalog order.
	 */
	public static function presets( string $kind ): array {
		$presets = array();
		foreach ( self::data()['presets'] as $preset ) {
			if ( $kind === $preset['kind'] ) {
				$presets[ $preset['id'] ] = $preset;
			}
		}
		return $presets;
	}

	/**
	 * The curated Motion menu for a kind: the entries that exist in the
	 * catalog today, in menu order. Entries a later ticket still has to add
	 * (`pending`) are left out.
	 *
	 * @param string $kind `hover` or `entrance`.
	 * @return array<int,array{id:string,label:string}>
	 */
	public static function menu( string $kind ): array {
		$items = self::data()['menus'][ $kind ]['items'] ?? array();
		$menu  = array();
		foreach ( $items as $item ) {
			if ( isset( $item['pending'] ) ) {
				continue;
			}
			$menu[] = array(
				'id'    => $item['id'],
				'label' => $item['label'],
			);
		}
		return $menu;
	}

	/**
	 * @param string $kind         `hover` or `entrance`.
	 * @param string $gallery_type `general.type`.
	 * @return bool The Motion menu for this kind is hidden for the gallery type.
	 */
	public static function menu_hidden_for_type( string $kind, string $gallery_type ): bool {
		$hidden = self::data()['menus'][ $kind ]['hiddenForTypes'] ?? array();
		return in_array( $gallery_type, $hidden, true );
	}

	/**
	 * @param array<string,mixed> $entry        A primitive or a preset.
	 * @param string              $gallery_type `general.type`.
	 * @return bool
	 */
	public static function supports_type( array $entry, string $gallery_type ): bool {
		$types = $entry['galleryTypes'] ?? array();
		return self::ALL_TYPES === $types || ( is_array( $types ) && in_array( $gallery_type, $types, true ) );
	}
}
