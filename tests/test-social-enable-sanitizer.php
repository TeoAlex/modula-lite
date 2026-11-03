<?php
/**
 * CLI tests: Enable sharing is a stored setting (editor-qa ticket 13).
 *
 * Seam: Modula\V2\Settings\Sanitizer::sanitize_grouped() with the real v2
 * schema. `social.enableSocial` saves as the owner set it: turning it off
 * keeps the network choices, and the networks no longer switch it.
 *
 * php tests/test-social-enable-sanitizer.php
 *
 * @package Modula
 */

$modula_social_enable_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_social_enable_assert_same( $expected, $actual, $msg ) {
	global $modula_social_enable_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_social_enable_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

// Minimal WordPress stubs: no filters registered, so the stock schema applies.
function apply_filters( $hook, $value ) {
	return $value;
}

function sanitize_key( $key ) {
	return preg_replace( '/[^a-z0-9_\-]/', '', strtolower( (string) $key ) );
}

function sanitize_text_field( $value ) {
	return trim( preg_replace( '/\s+/', ' ', strip_tags( (string) $value ) ) );
}

function rest_sanitize_boolean( $value ) {
	return (bool) $value;
}

function absint( $value ) {
	return abs( (int) $value );
}

function wp_unslash( $value ) {
	return $value;
}

function __( $text ) {
	return $text;
}

require dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-animation-catalog.php';
require dirname( __DIR__ ) . '/includes/v2/motion/class-motion-settings.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-settings-schema-document.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-registry.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-watermark-scale.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-adapter.php';
require dirname( __DIR__ ) . '/includes/v2/settings/class-sanitizer.php';

use Modula\V2\Settings\Sanitizer;

/**
 * Saves `$social` as the gallery's Share settings and returns what is stored.
 *
 * @param array<string, mixed> $social Raw social group.
 * @return array<string, mixed>
 */
function modula_social_enable_round_trip( array $social ) {
	$saved = Sanitizer::sanitize_grouped( array( 'social' => $social ) );
	return $saved['social'];
}

$modula_off_with_networks = modula_social_enable_round_trip(
	array(
		'enableSocial'   => false,
		'enableFacebook' => true,
		'enableEmail'    => true,
	)
);

modula_social_enable_assert_same(
	false,
	$modula_off_with_networks['enableSocial'],
	'sharing off stays off while networks are chosen'
);

modula_social_enable_assert_same(
	array( true, true ),
	array( $modula_off_with_networks['enableFacebook'], $modula_off_with_networks['enableEmail'] ),
	'turning sharing off keeps the network choices'
);

$modula_on_with_network = modula_social_enable_round_trip(
	array(
		'enableSocial'  => true,
		'enableTwitter' => true,
	)
);

modula_social_enable_assert_same(
	true,
	$modula_on_with_network['enableSocial'],
	'sharing on with a network saves on'
);

$modula_on_without_network = modula_social_enable_round_trip( array( 'enableSocial' => true ) );

modula_social_enable_assert_same(
	true,
	$modula_on_without_network['enableSocial'],
	'sharing on saves on even before a network is chosen (the networks do not switch it)'
);

modula_social_enable_assert_same(
	false,
	modula_social_enable_round_trip( array() )['enableSocial'],
	'a gallery without the key saves the schema default (off)'
);

/**
 * First flat → v2 import of `$social`, as Meta_Sync does it.
 *
 * @param array<string, mixed> $social Raw social group.
 * @return bool Stored enableSocial.
 */
function modula_social_enable_legacy_import( array $social ) {
	$saved = modula_social_enable_round_trip( $social );
	Sanitizer::hydrate_legacy_social_enable( $saved );
	return $saved['enableSocial'];
}

modula_social_enable_assert_same(
	true,
	modula_social_enable_legacy_import(
		array(
			'enableSocial'   => false,
			'enableFacebook' => true,
		)
	),
	'import: a classic gallery with a network on imports with sharing on, as v2 stored it until now'
);

modula_social_enable_assert_same(
	false,
	modula_social_enable_legacy_import( array( 'enableSocial' => true ) ),
	'import: a classic gallery with sharing on but no network imports with sharing off'
);

exit( $modula_social_enable_failures > 0 ? 1 : 0 );
