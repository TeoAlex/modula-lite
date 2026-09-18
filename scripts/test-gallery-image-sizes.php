<?php
/**
 * CLI seam tests: gallery image sizes estimate + resolve.
 *
 * php scripts/test-gallery-image-sizes.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_sizes_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		unset( $hook );
		$args = func_get_args();
		return $args[1];
	}
}

require_once dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';

/*
 * Masonry type=grid: desktop cols from numeric grid_type; responsive tablet/mobile.
 */
$masonry_sizes = modula_estimate_gallery_image_sizes(
	array(
		'type'              => 'grid',
		'grid_type'         => '3',
		'columns'           => 6,
		'enable_responsive' => true,
		'tablet_columns'    => 2,
		'mobile_columns'    => 1,
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33.33vw' === $masonry_sizes,
	'masonry 3/2/1 uses grid_type not columns'
);

/*
 * grid_type automatic → conservative fixed estimate.
 */
$automatic_sizes = modula_estimate_gallery_image_sizes(
	array(
		'type'      => 'grid',
		'grid_type' => 'automatic',
		'columns'   => 6,
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33vw' === $automatic_sizes,
	'grid_type automatic uses conservative estimate'
);

/*
 * Parallax: adapter may set grid_type=automatic while columns holds the count.
 */
$parallax_sizes = modula_estimate_gallery_image_sizes(
	array(
		'type'      => 'parallax-masonry',
		'grid_type' => 'automatic',
		'columns'   => 4,
	)
);
modula_sizes_assert(
	'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw' === $parallax_sizes,
	'parallax automatic falls back to columns'
);

/*
 * Creative-gallery keeps columns (+ responsive).
 */
$creative_sizes = modula_estimate_gallery_image_sizes(
	array(
		'type'              => 'creative-gallery',
		'columns'           => 4,
		'enable_responsive' => true,
		'tablet_columns'    => 2,
		'mobile_columns'    => 1,
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 25vw' === $creative_sizes,
	'creative-gallery uses columns with responsive'
);

/*
 * Custom-grid without span: packing columns must NOT drive sizes (would under-fetch).
 */
$custom_fallback = modula_estimate_gallery_image_sizes(
	array(
		'type'              => 'custom-grid',
		'columns'           => 12,
		'enable_responsive' => true,
		'tablet_columns'    => 2,
		'mobile_columns'    => 1,
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 50vw' === $custom_fallback,
	'custom-grid gallery-level fallback is conservative 50vw'
);

/*
 * Custom-grid with span 3 of 12 → 25vw desktop.
 */
$custom_span = modula_estimate_custom_grid_span_sizes(
	array(
		'type'              => 'custom-grid',
		'enable_responsive' => true,
		'mobile_columns'    => 1,
	),
	3
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 25vw, 25vw' === $custom_span,
	'custom-grid span 3 → 25vw'
);

$custom_full = modula_estimate_custom_grid_span_sizes(
	array(
		'type'              => 'custom-grid',
		'enable_responsive' => true,
		'mobile_columns'    => 1,
	),
	12
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 100vw' === $custom_full,
	'custom-grid span 12 → 100vw'
);

$resolved_span = modula_resolve_image_sizes_attr(
	array(
		'lazy'     => false,
		'settings' => array(
			'type'              => 'custom-grid',
			'columns'           => 12,
			'enable_responsive' => true,
			'mobile_columns'    => 1,
		),
		'data'     => array(
			'width' => 3,
		),
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 25vw, 25vw' === $resolved_span,
	'resolve uses custom-grid item span over packing columns'
);

/*
 * Empty settings must not claim a successful masonry layout estimate that
 * matches 3 columns — defaults remain estimable but not the client bug triad
 * once wiring passes real settings. With empty settings, type defaults to
 * creative-gallery and columns default 4 → all 25vw (document current empty
 * fallback for creative).
 */
$empty_sizes = modula_estimate_gallery_image_sizes( array() );
modula_sizes_assert(
	'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw' === $empty_sizes,
	'empty settings → creative default 4 cols (wiring must supply real settings)'
);

/*
 * Lazy resolve → auto.
 */
$lazy = modula_resolve_image_sizes_attr(
	array(
		'lazy'     => true,
		'settings' => array(
			'type'      => 'grid',
			'grid_type' => '3',
		),
	)
);
modula_sizes_assert( 'auto' === $lazy, 'lazy resolve returns auto' );

/*
 * Eager resolve uses estimate.
 */
$eager = modula_resolve_image_sizes_attr(
	array(
		'lazy'     => false,
		'settings' => array(
			'type'              => 'grid',
			'grid_type'         => '3',
			'enable_responsive' => true,
			'tablet_columns'    => 2,
			'mobile_columns'    => 1,
		),
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33.33vw' === $eager,
	'eager resolve uses masonry estimate'
);

/*
 * CamelCase keys (frontend config shape).
 */
$camel = modula_estimate_gallery_image_sizes(
	array(
		'type'             => 'grid',
		'gridType'         => '3',
		'enableResponsive' => true,
		'tabletColumns'    => 2,
		'mobileColumns'    => 1,
	)
);
modula_sizes_assert(
	'(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33.33vw' === $camel,
	'camelCase gridType / responsive keys work'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll gallery image sizes seam tests passed.\n";
exit( 0 );
