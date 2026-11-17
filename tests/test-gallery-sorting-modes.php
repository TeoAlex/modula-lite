<?php
/**
 * CLI tests: the gallery sort modes have one owner, and albums keep their own list.
 *
 * Seams: Gallery_Sorting::modes(), Presets::sorting_schema() and
 * Album_Presets::sorting_schema().
 *
 * php tests/test-gallery-sorting-modes.php
 *
 * @package Modula
 */

use Modula\V2\Abilities\Album_Presets;
use Modula\V2\Abilities\Presets;
use Modula\V2\Gallery_Sorting;

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require dirname( __DIR__ ) . '/includes/v2/class-gallery-sorting.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-presets.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-album-presets.php';

$modula_gallery_sorting_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_gallery_sorting_assert( $ok, $msg ) {
	global $modula_gallery_sorting_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_gallery_sorting_failures;
	echo "FAIL - {$msg}\n";
}

$modula_gallery_sorting_modes      = Gallery_Sorting::modes();
$modula_gallery_sorting_file_modes = array( 'fileNameAZ', 'fileNameZA' );
$modula_gallery_sorting_album      = Album_Presets::sorting_schema()['enum'];

modula_gallery_sorting_assert(
	array() === array_diff( $modula_gallery_sorting_file_modes, $modula_gallery_sorting_modes ),
	'a gallery accepts both file-name modes'
);
modula_gallery_sorting_assert(
	in_array( 'manual', $modula_gallery_sorting_modes, true ) && ! in_array( 'fileName', $modula_gallery_sorting_modes, true ),
	'manual stays a mode and an unknown key is not one'
);
modula_gallery_sorting_assert(
	Presets::sorting_schema()['enum'] === $modula_gallery_sorting_modes,
	'the gallery preset ability reads the gallery list'
);
modula_gallery_sorting_assert(
	array() === array_intersect( $modula_gallery_sorting_file_modes, $modula_gallery_sorting_album ),
	'an album preset does not accept the file-name modes'
);
modula_gallery_sorting_assert(
	array_values( array_diff( $modula_gallery_sorting_modes, $modula_gallery_sorting_file_modes ) ) === $modula_gallery_sorting_album,
	'an album preset keeps every other mode'
);

exit( $modula_gallery_sorting_failures > 0 ? 1 : 0 );
