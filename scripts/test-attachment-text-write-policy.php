<?php
/**
 * CLI seam tests: non-destructive attachment text sync policy.
 *
 * Empty gallery sync values must not overwrite non-empty Media Library fields.
 * Explicit gallery clears must still persist '' on the gallery row (ticket 05).
 * Description writes must use a single kses/slash contract so quotes survive
 * wp_update_post()'s unslash (ticket 09).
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

if ( ! function_exists( 'wp_slash' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return mixed
	 */
	function wp_slash( $value ) {
		if ( is_array( $value ) ) {
			return array_map( 'wp_slash', $value );
		}
		if ( is_string( $value ) ) {
			return addslashes( $value );
		}
		return $value;
	}
}

if ( ! function_exists( 'wp_unslash' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return mixed
	 */
	function wp_unslash( $value ) {
		if ( is_array( $value ) ) {
			return array_map( 'wp_unslash', $value );
		}
		if ( is_string( $value ) ) {
			return stripslashes( $value );
		}
		return $value;
	}
}

if ( ! function_exists( 'wp_kses_post' ) ) {
	/**
	 * Identity stand-in: keep authored HTML so this seam tests slash stacking, not kses.
	 *
	 * @param string $data Content.
	 * @return string
	 */
	function wp_kses_post( $data ) {
		return (string) $data;
	}
}

if ( ! function_exists( 'wp_filter_post_kses' ) ) {
	/**
	 * WordPress contract: expects slashed data and returns slashed data.
	 *
	 * @param string $data Content.
	 * @return string
	 */
	function wp_filter_post_kses( $data ) {
		return wp_slash( wp_kses_post( wp_unslash( $data ) ) );
	}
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

// Description slash/kses contract (ticket 09).
$authored = 'Caption with "quotes" and <strong>html</strong>';

$legacy_prepared = wp_slash( wp_filter_post_kses( wp_unslash( $authored ) ) );
$legacy_stored   = wp_unslash( $legacy_prepared );
modula_attachment_text_write_assert(
	false !== strpos( $legacy_stored, '\\"' ),
	'stacked wp_slash(wp_filter_post_kses()) leaves literal backslash-quotes after wp_update_post unslash'
);

$prepared = modula_sanitize_attachment_description_for_write( $authored );
$stored   = wp_unslash( $prepared );

modula_attachment_text_write_assert(
	$authored === $stored,
	'description write stores authored quotes and allowed HTML after wp_update_post unslash'
);
modula_attachment_text_write_assert(
	false === strpos( $stored, '\\"' ),
	'stored description has no leftover magic-quote backslashes before quotes'
);
modula_attachment_text_write_assert(
	false !== strpos( $stored, '<strong>html</strong>' ),
	'stored description keeps allowed strong markup'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll attachment text write policy tests passed.\n";
exit( 0 );
