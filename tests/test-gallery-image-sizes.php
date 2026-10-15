<?php
/**
 * CLI tests: eager gallery image `sizes` estimate.
 *
 * Seam: modula_resolve_image_sizes_attr() (shared by the legacy item hook and
 * the modern shortcode).
 *
 * php tests/test-gallery-image-sizes.php
 *
 * @package Modula
 */

$modula_sizes_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_sizes_test_assert_same( $expected, $actual, $msg ) {
	global $modula_sizes_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_sizes_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

// Minimal WordPress stubs for the helper file.
$GLOBALS['modula_sizes_test_filters'] = array();

function absint( $value ) {
	return abs( (int) $value );
}

function add_filter( $hook, $callback ) {
	$GLOBALS['modula_sizes_test_filters'][ $hook ][] = $callback;
}

function apply_filters( $hook, $value, ...$args ) {
	if ( empty( $GLOBALS['modula_sizes_test_filters'][ $hook ] ) ) {
		return $value;
	}
	foreach ( $GLOBALS['modula_sizes_test_filters'][ $hook ] as $callback ) {
		$value = $callback( $value, ...$args );
	}
	return $value;
}

require dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';

/**
 * Resolve eager sizes for one gallery image.
 *
 * @param array $settings   Gallery settings.
 * @param int   $item_count Images in the gallery (0 = unknown).
 * @param bool  $lazy       Lazy load on.
 * @return string|false
 */
function modula_sizes_test_resolve( $settings, $item_count = 0, $lazy = false ) {
	return modula_resolve_image_sizes_attr(
		array(
			'settings'   => $settings,
			'item_count' => $item_count,
			'lazy'       => $lazy,
		)
	);
}

/**
 * Resolve eager sizes for one custom-grid tile.
 *
 * @param array    $settings   Gallery settings.
 * @param array    $data       Item data carrying the 12-unit spans.
 * @param int[]|null $size_array [width, height] of the displayed source.
 * @return string|false
 */
function modula_sizes_test_resolve_tile( $settings, $data, $size_array = null ) {
	return modula_resolve_image_sizes_attr(
		array(
			'settings'   => $settings,
			'size_array' => $size_array,
			'data'       => $data,
		)
	);
}

// Default randomFactor 50: a split tile can reach 62.5% of the gallery.
$modula_creative_multi = '(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 62.5vw';

// Creative Gallery: tiles split the gallery area, `columns` is not images per row.
modula_sizes_test_assert_same(
	'100vw',
	modula_sizes_test_resolve( array( 'type' => 'creative-gallery', 'columns' => 6 ), 1 ),
	'single-image Creative gallery is full width'
);
modula_sizes_test_assert_same(
	$modula_creative_multi,
	modula_sizes_test_resolve(
		array(
			'type'              => 'creative-gallery',
			'columns'           => 6,
			'enable_responsive' => '1',
			'tablet_columns'    => 2,
			'mobile_columns'    => 1,
		),
		53
	),
	'many-image Creative gallery, responsive on, is at least half width'
);
modula_sizes_test_assert_same(
	$modula_creative_multi,
	modula_sizes_test_resolve(
		array(
			'type'              => 'creative-gallery',
			'columns'           => 6,
			'enable_responsive' => '0',
		),
		6
	),
	'responsive off: mobile and tablet do not inherit 1/columns'
);
modula_sizes_test_assert_same(
	$modula_creative_multi,
	modula_sizes_test_resolve( array( 'type' => 'creative-gallery', 'columns' => 12 ) ),
	'unknown image count uses the multi-image estimate'
);
modula_sizes_test_assert_same(
	$modula_creative_multi,
	modula_sizes_test_resolve( array( 'columns' => 6 ), 4 ),
	'missing type defaults to Creative Gallery'
);
modula_sizes_test_assert_same(
	'(max-width: 480px) 100vw, (max-width: 900px) 100vw, 62.5vw',
	modula_sizes_test_resolve(
		array(
			'type'                  => 'creative-gallery',
			'treat_as_phone_under'  => 480,
			'treat_as_tablet_under' => 900,
		),
		3
	),
	'Creative Gallery honours custom breakpoints'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 50vw',
	modula_sizes_test_resolve( array( 'type' => 'creative-gallery', 'randomFactor' => 0 ), 6 ),
	'randomFactor 0 splits tiles exactly in half'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 75vw',
	modula_sizes_test_resolve( array( 'type' => 'creative-gallery', 'randomFactor' => '100' ), 6 ),
	'randomFactor 100 allows three-quarter tiles'
);
modula_sizes_test_assert_same(
	'auto',
	modula_sizes_test_resolve( array( 'type' => 'creative-gallery', 'columns' => 6 ), 1, true ),
	'lazy load keeps sizes="auto"'
);

// Other layouts keep their estimate.
modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 50vw',
	modula_sizes_test_resolve(
		array(
			'type'              => 'custom-grid',
			'columns'           => 12,
			'enable_responsive' => '1',
			'mobile_columns'    => 1,
		),
		1
	),
	'custom grid without span is unchanged'
);

// Custom grid: the image covers its tile, so a tile narrower than the photo crops
// the sides and the rendered image is wider than the tile.
$modula_custom_grid = array(
	'type'              => 'custom-grid',
	'columns'           => 12,
	'enable_responsive' => '0',
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 47.66vw, (max-width: 1024px) 47.66vw, 47.66vw',
	modula_sizes_test_resolve_tile(
		$modula_custom_grid,
		array(
			'width'  => 3,
			'height' => 5,
		),
		array( 2400, 2098 )
	),
	'tall tile with a landscape photo declares the rendered image width'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 47.66vw, (max-width: 1024px) 47.66vw, 47.66vw',
	modula_sizes_test_resolve_tile(
		$modula_custom_grid,
		(object) array(
			'item_attributes' => array(
				'data-width'  => '3',
				'data-height' => '5',
			),
		),
		array( 2400, 2098 )
	),
	'classic item object spans are read from item attributes'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 41.67vw, (max-width: 1024px) 41.67vw, 41.67vw',
	modula_sizes_test_resolve_tile(
		$modula_custom_grid,
		array(
			'width'  => 5,
			'height' => 3,
		),
		array( 1600, 2133 )
	),
	'wide tile with a portrait photo keeps the tile width'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw',
	modula_sizes_test_resolve_tile( $modula_custom_grid, array( 'width' => 3 ), array( 2400, 2098 ) ),
	'missing height span keeps span/12'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw',
	modula_sizes_test_resolve_tile(
		$modula_custom_grid,
		array(
			'width'  => 3,
			'height' => 5,
		)
	),
	'missing image dimensions keep span/12'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 100vw',
	modula_sizes_test_resolve_tile(
		$modula_custom_grid,
		array(
			'width'  => 8,
			'height' => 12,
		),
		array( 3000, 1000 )
	),
	'cover estimate never exceeds 100vw'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 47.66vw, 47.66vw',
	modula_sizes_test_resolve_tile(
		array(
			'type'              => 'custom-grid',
			'enable_responsive' => '1',
			'mobile_columns'    => 1,
		),
		array(
			'width'  => 3,
			'height' => 5,
		),
		array( 2400, 2098 )
	),
	'mobile full-bleed is unchanged by the cover estimate'
);

modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33.33vw',
	modula_sizes_test_resolve(
		array(
			'type'              => 'grid',
			'grid_type'         => '3',
			'columns'           => 6,
			'enable_responsive' => '1',
			'tablet_columns'    => 2,
			'mobile_columns'    => 1,
		),
		1
	),
	'masonry with numeric grid type is unchanged'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33vw',
	modula_sizes_test_resolve( array( 'type' => 'grid', 'grid_type' => 'automatic' ), 1 ),
	'automatic masonry is unchanged'
);
modula_sizes_test_assert_same(
	'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw',
	modula_sizes_test_resolve( array( 'type' => 'uniform-grid', 'columns' => 4 ), 1 ),
	'uniform grid is unchanged'
);
modula_sizes_test_assert_same(
	'100vw',
	modula_sizes_test_resolve( array( 'type' => 'slider' ), 5 ),
	'full-bleed types are unchanged'
);

// The filter still receives and can override the resolved value.
add_filter(
	'modula_template_image_sizes',
	function ( $sizes, $data, $args ) {
		$type = isset( $args['settings']['type'] ) ? $args['settings']['type'] : '';
		return 'creative-gallery' === $type ? 'filtered:' . $sizes : $sizes;
	}
);
modula_sizes_test_assert_same(
	'filtered:100vw',
	modula_sizes_test_resolve( array( 'type' => 'creative-gallery' ), 1 ),
	'modula_template_image_sizes filters the result'
);

exit( $modula_sizes_failures > 0 ? 1 : 0 );
