<?php
/**
 * CLI tests: gallery Custom CSS survives a settings save (ticket 73).
 *
 * Seam: Modula\V2\Settings\Sanitizer::sanitize_grouped() with the real v2
 * schema, which routes `style.customCss` to Modula_Helper::sanitize_custom_css().
 * The rule keeps line breaks, indentation and valid CSS and strips what must
 * not reach the gallery's <style> block.
 *
 * php tests/test-custom-css-sanitizer.php
 *
 * @package Modula
 */

$modula_custom_css_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_custom_css_assert_same( $expected, $actual, $msg ) {
	global $modula_custom_css_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_custom_css_failures;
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
 * Saves `$css` as the gallery's Custom CSS and returns what is stored.
 *
 * @param mixed $css Raw editor value.
 * @return mixed
 */
function modula_custom_css_round_trip( $css ) {
	$saved = Sanitizer::sanitize_grouped( array( 'style' => array( 'customCss' => $css ) ) );
	return $saved['style']['customCss'];
}

$modula_multiline_css = "#modula-42 .modula-item > a {\n"
	. "\tborder-radius: 8px;\n"
	. "}\n"
	. "\n"
	. "@media (max-width: 600px) {\n"
	. "  .modula-item .figc::before {\n"
	. "    content: \"\\201C\";\n"
	. "    font-family: 'Inter', sans-serif;\n"
	. "  }\n"
	. "}\n";

modula_custom_css_assert_same(
	$modula_multiline_css,
	modula_custom_css_round_trip( $modula_multiline_css ),
	'multi-line CSS with indentation, a child selector, quotes, an escape and @media saves unchanged'
);

modula_custom_css_assert_same(
	".a { color: red; }\n.b { color: blue; }",
	modula_custom_css_round_trip( ".a { color: red; }\n</style><script>alert(1)</script>.b { color: blue; }" ),
	'a closing </style> and a script element are stripped'
);

modula_custom_css_assert_same(
	'.a { color: red; }  .b {}',
	modula_custom_css_round_trip( '.a { color: red; } <img src=x onerror=alert(1)> .b {}' ),
	'HTML tags are stripped'
);

modula_custom_css_assert_same(
	'.a { content: "x"; }',
	modula_custom_css_round_trip( '.a { content: "<x"; }' ),
	'a stray < is stripped, so nothing can open a tag inside the <style> or JSON <script>'
);

modula_custom_css_assert_same(
	"/* ab */\n#modula-42 {\n  outline: 0;\n}\n.modula-items > .modula-item {}",
	modula_custom_css_round_trip( "/* a<b */\n#modula-42 {\n  outline: 0;\n}\n.modula-items > .modula-item {}" ),
	'a < in a comment loses only itself, not the CSS up to a later child selector'
);

$modula_lookalike_css = "html { scroll-behavior: smooth; }\n"
	. ".a { overscroll-behavior: contain }\n"
	. "@media (width < 600px) and (400px <= height) {\n  .b { color: red; }\n}\n";

modula_custom_css_assert_same(
	$modula_lookalike_css,
	modula_custom_css_round_trip( $modula_lookalike_css ),
	'*-behavior properties and range media queries (`< `, `<=`) save unchanged'
);

modula_custom_css_assert_same(
	".a { }\n.b { color: red; }\n.c { width:  }\n.d { color: blue; }",
	modula_custom_css_round_trip( ".a { behavior: url(x.htc) }\n.b { color: red; }\n.c { width: expression(1) }\n.d { color: blue; }" ),
	'a removed construct without `;` takes only its own declaration'
);

modula_custom_css_assert_same(
	"\n.b { color: red; }",
	modula_custom_css_round_trip( "@import url(x.css)\n.b { color: red; }" ),
	'an @import without `;` takes only its own line'
);

modula_custom_css_assert_same(
	'.a { width: ; }',
	modula_custom_css_round_trip( '.a { width: expression(document.body.clientWidth); }' ),
	'the AI CSS rule still applies (expression() is removed)'
);

modula_custom_css_assert_same(
	'.modula-item { border-radius: 8px; } .pic { opacity: 0.9;',
	modula_custom_css_round_trip( '.modula-item { border-radius: 8px; } .pic { opacity: 0.9;' ),
	'a stored one-line value stays as it is'
);

modula_custom_css_assert_same(
	'',
	modula_custom_css_round_trip( array( '.a {}' ) ),
	'a non-string value saves as empty'
);

exit( $modula_custom_css_failures > 0 ? 1 : 0 );
