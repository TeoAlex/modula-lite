<?php
/**
 * CLI tests: the hover v2 text scrim rows (Motion ticket 11, editor-qa
 * 2026-10-29 ticket 15).
 *
 * Seam: Modula_Item_Data_Processor::hover_slot_stack_style(), through
 * reflection, with the slot positions and stack order the item processor
 * passes it. The cases mirror `hoverTile.test.js` ("gives close title and
 * caption one scrim band…"), so the visitor markup and the editor canvas
 * agree on where the scrim sits.
 *
 * php tests/test-hover-scrim-style.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions -- CLI test output.

$modula_scrim_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_scrim_assert_same( $expected, $actual, $msg ) {
	global $modula_scrim_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_scrim_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- WordPress constant the plugin files check.
}

require dirname( __DIR__ ) . '/includes/public/shortcode/class-modula-item-data-processor.php';

/**
 * The scrim declarations of a centred title / caption / social stack.
 *
 * @param int $title_y   Title Y (% of the tile).
 * @param int $caption_y Caption Y.
 * @param int $social_y  Social Y.
 * @return array<string,string> Scrim custom properties by name.
 */
function modula_scrim_vars( $title_y, $caption_y, $social_y = 88 ) {
	$pos = array(
		'title'   => array(
			'x' => 50,
			'y' => $title_y,
		),
		'caption' => array(
			'x' => 50,
			'y' => $caption_y,
		),
		'social'  => array(
			'x' => 50,
			'y' => $social_y,
		),
	);

	$order = array_keys( $pos );
	usort(
		$order,
		static function ( $a, $b ) use ( $pos ) {
			return $pos[ $a ]['y'] <=> $pos[ $b ]['y'];
		}
	);

	$method = new ReflectionMethod( 'Modula_Item_Data_Processor', 'hover_slot_stack_style' );
	$method->setAccessible( true );
	$style = $method->invoke( new Modula_Item_Data_Processor(), $pos, $order );

	$vars = array();
	foreach ( array_filter( explode( ';', $style ) ) as $declaration ) {
		list( $name, $value ) = explode( ':', $declaration, 2 );
		if ( 0 === strpos( $name, '--modula-hover-scrim-' ) ) {
			$vars[ $name ] = $value;
		}
	}
	return $vars;
}

/**
 * @param string $title_rows   Rows of the title's band while both show.
 * @param string $title_only   Rows of the title's band alone.
 * @param string $caption_only Rows of the caption's band alone.
 * @return array<string,string>
 */
function modula_scrim_expect( $title_rows, $title_only, $caption_only ) {
	return array(
		'--modula-hover-scrim-title-rows'        => $title_rows,
		'--modula-hover-scrim-title-only-rows'   => $title_only,
		'--modula-hover-scrim-caption-only-rows' => $caption_only,
	);
}

modula_scrim_assert_same( modula_scrim_expect( '2 / 5', '2', '4' ), modula_scrim_vars( 24, 36 ), 'close title and caption (Balanced reveal 24 / 36) share a band around their rows' );
modula_scrim_assert_same( modula_scrim_expect( '2 / 5', '4', '2' ), modula_scrim_vars( 36, 24 ), 'a caption above the title still joins' );
modula_scrim_assert_same( modula_scrim_expect( '2 / -1', '2 / -1', '4 / -1' ), modula_scrim_vars( 70, 84 ), 'the simple moves (70 / 84) sit at the bottom edge: one scrim from that edge' );
modula_scrim_assert_same( modula_scrim_expect( '2 / 5', '2', '4' ), modula_scrim_vars( 70, 82 ), 'Product card (70 / 82) stops short of the edge: still a band' );
modula_scrim_assert_same( modula_scrim_expect( '1 / 5', '1 / 3', '1 / 5' ), modula_scrim_vars( 18, 50 ), 'far text in the top half (18 / 50) gets one scrim from the top edge' );
modula_scrim_assert_same( modula_scrim_expect( '2 / -1', '2 / -1', '4 / -1' ), modula_scrim_vars( 52, 80 ), 'far text in the bottom half gets one scrim from the bottom edge' );
modula_scrim_assert_same( modula_scrim_expect( '1 / 7', '1 / 3', '1 / 7' ), modula_scrim_vars( 16, 74, 30 ), 'social between title and caption: one scrim from the top edge' );

if ( $modula_scrim_failures > 0 ) {
	echo "\n{$modula_scrim_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll hover scrim checks passed.\n";
