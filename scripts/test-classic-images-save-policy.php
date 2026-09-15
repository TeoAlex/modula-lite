<?php
/**
 * CLI seam tests: classic gallery images save decode policy.
 *
 * Quoted captions in modula-images JSON must survive classic Save.
 * Failed decode must skip write (null), never become a persisted empty list.
 *
 * php scripts/test-classic-images-save-policy.php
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
	function_exists( 'modula_decode_classic_images_json' ),
	'modula_decode_classic_images_json is loadable'
);

modula_classic_images_save_assert(
	function_exists( 'modula_resolve_classic_images_save' ),
	'modula_resolve_classic_images_save is loadable'
);

/*
 * Live repro shape: wp_unslash'd browser JSON with inch marks in description.
 * stripslashes-before-decode (legacy sanitize string path) yields null — must not be used at save.
 */
$quoted_payload = '[{"id":5100,"description":"Tides Out<br />30\\" x 40\\"<br />Acrylic","alt":"","title":""},{"id":5099,"description":"Barber Lake","alt":"","title":""}]';

$decoded = modula_decode_classic_images_json( $quoted_payload );
modula_classic_images_save_assert(
	is_array( $decoded ) && 2 === count( $decoded ),
	'decode keeps two gallery items when description contains quotes'
);
modula_classic_images_save_assert(
	is_array( $decoded ) && isset( $decoded[0]['description'] ) && false !== strpos( $decoded[0]['description'], '30"' ),
	'decoded description retains inch-mark quotes'
);

$legacy_broken = json_decode( stripslashes( $quoted_payload ), true );
modula_classic_images_save_assert(
	null === $legacy_broken,
	'legacy stripslashes-before-decode destroys quoted-caption JSON (documents the bug)'
);

// Classic save on a new gallery (no existing items): quoted payload must be authoritative.
$resolved_new = modula_resolve_classic_images_save( $quoted_payload, array() );
modula_classic_images_save_assert(
	is_array( $resolved_new ) && 2 === count( $resolved_new ),
	'classic save resolve persists quoted-caption list on new gallery'
);
modula_classic_images_save_assert(
	is_array( $resolved_new ) && 5100 === (int) $resolved_new[0]['id'] && 5099 === (int) $resolved_new[1]['id'],
	'classic save resolve keeps submitted attachment ids'
);

// Existing gallery: same payload still replaces.
$existing = array(
	array(
		'id'          => 1,
		'description' => 'old',
	),
);
$resolved_existing = modula_resolve_classic_images_save( $quoted_payload, $existing );
modula_classic_images_save_assert(
	is_array( $resolved_existing ) && 2 === count( $resolved_existing ),
	'classic save resolve replaces existing list with quoted-caption payload'
);

// Failed decode → skip write (null), including on new galleries — never treat as [].
$invalid = '{"not":"a list"';
modula_classic_images_save_assert(
	null === modula_decode_classic_images_json( $invalid ),
	'non-array JSON decode returns null'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( $invalid, array() ),
	'invalid JSON skips write on new gallery (does not become empty list)'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( $invalid, $existing ),
	'invalid JSON skips write when gallery already has items'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '{broken', array() ),
	'malformed JSON skips write on new gallery'
);

// Blank / accidental-empty guards remain.
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '', $existing ),
	'blank payload skips write over non-empty gallery'
);
modula_classic_images_save_assert(
	null === modula_resolve_classic_images_save( '[]', $existing ),
	'empty array skips write over non-empty gallery'
);
$empty_on_empty = modula_resolve_classic_images_save( '[]', array() );
modula_classic_images_save_assert(
	is_array( $empty_on_empty ) && 0 === count( $empty_on_empty ),
	'empty array on empty gallery is allowed (intentional clear / new empty)'
);

// Happy path without quotes.
$plain = '[{"id":42,"description":"plain caption","alt":"","title":""}]';
$plain_resolved = modula_resolve_classic_images_save( $plain, array() );
modula_classic_images_save_assert(
	is_array( $plain_resolved ) && 1 === count( $plain_resolved ) && 42 === (int) $plain_resolved[0]['id'],
	'plain caption payload still persists'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll classic images save policy tests passed.\n";
exit( 0 );
