<?php
/**
 * CLI tests: classic gallery output next to SiteGround Optimizer lazy loading.
 *
 * Since 2.4.2 Modula hands its images to a detected third-party lazy loader:
 * it keeps the `lazyload` class and the `src`, keeps the gallery script in
 * lazy mode and drops its own lazysizes script. The admin notice must say so.
 *
 * php tests/test-third-party-lazyload.php
 *
 * @package Modula
 */

/**
 * Stand-in for SiteGround Optimizer's options API.
 */
class Modula_Lazyload_Test_SG_Options {

	/**
	 * @param string $option Option name.
	 * @return bool
	 */
	public static function is_enabled( $option ) {
		return 'siteground_optimizer_lazyload_images' === $option && ! empty( $GLOBALS['modula_lazyload_test_sg_enabled'] );
	}
}

class_alias( 'Modula_Lazyload_Test_SG_Options', 'SiteGround_Optimizer\Options\Options' );

$modula_lazyload_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_lazyload_test_assert_same( $expected, $actual, $msg ) {
	global $modula_lazyload_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_lazyload_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

// Minimal WordPress stubs for the helper and compatibility files.
$GLOBALS['modula_lazyload_test_filters'] = array();

function absint( $value ) {
	return abs( (int) $value );
}

function add_filter( $hook, $callback ) {
	$GLOBALS['modula_lazyload_test_filters'][ $hook ][] = $callback;
}

function apply_filters( $hook, $value, ...$args ) {
	if ( empty( $GLOBALS['modula_lazyload_test_filters'][ $hook ] ) ) {
		return $value;
	}
	foreach ( $GLOBALS['modula_lazyload_test_filters'][ $hook ] as $callback ) {
		$value = $callback( $value, ...$args );
	}
	return $value;
}

function esc_html__( $text ) {
	return $text;
}

function esc_html( $text ) {
	return $text;
}

function is_admin() {
	return false;
}

function get_option() {
	return false;
}

require dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';
require dirname( __DIR__ ) . '/includes/core/compatibility/class-modula-compatibility.php';

/**
 * Run the classic item, script and config hooks for one gallery.
 *
 * @param bool $sg_enabled SiteGround Optimizer lazy loading on.
 * @param int  $lazy_load  Gallery lazy_load setting.
 * @return array{item: array, scripts: string[], config: array}
 */
function modula_lazyload_test_render( $sg_enabled, $lazy_load ) {
	$GLOBALS['modula_lazyload_test_sg_enabled'] = $sg_enabled;

	$settings = array(
		'type'      => 'creative-gallery',
		'grid_type' => '',
		'lightbox'  => 'no-link',
		'lazy_load' => $lazy_load,
	);
	$item     = array(
		'img_classes'    => array( 'pic' ),
		'img_attributes' => array( 'src' => 'https://example.test/a.jpg' ),
	);

	return array(
		'item'    => modula_enable_lazy_load( $item, array(), $settings ),
		'scripts' => modula_add_scripts( array(), $settings ),
		'config'  => apply_filters( 'modula_gallery_settings', array( 'lazyLoad' => modula_run_lazy_load( $settings ) ? 1 : 0 ), $settings ),
	);
}

/**
 * Speed-up tab notice for the current detection state.
 *
 * @param bool $sg_enabled SiteGround Optimizer lazy loading on.
 * @return string
 */
function modula_lazyload_test_notice( $sg_enabled ) {
	$GLOBALS['modula_lazyload_test_sg_enabled'] = $sg_enabled;

	return Modula_Compatibility::get_instance()->modula_lazyloading_compatibilty_admin( '' );
}

$modula_plain_item  = array(
	'img_classes'    => array( 'pic' ),
	'img_attributes' => array( 'src' => 'https://example.test/a.jpg' ),
);
$modula_handed_item = array(
	'img_classes'    => array( 'pic', 'lazyload' ),
	'img_attributes' => array(
		'src'         => 'https://example.test/a.jpg',
		'data-source' => 'modula',
	),
);

// No third-party lazy loader: Modula's own lazy loading follows the setting.
$modula_render = modula_lazyload_test_render( false, 1 );
modula_lazyload_test_assert_same(
	array(
		'img_classes'    => array( 'pic', 'lazyload' ),
		'img_attributes' => array( 'data-source' => 'modula' ),
	),
	$modula_render['item'],
	'without SiteGround, lazy load on: Modula removes src and marks the image'
);
modula_lazyload_test_assert_same( true, in_array( 'modula-lazysizes', $modula_render['scripts'], true ), 'without SiteGround, lazy load on: modula-lazysizes is enqueued' );
modula_lazyload_test_assert_same( 1, $modula_render['config']['lazyLoad'], 'without SiteGround, lazy load on: gallery script runs in lazy mode' );

$modula_render = modula_lazyload_test_render( false, 0 );
modula_lazyload_test_assert_same( $modula_plain_item, $modula_render['item'], 'without SiteGround, lazy load off: image is left as is' );
modula_lazyload_test_assert_same( false, in_array( 'modula-lazysizes', $modula_render['scripts'], true ), 'without SiteGround, lazy load off: modula-lazysizes is not enqueued' );
modula_lazyload_test_assert_same( 0, $modula_render['config']['lazyLoad'], 'without SiteGround, lazy load off: gallery script runs eagerly' );
modula_lazyload_test_assert_same( '', modula_lazyload_test_notice( false ), 'without SiteGround: no speed-up tab notice' );

// SiteGround lazy loading on: the image keeps its src and goes to SiteGround's loader.
foreach ( array( 1, 0 ) as $modula_lazy_load ) {
	$modula_render = modula_lazyload_test_render( true, $modula_lazy_load );
	modula_lazyload_test_assert_same( $modula_handed_item, $modula_render['item'], "with SiteGround, lazy_load {$modula_lazy_load}: src kept, image handed over through the lazyload class" );
	modula_lazyload_test_assert_same( false, in_array( 'modula-lazysizes', $modula_render['scripts'], true ), "with SiteGround, lazy_load {$modula_lazy_load}: modula-lazysizes is not enqueued" );
	modula_lazyload_test_assert_same( 1, $modula_render['config']['lazyLoad'], "with SiteGround, lazy_load {$modula_lazy_load}: gallery script waits for lazy-loaded images" );
}

modula_lazyload_test_assert_same(
	'<div class="modula-compatibility"><p class="modula-compatibility-description">We detected that SiteGround Optimizer lazy loading is enabled. Modula turns off its own lazy loading and lets SiteGround Optimizer lazy load your gallery images. To use Modula\'s lazy loading instead, disable lazy loading in SiteGround Optimizer.</p></div>',
	modula_lazyload_test_notice( true ),
	'with SiteGround: the notice describes the hand-over'
);

if ( $modula_lazyload_failures > 0 ) {
	echo "\n{$modula_lazyload_failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll third-party lazy load checks passed.\n";
