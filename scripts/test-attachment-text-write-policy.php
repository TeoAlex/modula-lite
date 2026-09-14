<?php
/**
 * CLI seam tests: non-destructive attachment text sync policy.
 *
 * Empty gallery sync values must not overwrite non-empty Media Library fields.
 * Explicit gallery clears must still persist '' on the gallery row (ticket 05).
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

// Gallery clear + ML protect: intentional '' on the gallery row must stick even when
// Media Library still holds non-empty text (because empty sync skipped the ML write).
modula_attachment_text_write_assert(
	function_exists( 'modula_resolve_gallery_row_attachment_text_after_sync' ),
	'modula_resolve_gallery_row_attachment_text_after_sync is loadable'
);

modula_attachment_text_write_assert(
	'' === modula_resolve_gallery_row_attachment_text_after_sync( 'stored alt', true ),
	'explicit gallery clear keeps empty despite non-empty ML alt'
);
modula_attachment_text_write_assert(
	'' === modula_resolve_gallery_row_attachment_text_after_sync( 'A title', true ),
	'explicit gallery clear keeps empty despite non-empty ML title'
);
modula_attachment_text_write_assert(
	'' === modula_resolve_gallery_row_attachment_text_after_sync( 'A caption', true ),
	'explicit gallery clear keeps empty despite non-empty ML description'
);

// Without an explicit clear, overlay mirrors attachment text onto the gallery row.
modula_attachment_text_write_assert(
	'stored alt' === modula_resolve_gallery_row_attachment_text_after_sync( 'stored alt', false ),
	'without explicit clear, gallery row takes attachment text'
);

// Collecting explicit-clear keys from a media sync subset.
modula_attachment_text_write_assert(
	function_exists( 'modula_attachment_text_keys_explicitly_cleared' ),
	'modula_attachment_text_keys_explicitly_cleared is loadable'
);
modula_attachment_text_write_assert(
	array( 'alt', 'description' ) === modula_attachment_text_keys_explicitly_cleared(
		array(
			'title'       => 'keep',
			'alt'         => '',
			'description' => '',
		)
	),
	'cleared-keys helper lists only empty title/alt/description entries'
);
modula_attachment_text_write_assert(
	array() === modula_attachment_text_keys_explicitly_cleared(
		array(
			'alt' => 'one char',
		)
	),
	'non-empty sync values are not treated as clears'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll attachment text write policy tests passed.\n";
exit( 0 );
