<?php
/**
 * The Modula Gallery module in Divi 5's module library: `modula/divi-gallery`, converted by Divi from
 * the Divi 4 shortcode `modula_gallery` (module.json `d4Shortcode` and conversion-outline.json).
 *
 * Loaded only by Modula_Divi5::add_module(), while Divi 5 builds its module library.
 *
 * @package Modula
 */

use ET\Builder\Framework\DependencyManagement\Interfaces\DependencyInterface;
use ET\Builder\FrontEnd\BlockParser\BlockParserStore;
use ET\Builder\Packages\Module\Layout\Components\ModuleElements\ModuleElements;
use ET\Builder\Packages\Module\Module;
use ET\Builder\Packages\ModuleLibrary\ModuleRegistration;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Modula_Divi5_Gallery_Module implements DependencyInterface {

	/**
	 * Folder holding module.json and conversion-outline.json.
	 *
	 * @var string
	 */
	private $metadata_folder;

	/**
	 * @param string $metadata_folder Folder holding module.json and conversion-outline.json.
	 */
	public function __construct( string $metadata_folder ) {
		$this->metadata_folder = $metadata_folder;
	}

	/**
	 * Register the module with Divi 5. Without a build (no module.json) Divi registers nothing.
	 *
	 * @return void
	 */
	public function load() {
		ModuleRegistration::register_module(
			$this->metadata_folder,
			array(
				'render_callback' => array( self::class, 'render_callback' ),
			)
		);
	}

	/**
	 * Front-end output: Divi's module wrapper around the same render as the Divi 4 module.
	 *
	 * @param array          $attrs    Module attributes.
	 * @param string         $content  Inner block content (none for this module).
	 * @param WP_Block       $block    Parsed block.
	 * @param ModuleElements $elements Divi module elements.
	 * @return string
	 */
	public static function render_callback( array $attrs, string $content, WP_Block $block, ModuleElements $elements ): string {
		$parent = BlockParserStore::get_parent( $block->parsed_block['id'], $block->parsed_block['storeInstance'] );

		return Module::render(
			array(
				'orderIndex'     => $block->parsed_block['orderIndex'],
				'storeInstance'  => $block->parsed_block['storeInstance'],
				'attrs'          => $attrs,
				'elements'       => $elements,
				'id'             => $block->parsed_block['id'],
				'name'           => $block->block_type->name,
				'moduleCategory' => $block->block_type->category,
				'parentAttrs'    => $parent->attrs ?? array(),
				'parentId'       => $parent->id ?? '',
				'parentName'     => $parent->blockName ?? '', // phpcs:ignore WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase -- Divi's parsed block property.
				'children'       => $elements->style_components( array( 'attrName' => 'module' ) )
					. Modula_Divi_Gallery::render( self::gallery_id( $attrs ) ),
			)
		);
	}

	/**
	 * The gallery choice stored in the `gallery` attribute; anything but a scalar counts as none.
	 *
	 * @param array $attrs Module attributes.
	 * @return string|int
	 */
	private static function gallery_id( array $attrs ) {
		$value = $attrs['gallery']['innerContent']['desktop']['value'] ?? '';

		return is_string( $value ) || is_int( $value ) ? $value : '';
	}
}
