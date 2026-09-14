<?php
/**
 * CLI seam tests: classic gallery images save must not wipe gallery items.
 *
 * Blank / invalid / accidental-empty payloads must not replace a non-empty
 * stored modula-images list. Valid non-empty JSON still replaces.
 *
 * php scripts/test-classic-gallery-images-save.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_classic_images_save_assert( $ok, $msg ) {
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

require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-classic-images-save.php';

modula_classic_images_save_assert(
	function_exists( 'modula_resolve_classic_images_save' ),
	'modula_resolve_classic_images_save is loadable'
);

$existing = array(
	array( 'id' => 10 ),
	array( 'id' => 20 ),
);

// Blank / missing shapes → skip (keep existing).
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '', $existing ),
	'blank string skips when existing gallery items are non-empty'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '   ', $existing ),
	'whitespace-only string skips when existing is non-empty'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( null, $existing ),
	'non-string payload skips when existing is non-empty'
);

// Invalid JSON → skip.
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '{not-json', $existing ),
	'invalid JSON skips when existing is non-empty'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '"just-a-string"', $existing ),
	'JSON non-array skips when existing is non-empty'
);

// Empty array must not wipe non-empty gallery (fail-safe per spec).
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '[]', $existing ),
	'empty JSON array skips when existing is non-empty'
);

// Valid non-empty JSON replaces.
$incoming = '[{"id":99},{"id":100}]';
$resolved = modula_resolve_classic_images_save( $incoming, $existing );
modula_classic_images_save_assert(
	is_array( $resolved ) && 2 === count( $resolved ) && 99 === (int) $resolved[0]['id'],
	'non-empty JSON returns decoded list to replace existing'
);

// Empty existing + empty array: authoritative empty is fine (new gallery, no items).
$empty_existing_result = modula_resolve_classic_images_save( '[]', array() );
modula_classic_images_save_assert(
	is_array( $empty_existing_result ) && 0 === count( $empty_existing_result ),
	'empty array over empty existing returns empty list'
);

// Blank over empty existing: skip (nothing to write).
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '', array() ),
	'blank string skips when existing is also empty'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll classic gallery images save policy tests passed.\n";
exit( 0 );
