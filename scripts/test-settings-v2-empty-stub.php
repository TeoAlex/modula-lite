<?php
/**
 * CLI seam: empty modula_settings_v2 stub must not win over flat custom-grid.
 *
 * php scripts/test-settings-v2-empty-stub.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_v2_stub_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$root = dirname( __DIR__ );
require_once $root . '/includes/v2/class-meta-sync.php';

$empty_normalized = array(
	'responsive' => array(
		'treatAsTabletUnder' => 1024,
		'treatAsPhoneUnder'  => 600,
	),
);
modula_v2_stub_assert(
	! \Modula\V2\Meta_Sync::settings_v2_is_usable( $empty_normalized ),
	'responsive-only stub is not usable'
);
modula_v2_stub_assert(
	! \Modula\V2\Meta_Sync::settings_v2_is_usable( array() ),
	'empty array is not usable'
);
modula_v2_stub_assert(
	\Modula\V2\Meta_Sync::settings_v2_is_usable(
		array(
			'general' => array(
				'type' => 'custom-grid',
			),
		)
	),
	'general.type custom-grid is usable'
);
modula_v2_stub_assert(
	\Modula\V2\Meta_Sync::settings_v2_is_usable(
		array(
			'general' => array(
				'type' => 'grid',
			),
		)
	),
	'general.type grid is usable'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll settings v2 stub seam tests passed.\n";
exit( 0 );
