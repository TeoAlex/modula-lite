<?php
/**
 * CLI seam tests: non-destructive attachment text sync policy.
 *
 * Empty gallery sync values must not overwrite non-empty Media Library fields.
 *
 * php scripts/test-attachment-text-write-policy.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_attachment_text_write_assert( $ok, $msg ) {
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

require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-attachment-text-write.php';

modula_attachment_text_write_assert(
	function_exists( 'modula_resolve_attachment_text_write' ),
	'modula_resolve_attachment_text_write is loadable'
);

// Empty must not wipe non-empty.
modula_attachment_text_write_assert(
	null === modula_resolve_attachment_text_write( '', 'stored alt' ),
	'empty incoming skips when existing alt is non-empty'
);
modula_attachment_text_write_assert(
	null === modula_resolve_attachment_text_write( '', 'A caption' ),
	'empty incoming skips when existing caption is non-empty'
);

// Non-empty incoming still writes.
modula_attachment_text_write_assert(
	'new alt' === modula_resolve_attachment_text_write( 'new alt', 'old alt' ),
	'non-empty incoming replaces existing'
);
modula_attachment_text_write_assert(
	'brand new' === modula_resolve_attachment_text_write( 'brand new', '' ),
	'non-empty incoming fills empty existing'
);

// Empty-to-empty is a no-op skip (prefer skip over writing '').
modula_attachment_text_write_assert(
	null === modula_resolve_attachment_text_write( '', '' ),
	'empty-to-empty skips write'
);

// Equal non-empty still returns the value (caller may no-op on compare).
modula_attachment_text_write_assert(
	'same' === modula_resolve_attachment_text_write( 'same', 'same' ),
	'identical non-empty returns the value'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll attachment text write policy tests passed.\n";
exit( 0 );
