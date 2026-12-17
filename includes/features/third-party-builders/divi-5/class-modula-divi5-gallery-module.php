<?php
/**
 * The Modula Gallery module in Divi 5's module library: `modula/divi-gallery`, converted by Divi from
 * the Divi 4 shortcode `modula_gallery` (module.json `d4Shortcode` and conversion-outline.json).
 *
 * The outline maps the CSS ID and classes to `module.advanced.htmlAttributes`, as Divi's own outlines do;
 * Divi's AttributeMigration then moves them into `module.decoration.attributes`, the group module.json offers.
 *
 * Loaded only by Modula_Divi5::add_module(), while Divi 5 builds its module library.
 *
 * @package Modula
 */

use ET\Builder\Framework\DependencyManagement\Interfaces\DependencyInterface;
use ET\Builder\FrontEnd\BlockParser\BlockParserStore;
use ET\Builder\FrontEnd\Module\Style;
use ET\Builder\Packages\Module\Layout\Components\ModuleElements\ModuleElements;
use ET\Builder\Packages\Module\Module;
use ET\Builder\Packages\Module\Options\Css\CssStyle;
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
				'orderIndex'      => $block->parsed_block['orderIndex'],
				'storeInstance'   => $block->parsed_block['storeInstance'],
				'attrs'           => $attrs,
				'elements'        => $elements,
				'id'              => $block->parsed_block['id'],
				'name'            => $block->block_type->name,
				'moduleCategory'  => $block->block_type->category,
				'stylesComponent' => array( self::class, 'module_styles' ),
				'parentAttrs'     => $parent->attrs ?? array(),
				'parentId'        => $parent->id ?? '',
				'parentName'      => $parent->blockName ?? '', // phpcs:ignore WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase -- Divi's parsed block property.
				'children'        => $elements->style_components( array( 'attrName' => 'module' ) )
					. Modula_Divi_Gallery::render( self::gallery_id( $attrs ) ),
			)
		);
	}

	/**
	 * The module's styles: its visibility and custom CSS. Divi applies the CSS ID and classes and the
	 * display conditions itself.
	 *
	 * @param array $args {
	 *     Divi's styles component arguments.
	 *
	 *     @type string         $id            Module ID.
	 *     @type string         $name          Module name.
	 *     @type array          $attrs         Module attributes.
	 *     @type ModuleElements $elements      Divi module elements.
	 *     @type array          $settings      Module settings, with `disabledModuleVisibility`.
	 *     @type string         $orderClass    The module's order class selector.
	 *     @type int            $orderIndex    Module order index.
	 *     @type int            $storeInstance Block parser store instance.
	 * }
	 * @return void
	 */
	public static function module_styles( array $args ): void {
		Style::add(
			array(
				'id'            => $args['id'],
				'name'          => $args['name'],
				'orderIndex'    => $args['orderIndex'],
				'storeInstance' => $args['storeInstance'],
				'styles'        => array(
					$args['elements']->style(
						array(
							'attrName'   => 'module',
							'styleProps' => array(
								'disabledOn' => array(
									'disabledModuleVisibility' => $args['settings']['disabledModuleVisibility'] ?? null,
								),
							),
						)
					),
					CssStyle::style(
						array(
							'selector' => $args['orderClass'],
							'attr'     => $args['attrs']['css'] ?? array(),
						)
					),
				),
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
