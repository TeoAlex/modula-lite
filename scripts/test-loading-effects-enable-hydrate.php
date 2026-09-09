<?php
/**
 * CLI seam test: hydrate loading-effect enable flags from classic numerics.
 *
 * php scripts/test-loading-effects-enable-hydrate.php
 *
 * @package Modula
 */

define( 'ABSPATH', true );

require_once dirname( __DIR__ ) . '/includes/v2/settings/class-sanitizer.php';

use Modula\V2\Settings\Sanitizer;

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_loading_fx_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$scaled = array(
	'enableScale' => false,
	'loadedScale' => 150,
);
Sanitizer::hydrate_loading_effects_enables( $scaled );
modula_loading_fx_assert(
	! empty( $scaled['enableScale'] ),
	'Off + loadedScale 150 hydrates enableScale On'
);
modula_loading_fx_assert(
	150 === (int) $scaled['loadedScale'],
	'hydrate keeps classic loadedScale amount'
);

$neutral = array(
	'enableScale' => false,
	'loadedScale' => 100,
);
Sanitizer::hydrate_loading_effects_enables( $neutral );
modula_loading_fx_assert(
	empty( $neutral['enableScale'] ),
	'Off + loadedScale 100 stays Off (authored Off)'
);

$missing = array(
	'loadedScale' => 140,
);
Sanitizer::hydrate_loading_effects_enables( $missing );
modula_loading_fx_assert(
	! empty( $missing['enableScale'] ),
	'missing enableScale + non-100 hydrates On'
);

$rotate = array(
	'enableRotate' => false,
	'loadedRotate' => 12,
);
Sanitizer::hydrate_loading_effects_enables( $rotate );
modula_loading_fx_assert(
	! empty( $rotate['enableRotate'] ),
	'Off + non-zero rotate hydrates enableRotate On'
);

$slide = array(
	'enableSlide'  => false,
	'loadedHSlide' => 0,
	'loadedVSlide' => 8,
);
Sanitizer::hydrate_loading_effects_enables( $slide );
modula_loading_fx_assert(
	! empty( $slide['enableSlide'] ),
	'Off + non-zero V slide hydrates enableSlide On'
);

$slide_off = array(
	'enableSlide'  => false,
	'loadedHSlide' => 0,
	'loadedVSlide' => 0,
);
Sanitizer::hydrate_loading_effects_enables( $slide_off );
modula_loading_fx_assert(
	empty( $slide_off['enableSlide'] ),
	'Off + zero slides stays Off'
);

exit( $failures > 0 ? 1 : 0 );
