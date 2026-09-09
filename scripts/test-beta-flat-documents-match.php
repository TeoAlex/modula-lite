<?php
/**
 * CLI seam test for last-writer probe normalize (no WordPress).
 *
 * php scripts/test-beta-flat-documents-match.php
 *
 * @package Modula
 */

define( 'ABSPATH', true );

require dirname( __DIR__ ) . '/includes/v2/class-beta-settings.php';

use Modula\V2\Beta_Settings;

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_beta_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

modula_beta_assert(
	Beta_Settings::flat_documents_match(
		array(
			'type'  => 'creative-gallery',
			'width' => 100,
		),
		array(
			'width' => '100',
			'type'  => 'creative-gallery',
		)
	),
	'REST-shaped flat matches after key order and int/string normalize'
);

modula_beta_assert(
	! Beta_Settings::flat_documents_match(
		array(
			'type'   => 'creative-gallery',
			'width'  => 100,
			'effect' => 'pufrobo',
		),
		array(
			'type'  => 'creative-gallery',
			'width' => 100,
		)
	),
	'classic subset (missing keys) does not match full to_flat document'
);

modula_beta_assert(
	! Beta_Settings::flat_documents_match( array(), array( 'type' => 'creative-gallery' ) ),
	'empty stored flat does not match a v2 to_flat document'
);

modula_beta_assert(
	Beta_Settings::flat_documents_match(
		array(
			'hover_builder' => array(
				'preset' => 'pufrobo',
				'slots'  => array(
					'title' => 1,
				),
			),
		),
		array(
			'hover_builder' => array(
				'slots'  => array(
					'title' => '1',
				),
				'preset' => 'pufrobo',
			),
		)
	),
	'nested hover_builder matches after recursive key sort and scalar normalize'
);

exit( $failures > 0 ? 1 : 0 );
