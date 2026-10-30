<?php
/**
 * CLI tests: the listing's item counts by kind and the cover miniature of a
 * gallery made of content blocks (content-page ticket 12).
 *
 * Seams: Listing_Gallery_Item_Counts::count_rows(),
 * Listing_Gallery_Miniature::build().
 *
 * php tests/test-listing-gallery-miniature.php
 *
 * @package Modula
 */

namespace {
	use Modula\V2\Rest\Listing_Gallery_Item_Counts;
	use Modula\V2\Rest\Listing_Gallery_Miniature;

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	$failures = 0;

	/**
	 * @param bool   $ok  Assertion.
	 * @param string $msg Label.
	 * @return void
	 */
	function modula_miniature_test_assert( $ok, $msg ) {
		global $failures;
		if ( $ok ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$failures;
		echo "not ok - {$msg}\n";
	}

	function sanitize_hex_color( $color ) {
		return preg_match( '/^#([A-Fa-f0-9]{3}){1,2}$/', (string) $color ) ? $color : null;
	}

	function absint( $value ) {
		return abs( (int) $value );
	}

	function wp_get_attachment_image_src( $id ) {
		return array( "img-{$id}.jpg" );
	}

	function esc_url_raw( $url ) {
		return 0 === strpos( $url, 'https://' ) ? $url : '';
	}

	require dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';
	require dirname( __DIR__ ) . '/includes/public/helpers/class-modula-frontend-adapter.php';
	require dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';
	require dirname( __DIR__ ) . '/includes/v2/class-freeform-catalog.php';
	require dirname( __DIR__ ) . '/includes/v2/rest/class-listing-gallery-item-counts.php';
	require dirname( __DIR__ ) . '/includes/v2/rest/class-listing-gallery-miniature.php';

	/**
	 * A content block row as the v2 catalog stores it.
	 *
	 * @param string               $id    Embedded id.
	 * @param string               $color Background colour.
	 * @param array<string, mixed> $extra Other fields.
	 * @return array<string, mixed>
	 */
	function modula_miniature_test_block( $id, $color, $extra = array() ) {
		return array_merge(
			array(
				'itemKind'             => 'content_block',
				'embeddedId'           => $id,
				'id'                   => $id,
				'blockBackgroundColor' => $color,
				'width'                => 4,
				'height'               => 2,
			),
			$extra
		);
	}

	// Item counts by kind.
	modula_miniature_test_assert(
		array(
			'images'     => 1,
			'videos'     => 1,
			'blocks'     => 2,
			'shortcodes' => 1,
			'galleries'  => 0,
			'total'      => 5,
		) === Listing_Gallery_Item_Counts::count_rows(
			array(
				array( 'id' => 11 ),
				array( 'id' => 'video_1' ),
				modula_miniature_test_block( 'd00', '#1A1A1A' ),
				array(
					'itemKind'   => 'content-block',
					'embeddedId' => 'd01',
					'id'         => 'd01',
				),
				array(
					'id'           => 'sc1',
					'shortcodeRaw' => '[contact-form-7 id="1"]',
				),
				array( 'title' => 'no id' ),
			)
		),
		'content blocks and shortcodes count as their own kinds, never as images'
	);

	// No content block, no miniature.
	modula_miniature_test_assert( null === Listing_Gallery_Miniature::build( array( array( 'id' => 11 ) ), 'grid', array(), '3' ), 'a gallery without content blocks has no miniature' );
	modula_miniature_test_assert( null === Listing_Gallery_Miniature::build( array(), 'freeform', array(), '' ), 'an empty gallery has no miniature' );

	// Freeform: saved placements, painted in stacking order.
	$charmander = Listing_Gallery_Miniature::build(
		array(
			modula_miniature_test_block( 'd00', '#1A1A1A', array( 'freeformId' => 'd00:0' ) ),
			modula_miniature_test_block( 'd01', '#F15A24', array( 'freeformId' => 'd01:0' ) ),
			modula_miniature_test_block( 'd02', '#1A1A1A', array( 'freeformId' => 'd02:0' ) ),
		),
		'freeform',
		array(
			array(
				'id' => 'd01:0',
				'x'  => 5,
				'y'  => 1,
				'w'  => 4,
				'h'  => 1,
				'z'  => 3,
			),
			array(
				'id' => 'd00:0',
				'x'  => 5,
				'y'  => 0,
				'w'  => 4,
				'h'  => 1,
				'z'  => 1,
			),
			array(
				'id' => 'd02:0',
				'x'  => 30,
				'y'  => 17,
				'w'  => 1,
				'h'  => 1,
				'z'  => 2,
			),
		),
		''
	);
	modula_miniature_test_assert(
		array(
			'columns' => 24,
			'rows'    => 18,
			'fills'   => array( '#1A1A1A', '#F15A24' ),
			'images'  => array(),
			'tiles'   => array(
				array( 5, 0, 4, 1, 0, -1 ),
				array( 23, 17, 1, 1, 0, -1 ),
				array( 5, 1, 4, 1, 1, -1 ),
			),
		) === $charmander,
		'Freeform draws each block at its placement, in stacking order, clamped to the 24 columns, colours listed once'
	);

	$identified = Listing_Gallery_Miniature::build(
		array( modula_miniature_test_block( 'd00', '#1A1A1A' ) ),
		'freeform',
		array(
			array(
				'id' => 'd00:0',
				'x'  => 2,
				'y'  => 3,
				'w'  => 1,
				'h'  => 1,
				'z'  => 0,
			),
		),
		''
	);
	modula_miniature_test_assert( array( array( 2, 3, 1, 1, 0, -1 ) ) === $identified['tiles'], 'Freeform matches rows stored without an occurrence id to their placement' );

	$initial = Listing_Gallery_Miniature::build(
		array(
			modula_miniature_test_block( 'a', '#111111' ),
			modula_miniature_test_block( 'b', '#111111' ),
			modula_miniature_test_block( 'c', '#111111' ),
			modula_miniature_test_block( 'd', '#111111' ),
		),
		'freeform',
		array(),
		''
	);
	modula_miniature_test_assert(
		array(
			array( 0, 0, 8, 4, 0, -1 ),
			array( 8, 0, 8, 4, 0, -1 ),
			array( 16, 0, 8, 4, 0, -1 ),
			array( 0, 4, 8, 4, 0, -1 ),
		) === $initial['tiles'] && 8 === $initial['rows'],
		'Freeform without placements uses the initial layout: three 8-column tiles a row, height from the block span'
	);

	// Custom grid: spans packed first-fit.
	$custom = Listing_Gallery_Miniature::build(
		array(
			modula_miniature_test_block( 'a', '#111111' ),
			modula_miniature_test_block( 'b', '#111111', array( 'width' => 8 ) ),
			modula_miniature_test_block( 'c', '#111111' ),
			modula_miniature_test_block( 'd', '#111111' ),
		),
		'custom-grid',
		array(),
		''
	);
	modula_miniature_test_assert(
		12 === $custom['columns'] && array(
			array( 0, 0, 4, 2, 0, -1 ),
			array( 4, 0, 8, 2, 0, -1 ),
			array( 0, 2, 4, 2, 0, -1 ),
			array( 4, 2, 4, 2, 0, -1 ),
		) === $custom['tiles'],
		'Custom grid packs each width × height span first-fit on 12 columns'
	);

	// Column layouts: one cell each, in catalog order.
	$grid = Listing_Gallery_Miniature::build(
		array(
			modula_miniature_test_block( 'a', '#111111' ),
			array( 'id' => 11 ),
			modula_miniature_test_block( 'b', '#222222' ),
		),
		'grid',
		array(),
		'2'
	);
	modula_miniature_test_assert(
		array(
			'columns' => 2,
			'rows'    => 2,
			'fills'   => array( '#111111', '#222222' ),
			'images'  => array(),
			'tiles'   => array(
				array( 0, 0, 1, 1, 0, -1 ),
				array( 1, 0, 1, 1, -1, -1 ),
				array( 0, 1, 1, 1, 1, -1 ),
			),
		) === $grid,
		'column layouts place one cell per item at the gallery column count; an image without thumbnail has no paint'
	);
	modula_miniature_test_assert( 3 === Listing_Gallery_Miniature::build( array( modula_miniature_test_block( 'a', '#111111' ) ), 'masonry', array(), 'automatic' )['columns'], 'a column count that is not a number falls back to 3' );

	// Paint.
	$paint = Listing_Gallery_Miniature::build(
		array(
			modula_miniature_test_block( 'a', '#1A1A1A', array( 'blockBackgroundImageId' => 5 ) ),
			modula_miniature_test_block(
				'b',
				'rgba(10, 20, 30, 0.3)',
				array(
					'blockBackgroundImageId'        => 5,
					'blockBackgroundOverlayOpacity' => 80,
				)
			),
			modula_miniature_test_block( 'c', '', array( 'blockBackgroundImageUrl' => 'https://example.test/bg.png' ) ),
			modula_miniature_test_block( 'd', 'url(javascript:alert(1))' ),
			modula_miniature_test_block( 'e', '#1A1A1A', array( 'blockBackgroundImageUrl' => 'javascript:alert(1)' ) ),
		),
		'grid',
		array(),
		'5'
	);
	modula_miniature_test_assert(
		array( 'rgba(26,26,26,0.45)', 'rgba(10,20,30,0.3)', '#1A1A1A' ) === $paint['fills']
			&& array( 'img-5.jpg', 'https://example.test/bg.png' ) === $paint['images']
			&& array(
				array( 0, 0, 1, 1, 0, 0 ),
				array( 1, 0, 1, 1, 1, 0 ),
				array( 2, 0, 1, 1, -1, 1 ),
				array( 3, 0, 1, 1, -1, -1 ),
				array( 4, 0, 1, 1, 2, -1 ),
			) === $paint['tiles'],
		'a background image (thumbnail first) sits under the colour as its overlay; an rgba colour keeps its alpha; unsafe colours and URLs are dropped'
	);

	// Bounded payload.
	$many = array();
	for ( $i = 0; $i < 500; $i++ ) {
		$many[] = modula_miniature_test_block( "b{$i}", '#111111' );
	}
	$bounded = Listing_Gallery_Miniature::build( $many, 'grid', array(), '12' );
	modula_miniature_test_assert( Listing_Gallery_Miniature::MAX_TILES === count( $bounded['tiles'] ) && 40 === $bounded['rows'], 'the miniature draws at most MAX_TILES items' );

	echo $failures ? "\n{$failures} failure(s)\n" : "\nAll passed\n";
	exit( $failures ? 1 : 0 );
}
