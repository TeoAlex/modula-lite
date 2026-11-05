<?php
/**
 * CLI tests: classic grid CSS survives missing, zero and non-numeric tablet and
 * mobile column counts (beta-caption-media-library ticket 05, support #51578).
 *
 * Seam: Modula_Grid::generate_grid_css(), fed the settings the classic
 * shortcode builds (stored `modula-settings` merged over
 * Modula_CPT_Fields_Helper::get_defaults()), with the real field registry.
 * A bad count falls back to the field default; without a default the
 * breakpoint's rule is skipped. Valid counts keep the CSS byte for byte.
 *
 * php tests/test-grid-css-columns.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions, Universal.Files.SeparateFunctionsFromOO, WordPress.Files.FileName -- CLI test: one self-contained file of WordPress stubs (functions and a Modula_Helper stub) and output.

$modula_grid_css_failures = 0;

/**
 * Field-registry override for the "no default" case; null keeps the stock fields.
 *
 * @var callable|null
 */
$modula_grid_css_fields_filter = null;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_grid_css_assert_same( $expected, $actual, $msg ) {
	global $modula_grid_css_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_grid_css_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

/**
 * Runs generate_grid_css() and reports PHP notices, warnings and errors as failures.
 *
 * @param array  $stored Stored `modula-settings` (before the defaults merge).
 * @param string $msg    Label.
 * @return string|null The CSS, or null when the call threw.
 */
function modula_grid_css_render( array $stored, $msg ) {
	global $modula_grid_css_failures;

	$messages = array();
	set_error_handler(
		function ( $errno, $errstr ) use ( &$messages ) {
			$messages[] = $errstr;
			return true;
		}
	);

	try {
		$settings = array_merge( Modula_CPT_Fields_Helper::get_defaults(), $stored );
		$css      = Modula_Grid::get_instance()->generate_grid_css( '', 'jtg-7', $settings );
	} catch ( Throwable $error ) {
		$messages[] = get_class( $error ) . ': ' . $error->getMessage();
		$css        = null;
	}
	restore_error_handler();

	modula_grid_css_assert_same( array(), $messages, "{$msg}: no PHP error or notice" );

	return $css;
}

/**
 * The tablet media rule for gallery jtg-7 with the given calc() body.
 *
 * @param string $width Width expression.
 * @return string
 */
function modula_grid_css_tablet_rule( $width ) {
	return '@media (min-width: 768px) and (max-width:992px) { html body #jtg-7.modula-gallery .modula-item, html body  #jtg-7.modula-gallery .modula-grid-sizer {width: calc(' . $width . ' ) ; } }';
}

/**
 * The mobile media rule for gallery jtg-7 with the given calc() body.
 *
 * @param string $width Width expression.
 * @return string
 */
function modula_grid_css_mobile_rule( $width ) {
	return '@media (max-width: 768px) { html body #jtg-7.modula-gallery .modula-item, html body  #jtg-7.modula-gallery .modula-grid-sizer {width: calc(' . $width . ' ) ; } }';
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

// Minimal WordPress stubs.
// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- WordPress core functions the plugin calls.
function apply_filters( $hook, $value ) {
	global $modula_grid_css_fields_filter;
	if ( 'modula_gallery_fields' === $hook && null !== $modula_grid_css_fields_filter ) {
		return call_user_func( $modula_grid_css_fields_filter, $value );
	}
	return $value;
}

function add_filter() {
	return true;
}

function add_action() {
	return true;
}

function absint( $value ) {
	return abs( (int) $value );
}

function esc_attr( $text ) {
	return (string) $text;
}

function esc_html__( $text ) {
	return $text;
}

function __( $text ) {
	return $text;
}

function wp_kses_post( $text ) {
	return $text;
}
// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound

/**
 * Stub for the image-size list the field registry reads.
 */
class Modula_Helper {
	/**
	 * @return array
	 */
	public static function get_image_sizes() {
		return array();
	}
}

require dirname( __DIR__ ) . '/includes/admin/cpt/class-modula-cpt-fields-helper.php';
require dirname( __DIR__ ) . '/includes/features/grid/class-modula-grid.php';

$modula_grid_css_default_tablet = modula_grid_css_tablet_rule( '50% - 5px' );
$modula_grid_css_default_mobile = modula_grid_css_mobile_rule( '100% - 0px' );

// A classic grid gallery without modula-settings: only the defaults exist.
$modula_grid_css = modula_grid_css_render( array(), 'no modula-settings' );
modula_grid_css_assert_same( true, is_string( $modula_grid_css ) && false !== strpos( $modula_grid_css, $modula_grid_css_default_tablet ), 'no modula-settings: tablet uses the field default (2 columns)' );
modula_grid_css_assert_same( true, is_string( $modula_grid_css ) && false !== strpos( $modula_grid_css, $modula_grid_css_default_mobile ), 'no modula-settings: mobile uses the field default (1 column)' );

foreach ( array(
	'zero'        => array( 0, '0' ),
	'empty'       => array( '', '' ),
	'non-numeric' => array( 'abc', 'two' ),
	'null'        => array( null, null ),
) as $modula_grid_css_label => $modula_grid_css_counts ) {
	$modula_grid_css = modula_grid_css_render(
		array(
			'tablet_columns' => $modula_grid_css_counts[0],
			'mobile_columns' => $modula_grid_css_counts[1],
		),
		"{$modula_grid_css_label} counts"
	);
	modula_grid_css_assert_same( true, is_string( $modula_grid_css ) && false !== strpos( $modula_grid_css, $modula_grid_css_default_tablet ), "{$modula_grid_css_label} counts: tablet falls back to the field default" );
	modula_grid_css_assert_same( true, is_string( $modula_grid_css ) && false !== strpos( $modula_grid_css, $modula_grid_css_default_mobile ), "{$modula_grid_css_label} counts: mobile falls back to the field default" );
}

// Valid counts: the CSS the code produced before the guard (captured on 3.0.18).
$modula_grid_css = modula_grid_css_render(
	array(
		'grid_type'      => '4',
		'gutter'         => 12,
		'tablet_columns' => '3',
		'mobile_columns' => 2,
		'tablet_gutter'  => 12,
		'mobile_gutter'  => 8,
	),
	'valid counts'
);
modula_grid_css_assert_same(
	'#jtg-7.modula-gallery .modula-item, #jtg-7.modula-gallery .modula-grid-sizer { width: calc(25% - 9px) ; } '
	. modula_grid_css_tablet_rule( '33.333333333333% - 8px' )
	. modula_grid_css_mobile_rule( '50% - 4px' )
	. '#jtg-7 .modula-items{position:relative;}',
	$modula_grid_css,
	'valid counts: CSS unchanged'
);

// Custom responsiveness off: every breakpoint uses the desktop count, as before.
$modula_grid_css = modula_grid_css_render(
	array(
		'grid_type'         => '4',
		'enable_responsive' => 0,
		'tablet_columns'    => 0,
		'tablet_gutter'     => 12,
		'mobile_gutter'     => 8,
	),
	'responsiveness off'
);
modula_grid_css_assert_same(
	'#jtg-7.modula-gallery .modula-item, #jtg-7.modula-gallery .modula-grid-sizer { width: calc(25% - 7.5px) ; } '
	. modula_grid_css_tablet_rule( '25% - 9px' )
	. modula_grid_css_mobile_rule( '25% - 6px' )
	. '#jtg-7 .modula-items{position:relative;}',
	$modula_grid_css,
	'responsiveness off: CSS unchanged'
);

// No field default: the breakpoint's rule is skipped, the other one stays.
$modula_grid_css_fields_filter = function ( $fields ) {
	unset( $fields['responsive']['mobile_columns']['default'] );
	return $fields;
};
$modula_grid_css               = modula_grid_css_render( array( 'tablet_columns' => 3 ), 'missing mobile count, no mobile default' );
$modula_grid_css_fields_filter = null;
modula_grid_css_assert_same( true, is_string( $modula_grid_css ) && false !== strpos( $modula_grid_css, modula_grid_css_tablet_rule( '33.333333333333% - 6.6666666666667px' ) ), 'no mobile default: tablet rule kept' );
modula_grid_css_assert_same( false, is_string( $modula_grid_css ) && false !== strpos( $modula_grid_css, '@media (max-width: 768px)' ), 'no mobile default: mobile rule skipped' );

if ( $modula_grid_css_failures > 0 ) {
	echo "\n{$modula_grid_css_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll grid CSS column tests passed.\n";
