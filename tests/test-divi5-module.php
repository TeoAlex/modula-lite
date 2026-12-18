<?php
/**
 * CLI tests: the native Divi 5 registration of the Divi module (ADR 0060).
 *
 * Seams: the Divi 5 hooks Modula_Divi5 adds (`divi_module_library_modules_dependency_tree`,
 * `divi_visual_builder_assets_before_enqueue_scripts`,
 * `divi_visual_builder_assets_before_enqueue_app_window_scripts`), the module's front-end render callback,
 * and the module.json / conversion outline the build ships. Divi 5 and WordPress are stubbed.
 *
 * php tests/test-divi5-module.php
 *
 * @package Modula
 */

// Divi 5 stubs: prefixed global classes aliased to the Divi names the module code uses.

interface Modula_Divi5_Test_Dependency {
	/**
	 * @return void
	 */
	public function load();
}

class Modula_Divi5_Test_Dependency_Tree {
	/**
	 * @var Modula_Divi5_Test_Dependency[]
	 */
	public $dependencies = array();

	/**
	 * @param Modula_Divi5_Test_Dependency $dependency Dependency.
	 * @return void
	 */
	public function add_dependency( Modula_Divi5_Test_Dependency $dependency ) {
		$this->dependencies[] = $dependency;
	}
}

class Modula_Divi5_Test_Module_Registration {
	/**
	 * @var array[]
	 */
	public static $registered = array();

	/**
	 * @param string $metadata_folder Folder holding module.json.
	 * @param array  $args            Registration arguments.
	 * @return null
	 */
	public static function register_module( string $metadata_folder, array $args = array() ) {
		self::$registered[] = array(
			'folder' => $metadata_folder,
			'args'   => $args,
		);
		return null;
	}
}

class Modula_Divi5_Test_Module {
	/**
	 * Like Divi, hands the module's styles component its attributes, settings and order class.
	 *
	 * @param array $args Render arguments.
	 * @return string
	 */
	public static function render( array $args ): string {
		$class = str_replace( array( '/', '-' ), '_', $args['name'] );
		if ( isset( $args['stylesComponent'] ) ) {
			call_user_func(
				$args['stylesComponent'],
				array(
					'id'            => $args['id'],
					'name'          => $args['name'],
					'attrs'         => $args['attrs'],
					'elements'      => $args['elements'],
					'settings'      => array( 'disabledModuleVisibility' => 'hidden' ),
					'orderClass'    => ".{$class}_0",
					'orderIndex'    => $args['orderIndex'],
					'storeInstance' => $args['storeInstance'],
				)
			);
		}
		return '<div class="et_pb_module ' . $class . '">' . $args['children'] . '</div>';
	}
}

class Modula_Divi5_Test_Style {
	/**
	 * @var array[] Style::add() calls.
	 */
	public static $added = array();

	/**
	 * @param array $args Module styles.
	 * @return void
	 */
	public static function add( array $args ): void {
		self::$added[] = $args;
	}
}

class Modula_Divi5_Test_Css_Style {
	/**
	 * @param array $args Custom CSS selector and attribute.
	 * @return array What Divi would print the custom CSS from.
	 */
	public static function style( array $args ): array {
		return array( 'customCss' => $args );
	}
}

class Modula_Divi5_Test_Module_Elements {
	/**
	 * @return string No module styles in these tests.
	 */
	public function style_components(): string {
		return '';
	}

	/**
	 * @param array $args Element style arguments.
	 * @return array What Divi would print the element's styles from.
	 */
	public function style( array $args ): array {
		return array( 'elementStyle' => $args );
	}
}

class Modula_Divi5_Test_Block_Parser_Store {
	/**
	 * @return null The module is rendered without a parent.
	 */
	public static function get_parent() {
		return null;
	}
}

class Modula_Divi5_Test_Package_Build_Manager {
	/**
	 * @var array[]
	 */
	public static $builds = array();

	/**
	 * @param array $params Package build parameters.
	 * @return void
	 */
	public static function register_package_build( $params ) {
		self::$builds[] = $params;
	}
}

class_alias( 'Modula_Divi5_Test_Dependency', 'ET\Builder\Framework\DependencyManagement\Interfaces\DependencyInterface' );
class_alias( 'Modula_Divi5_Test_Dependency_Tree', 'ET\Builder\Framework\DependencyManagement\DependencyTree' );
class_alias( 'Modula_Divi5_Test_Module_Registration', 'ET\Builder\Packages\ModuleLibrary\ModuleRegistration' );
class_alias( 'Modula_Divi5_Test_Module', 'ET\Builder\Packages\Module\Module' );
class_alias( 'Modula_Divi5_Test_Module_Elements', 'ET\Builder\Packages\Module\Layout\Components\ModuleElements\ModuleElements' );
class_alias( 'Modula_Divi5_Test_Block_Parser_Store', 'ET\Builder\FrontEnd\BlockParser\BlockParserStore' );
class_alias( 'Modula_Divi5_Test_Package_Build_Manager', 'ET\Builder\VisualBuilder\Assets\PackageBuildManager' );
class_alias( 'Modula_Divi5_Test_Style', 'ET\Builder\FrontEnd\Module\Style' );
class_alias( 'Modula_Divi5_Test_Css_Style', 'ET\Builder\Packages\Module\Options\Css\CssStyle' );

// Modula stubs for the Builder preview assets: the Beta renderer and the lightbox share buttons.

class Modula_Divi5_Test_Modern_Gallery {
	/**
	 * @return void
	 */
	public static function enqueue_visitor_renderer_assets() {
		wp_enqueue_style( 'modula-gallery' );
		wp_enqueue_style( 'modula-gallery-bootstrap' );
		wp_enqueue_script( 'modula-gallery-renderer' );
	}

	/**
	 * @return bool
	 */
	public static function visitor_renderer_assets_available() {
		return true;
	}

	/**
	 * @return string
	 */
	public static function visitor_renderer_asset_version() {
		return '3.0.0.42';
	}

	/**
	 * @return string
	 */
	public static function gallery_chrome_inline_css() {
		return '.modula .filters{margin-bottom:1rem}';
	}
}

class Modula_Helper {
	/**
	 * @return void
	 */
	public static function add_lightbox_share_buttons_inline_script() {
	}
}

class_alias( 'Modula_Divi5_Test_Modern_Gallery', 'Modula\V2\Modern_Gallery' );


$modula_divi5_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_divi5_test_assert( $ok, $msg ) {
	global $modula_divi5_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_divi5_failures;
	echo "FAIL - {$msg}\n";
}

define( 'ABSPATH', true );
$modula_divi5_root = sys_get_temp_dir() . '/modula-divi5-test-' . getmypid() . '/';
define( 'MODULA_PATH', $modula_divi5_root );
define( 'MODULA_URL', 'https://example.test/wp-content/plugins/modula-best-grid-gallery/' );
define( 'MODULA_LITE_VERSION', '0.0.0' );

$GLOBALS['modula_divi5_test_actions']          = array();
$GLOBALS['modula_divi5_test_enqueued_scripts'] = array();
$GLOBALS['modula_divi5_test_enqueued_styles']  = array();
$GLOBALS['modula_divi5_test_inline_scripts']  = array();
$GLOBALS['modula_divi5_test_posts']            = array(
	12 => (object) array(
		'ID'        => 12,
		'post_type' => 'modula-gallery',
	),
	30 => (object) array(
		'ID'        => 30,
		'post_type' => 'page',
	),
);

/**
 * @param string   $hook     Hook name.
 * @param callable $callback Callback.
 * @return true
 */
function add_action( $hook, $callback ) {
	$GLOBALS['modula_divi5_test_actions'][ $hook ][] = $callback;
	return true;
}

/**
 * @param string $hook Hook name.
 * @param mixed  ...$args Arguments.
 * @return void
 */
function do_action( $hook, ...$args ) {
	foreach ( $GLOBALS['modula_divi5_test_actions'][ $hook ] ?? array() as $callback ) {
		$callback( ...$args );
	}
}

/**
 * @return void
 */
function wp_register_style() {
}

/**
 * @return void
 */
function wp_register_script() {
}

/**
 * @param string $handle Style handle.
 * @return void
 */
function wp_enqueue_style( $handle ) {
	$GLOBALS['modula_divi5_test_enqueued_styles'][ $handle ] = true;
}

/**
 * @param string $handle Style handle.
 * @return void
 */
function wp_dequeue_style( $handle ) {
	unset( $GLOBALS['modula_divi5_test_enqueued_styles'][ $handle ] );
}

/**
 * @param string $handle   Script handle.
 * @param string $data     Inline script.
 * @param string $position 'before' or 'after'.
 * @return bool
 */
function wp_add_inline_script( $handle, $data, $position = 'after' ) {
	$GLOBALS['modula_divi5_test_inline_scripts'][ $handle ][ $position ][] = $data;
	return true;
}

/**
 * @param mixed $value Value.
 * @return string|false
 */
function wp_json_encode( $value ) {
	return json_encode( $value );
}

/**
 * @param string $key   Query key.
 * @param string $value Query value.
 * @param string $url   URL.
 * @return string
 */
function add_query_arg( $key, $value, $url ) {
	return $url . '?' . $key . '=' . $value;
}

/**
 * @param string $handle Script handle.
 * @return void
 */
function wp_enqueue_script( $handle ) {
	$GLOBALS['modula_divi5_test_enqueued_scripts'][] = $handle;
}

/**
 * @param mixed $post_id Post ID.
 * @return object|null
 */
function get_post( $post_id ) {
	return $GLOBALS['modula_divi5_test_posts'][ (int) $post_id ] ?? null;
}

/**
 * @param string $content Content.
 * @return string
 */
function do_shortcode( $content ) {
	return 1 === preg_match( '/^\[modula id="(\d+)"\]$/', $content, $match )
		? '<div id="jtg-' . $match[1] . '" class="modula">gallery</div>'
		: $content;
}

/**
 * @param mixed $value Value.
 * @return int
 */
function absint( $value ) {
	return abs( (int) $value );
}

/**
 * @param string $text Text.
 * @return string
 */
function esc_html__( $text ) {
	return $text;
}

/**
 * Minimal WP_Block: the render callback reads the parsed block and the block type.
 */
class WP_Block {
	/**
	 * @var array
	 */
	public $parsed_block = array(
		'id'            => 'divi/placeholder-0-modula/divi-gallery-0',
		'storeInstance' => 1,
		'orderIndex'    => 0,
	);

	/**
	 * @var object
	 */
	public $block_type;

	public function __construct() {
		$this->block_type = (object) array(
			'name'     => 'modula/divi-gallery',
			'category' => 'module',
		);
	}
}

require dirname( __DIR__ ) . '/includes/features/third-party-builders/class-modula-divi-gallery.php';
require dirname( __DIR__ ) . '/includes/features/third-party-builders/divi-5/class-modula-divi5.php';

// Without Divi 5 none of its hooks fire, so the module class is never loaded.
modula_divi5_test_assert( ! class_exists( 'Modula_Divi5_Gallery_Module', false ), 'no Divi 5 module class before Divi 5 asks for modules' );

$modula_divi5_tree = new Modula_Divi5_Test_Dependency_Tree();
do_action( 'divi_module_library_modules_dependency_tree', $modula_divi5_tree );
modula_divi5_test_assert( 1 === count( $modula_divi5_tree->dependencies ), 'Divi 5 module library receives one Modula module' );

$modula_divi5_tree->dependencies[0]->load();
$modula_divi5_registration = Modula_Divi5_Test_Module_Registration::$registered[0] ?? array();
modula_divi5_test_assert(
	rtrim( str_replace( '\\', '/', $modula_divi5_registration['folder'] ?? '' ), '/' ) === rtrim( str_replace( '\\', '/', MODULA_PATH ), '/' ) . '/assets/js/divi-module',
	'the module registers from the built divi-module folder'
);

$modula_divi5_render = $modula_divi5_registration['args']['render_callback'] ?? null;
modula_divi5_test_assert( is_callable( $modula_divi5_render ), 'the registration has a front-end render callback' );

/**
 * Front-end output for the given module attributes.
 *
 * @param array $attrs Module attributes.
 * @return string
 */
function modula_divi5_test_render( array $attrs ) {
	global $modula_divi5_render;
	return call_user_func( $modula_divi5_render, $attrs, '', new WP_Block(), new Modula_Divi5_Test_Module_Elements() );
}

/**
 * Attributes as Divi conversion stores `gallery_select`.
 *
 * @param mixed $value Gallery value.
 * @return array
 */
function modula_divi5_test_gallery_attrs( $value ) {
	return array( 'gallery' => array( 'innerContent' => array( 'desktop' => array( 'value' => $value ) ) ) );
}

modula_divi5_test_assert(
	'<div class="et_pb_module modula_divi_gallery"><div id="jtg-12" class="modula">gallery</div></div>' === modula_divi5_test_render( modula_divi5_test_gallery_attrs( '12' ) ),
	'a chosen gallery renders through the [modula] shortcode inside the Divi module'
);
modula_divi5_test_assert(
	false !== strpos( modula_divi5_test_render( modula_divi5_test_gallery_attrs( 12 ) ), 'id="jtg-12"' ),
	'a numeric gallery value renders the same gallery'
);
modula_divi5_test_assert(
	false !== strpos( modula_divi5_test_render( array() ), 'Please select a Modula gallery.' ),
	'no gallery attribute asks the author to select a gallery'
);
modula_divi5_test_assert(
	false !== strpos( modula_divi5_test_render( modula_divi5_test_gallery_attrs( 'none' ) ), 'Please select a Modula gallery.' ),
	"the Divi 4 default 'none' asks the author to select a gallery"
);
modula_divi5_test_assert(
	false !== strpos( modula_divi5_test_render( modula_divi5_test_gallery_attrs( '999' ) ), 'Please select a Modula gallery.' ),
	'a deleted gallery asks the author to select a gallery'
);
modula_divi5_test_assert(
	false !== strpos( modula_divi5_test_render( modula_divi5_test_gallery_attrs( '30' ) ), 'Selected ID is not a Modula gallery' ),
	'a non-gallery post is reported as not a Modula gallery'
);
modula_divi5_test_assert(
	false !== strpos( modula_divi5_test_render( modula_divi5_test_gallery_attrs( array( '12' ) ) ), 'Please select a Modula gallery.' ),
	'a malformed gallery value never reaches the shortcode'
);

// Advanced fields on the front end: Divi prints the visibility and custom CSS the module's styles give it.
$modula_divi5_css = array( 'desktop' => array( 'value' => array( 'mainElement' => 'outline: 3px solid red;' ) ) );
modula_divi5_test_render( array_merge( modula_divi5_test_gallery_attrs( '12' ), array( 'css' => $modula_divi5_css ) ) );
// The styles of this render, the last one.
$modula_divi5_styles = array_pop( Modula_Divi5_Test_Style::$added )['styles'] ?? array();
modula_divi5_test_assert(
	in_array(
		array(
			'elementStyle' => array(
				'attrName'   => 'module',
				'styleProps' => array( 'disabledOn' => array( 'disabledModuleVisibility' => 'hidden' ) ),
			),
		),
		$modula_divi5_styles,
		true
	),
	"the module's styles apply its visibility"
);
modula_divi5_test_assert(
	in_array(
		array(
			'customCss' => array(
				'selector' => '.modula_divi_gallery_0',
				'attr'     => $modula_divi5_css,
			),
		),
		$modula_divi5_styles,
		true
	),
	"the module's styles apply its custom CSS to the module"
);

// Builder script: only for the Visual Builder app window, from the built asset file.
do_action( 'divi_visual_builder_assets_before_enqueue_scripts' );
modula_divi5_test_assert( array() === Modula_Divi5_Test_Package_Build_Manager::$builds, 'no builder script is registered while the module is not built' );

mkdir( MODULA_PATH . 'assets/js/divi-module', 0777, true );
// Removed on shutdown, so a failing or fatal run leaves no temporary files behind.
register_shutdown_function(
	static function () {
		$asset_file = MODULA_PATH . 'assets/js/divi-module/index.asset.php';
		if ( file_exists( $asset_file ) ) {
			unlink( $asset_file );
		}
		foreach ( array( 'assets/js/divi-module', 'assets/js', 'assets', '' ) as $dir ) {
			if ( is_dir( MODULA_PATH . $dir ) ) {
				rmdir( MODULA_PATH . $dir );
			}
		}
	}
);
file_put_contents(
	MODULA_PATH . 'assets/js/divi-module/index.asset.php',
	"<?php return array( 'dependencies' => array( 'divi-module-library', 'divi-vendor-react' ), 'version' => 'abc123' );"
);
do_action( 'divi_visual_builder_assets_before_enqueue_scripts' );
$modula_divi5_build = Modula_Divi5_Test_Package_Build_Manager::$builds[0] ?? array();
modula_divi5_test_assert( MODULA_URL . 'assets/js/divi-module/index.js' === ( $modula_divi5_build['script']['src'] ?? '' ), 'the builder script is the built divi-module bundle' );
modula_divi5_test_assert( 'abc123' === ( $modula_divi5_build['version'] ?? '' ), 'the builder script is versioned by its build' );
modula_divi5_test_assert( array( 'divi-module-library', 'divi-vendor-react', 'modula-builder-preview' ) === ( $modula_divi5_build['script']['deps'] ?? array() ), 'the builder script depends on the Divi handles its build names and the shared Builder preview script' );
modula_divi5_test_assert(
	true === ( $modula_divi5_build['script']['enqueue_app_window'] ?? null ) && false === ( $modula_divi5_build['script']['enqueue_top_window'] ?? null ),
	'the builder script loads in the app window only'
);

// Compatible Pro loads its slider in the Divi builder on this action, already fired by Divi 4.
$modula_divi5_pro_action_scripts = array();
add_action(
	'modula_divi_builder_sripts_after_modula',
	static function () use ( &$modula_divi5_pro_action_scripts ) {
		$modula_divi5_pro_action_scripts[] = $GLOBALS['modula_divi5_test_enqueued_scripts'];
	}
);
do_action( 'divi_visual_builder_assets_before_enqueue_app_window_scripts' );
modula_divi5_test_assert( 1 === count( $modula_divi5_pro_action_scripts ), "Pro's Divi builder action fires once in the app-window enqueue" );
modula_divi5_test_assert(
	in_array( 'modula', $modula_divi5_pro_action_scripts[0] ?? array(), true ),
	"Pro's Divi builder action fires after the classic gallery script is enqueued, as on Divi 4"
);

// The Beta styles also style a classic gallery's filter bar: the Builder preview adds them for a Beta gallery only.
modula_divi5_test_assert(
	! isset( $GLOBALS['modula_divi5_test_enqueued_styles']['modula-gallery'] ) && ! isset( $GLOBALS['modula_divi5_test_enqueued_styles']['modula-gallery-bootstrap'] ),
	'the builder window does not load the Beta stylesheets with the page'
);
$modula_divi5_beta_styles = null;
foreach ( $GLOBALS['modula_divi5_test_inline_scripts']['modula-builder-preview']['before'] ?? array() as $modula_divi5_inline ) {
	if ( 1 === preg_match( '/^window\.modulaBuilderPreviewBetaStyles = (.+);$/', $modula_divi5_inline, $modula_divi5_match ) ) {
		$modula_divi5_beta_styles = json_decode( $modula_divi5_match[1], true );
	}
}
modula_divi5_test_assert(
	array(
		'href'      => MODULA_URL . 'assets/css/front/modula-gallery.css?ver=3.0.0.42',
		'inlineCss' => '.modula .filters{margin-bottom:1rem}',
	) === $modula_divi5_beta_styles,
	'the Builder preview script gets the Beta stylesheet, versioned as on the visitor page, and its inline styles'
);

// What the build ships next to the bundle: Divi converts modula_gallery into modula/divi-gallery.
$modula_divi5_app      = dirname( __DIR__ ) . '/apps/divi-module/';
$modula_divi5_metadata = json_decode( (string) file_get_contents( $modula_divi5_app . 'module.json' ), true );
$modula_divi5_outline  = json_decode( (string) file_get_contents( $modula_divi5_app . 'conversion-outline.json' ), true );
modula_divi5_test_assert( 'modula/divi-gallery' === ( $modula_divi5_metadata['name'] ?? '' ), 'module.json names the module modula/divi-gallery' );
// Divi 5 modules are block types: the Gutenberg block already owns modula/gallery.
modula_divi5_test_assert( 'modula/gallery' !== ( $modula_divi5_metadata['name'] ?? '' ), "the module does not take the Gutenberg block's name" );
modula_divi5_test_assert( 'modula_gallery' === ( $modula_divi5_metadata['d4Shortcode'] ?? '' ), 'module.json declares the Divi 4 shortcode it replaces' );
modula_divi5_test_assert( isset( $modula_divi5_metadata['attributes']['gallery'] ), 'module.json declares the gallery attribute' );
modula_divi5_test_assert( 'gallery.innerContent.*' === ( $modula_divi5_outline['module']['gallery_select'] ?? '' ), 'the conversion outline maps gallery_select to gallery' );
// Divi's own modules keep the admin label here; without the mapping Divi stores it in a top-level attribute.
modula_divi5_test_assert( 'module.meta.adminLabel' === ( $modula_divi5_outline['advanced']['admin_label'] ?? '' ), "the conversion outline maps the admin label to the module's admin label" );
// The Divi 4 module turned spacing off, so real pages carry none.
modula_divi5_test_assert( ! isset( $modula_divi5_outline['advanced']['margin_padding'] ), 'the conversion outline maps no spacing' );
// Advanced fields the Divi 4 module offers and the Divi 5 module keeps (ticket 13), at the paths Divi's own outlines use.
modula_divi5_test_assert( 'module.advanced.htmlAttributes' === ( $modula_divi5_outline['advanced']['module'] ?? '' ), 'the conversion outline maps the CSS ID and classes' );
modula_divi5_test_assert( 'module.decoration.disabledOn' === ( $modula_divi5_outline['advanced']['disabled_on'] ?? '' ), 'the conversion outline maps the visibility' );
modula_divi5_test_assert( 'module.decoration.conditions' === ( $modula_divi5_outline['advanced']['display_conditions'] ?? '' ), 'the conversion outline maps the display conditions' );
modula_divi5_test_assert(
	array(
		'before'       => 'css.*.before',
		'main_element' => 'css.*.mainElement',
		'after'        => 'css.*.after',
		'free_form'    => 'css.*.freeForm',
	) === ( $modula_divi5_outline['css'] ?? array() ),
	'the conversion outline maps the custom CSS'
);
// Divi drops a mapped value whose field the module does not offer; its builder adds each Advanced group
// from these settings. Divi 5's AttributeMigration moves the converted CSS ID and classes from
// `module.advanced.htmlAttributes` into the Attributes group, `module.decoration.attributes`.
$modula_divi5_module_settings = $modula_divi5_metadata['attributes']['module']['settings'] ?? array();
modula_divi5_test_assert( isset( $modula_divi5_module_settings['decoration']['attributes'] ), 'the module offers the CSS ID and classes, as attributes' );
// The builder adds the Custom CSS group to a module that declares customCssFields, even none.
modula_divi5_test_assert( array() === ( $modula_divi5_metadata['customCssFields'] ?? null ), 'the module offers custom CSS' );
modula_divi5_test_assert( isset( $modula_divi5_module_settings['decoration']['disabledOn'] ), 'the module offers the visibility' );
modula_divi5_test_assert( isset( $modula_divi5_module_settings['decoration']['conditions'] ), 'the module offers the display conditions' );
// Gallery appearance belongs to Modula (spec: Divi design groups that would style the gallery are not offered).
modula_divi5_test_assert(
	array() === array_intersect( array( 'background', 'border', 'boxShadow', 'filters', 'transform', 'animation' ), array_keys( $modula_divi5_module_settings['decoration'] ?? array() ) )
		&& ! isset( $modula_divi5_module_settings['advanced']['text'] ),
	'the module offers no Divi design group that styles the gallery'
);
// Spacing is the one Design group: authors place the module like other Divi modules.
modula_divi5_test_assert( isset( $modula_divi5_module_settings['decoration']['spacing'] ), 'the module offers spacing' );
// The gallery is picked from the searchable gallery list, not typed in as an ID.
modula_divi5_test_assert(
	'modula/select-gallery' === ( $modula_divi5_metadata['attributes']['gallery']['settings']['innerContent']['item']['component']['name'] ?? '' ),
	'the gallery is chosen with the gallery picker'
);
// Not offered, so conversion drops them (ticket 13): position, sticky, scroll effects, overflow, transitions.
modula_divi5_test_assert(
	array() === array_intersect( array( 'position', 'zIndex', 'sticky', 'scroll', 'overflow', 'transition' ), array_keys( $modula_divi5_module_settings['decoration'] ?? array() ) ),
	'the module offers no position, sticky, scroll, overflow or transition group'
);

echo 0 === $modula_divi5_failures ? "\nAll Divi 5 module tests passed.\n" : "\n{$modula_divi5_failures} Divi 5 module test(s) failed.\n";
exit( 0 === $modula_divi5_failures ? 0 : 1 );
