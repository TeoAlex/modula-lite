<?php
/**
 * CLI tests: tile link attributes (`Modula_Helper::generate_attributes()`).
 *
 * The item's link is the tile's href in the link click modes, so the href must
 * be URL-escaped: links stored before saves cleaned them may still hold a
 * `javascript:` URL.
 *
 * php tests/test-link-attributes.php
 *
 * @package Modula
 */

$modula_link_attributes_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_link_attributes_assert_same( $expected, $actual, $msg ) {
	global $modula_link_attributes_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_link_attributes_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

// Minimal WordPress stubs.
function esc_attr( $value ) {
	return htmlspecialchars( (string) $value, ENT_QUOTES );
}

function wp_strip_all_tags( $value ) {
	return strip_tags( (string) $value );
}

/**
 * The scheme check of WordPress `esc_url()` with its default protocols: control
 * characters and spaces are dropped, an unknown scheme becomes '', and `&` is
 * encoded for HTML.
 */
function esc_url( $url ) {
	$url = preg_replace( '/[\x00-\x20]+/', '', (string) $url );
	if ( preg_match( '/^([^:\/?#]+):/', $url, $match ) && ! in_array( strtolower( $match[1] ), array( 'http', 'https', 'ftp', 'mailto', 'tel' ), true ) ) {
		return '';
	}
	return str_replace( '&', '&#038;', $url );
}

require dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';

modula_link_attributes_assert_same( ' href=""', Modula_Helper::generate_attributes( array( 'href' => 'javascript:alert(document.domain)' ) ), 'a javascript: href renders empty' );
modula_link_attributes_assert_same( ' href=""', Modula_Helper::generate_attributes( array( 'href' => " \tJavaScript:alert(1)" ) ), 'an obfuscated javascript: href renders empty' );
modula_link_attributes_assert_same( ' href=""', Modula_Helper::generate_attributes( array( 'href' => 'data:text/html,<script>x</script>' ) ), 'a data: href renders empty' );
modula_link_attributes_assert_same( ' href="https://example.com/a?b=1&#038;c=2"', Modula_Helper::generate_attributes( array( 'href' => 'https://example.com/a?b=1&c=2' ) ), 'an https href is kept' );
modula_link_attributes_assert_same( ' href="/relative/path"', Modula_Helper::generate_attributes( array( 'href' => '/relative/path' ) ), 'a relative href is kept' );
modula_link_attributes_assert_same(
	' class="modula-simple-link tile" aria-label="Open &quot;x&quot;"',
	Modula_Helper::generate_attributes(
		array(
			'class'      => array( 'modula-simple-link', 'tile' ),
			'aria-label' => 'Open "x"',
		)
	),
	'other attributes keep attribute escaping'
);

if ( $modula_link_attributes_failures > 0 ) {
	echo "\n{$modula_link_attributes_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll link attribute tests passed.\n";
