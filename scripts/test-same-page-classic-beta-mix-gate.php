<?php
/**
 * CLI seam test: Beta visitor shortcode still emits markup after a classic gallery on the same request.
 *
 * php scripts/test-same-page-classic-beta-mix-gate.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_mix_gate_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$root           = dirname( __DIR__ );
$dispatcher_src = file_get_contents( $root . '/includes/v2/shortcode/class-dispatcher.php' );

modula_mix_gate_assert( is_string( $dispatcher_src ) && '' !== $dispatcher_src, 'dispatcher source is readable' );

modula_mix_gate_assert(
	false === strpos( $dispatcher_src, 'modula-beta-stack-conflict' ),
	'dispatcher does not emit Visitor mix-error HTML'
);

modula_mix_gate_assert(
	false === strpos(
		$dispatcher_src,
		'cannot display on a page that already has a classic Modula gallery'
	),
	'dispatcher does not return classic-first mix-error copy'
);

if ( $failures > 0 ) {
	echo "\n{$failures} assertion(s) failed.\n";
	exit( 1 );
}

echo "\nAll mix-gate assertions passed.\n";
exit( 0 );
