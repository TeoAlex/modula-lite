<?php
/**
 * CLI tests: the `email_html` settings sanitizer drops TinyMCE leftovers.
 *
 * Seam: Modula_Settings_Sanitizer::email_html() and the shared
 * strip_mce_attributes() helper Compatible Pro uses on stored bodies.
 * kses is stubbed to pass HTML through; only Modula's own cleanup runs.
 *
 * php tests/test-email-html-sanitizer.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_email_html_test_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

/**
 * @param string $expected Expected HTML.
 * @param string $actual   Actual HTML.
 * @param string $msg      Label.
 * @return void
 */
function modula_email_html_test_same( $expected, $actual, $msg ) {
	modula_email_html_test_assert( $expected === $actual, $msg );
	if ( $expected !== $actual ) {
		echo "  expected: {$expected}\n  actual:   {$actual}\n";
	}
}

if ( ! function_exists( 'wp_kses_allowed_html' ) ) {
	/**
	 * @return array
	 */
	function wp_kses_allowed_html() {
		return array();
	}
}

if ( ! function_exists( 'wp_kses' ) ) {
	/**
	 * @param string $html HTML.
	 * @return string
	 */
	function wp_kses( $html ) {
		return $html;
	}
}

require_once dirname( __DIR__ ) . '/includes/admin/rest-api/class-modula-settings-sanitizer.php';

$modula_email_html_sanitizer = Modula_Settings_Sanitizer::get_instance();

modula_email_html_test_same(
	'<p>Your gallery: <a href="{{gallery_link}}">{{gallery_name}}</a></p>',
	$modula_email_html_sanitizer->email_html( '<p>Your gallery: <a href="{{gallery_link}}" data-mce-href="{{gallery_link}}">{{gallery_name}}</a></p>' ),
	'email_html drops data-mce-href and keeps the placeholders'
);

modula_email_html_test_same(
	'<td data-id="7" style="color:red" class="c"><img src="x.png" data-role="logo" /></td>',
	$modula_email_html_sanitizer->email_html( '<td data-id="7" data-mce-style="color:red" style="color:red" class="c"><img src="x.png" data-mce-src=\'x.png\' data-role="logo" data-mce-selected /></td>' ),
	'email_html drops every data-mce-* form and keeps other data-* attributes'
);

modula_email_html_test_same(
	"<!DOCTYPE html>\n<html><body><p>Hi</p></body></html>",
	$modula_email_html_sanitizer->email_html( "<!DOCTYPE html>\n<html><body data-mce-style=\"x\"><p>&nbsp;</p><p>Hi</p></body></html>" ),
	'email_html keeps the document cleanup next to the attribute cleanup'
);

modula_email_html_test_same(
	'<p title="a > b data-mce-x=&quot;1&quot;">Mentions data-mce-href in text</p>',
	Modula_Settings_Sanitizer::strip_mce_attributes( '<p title="a > b data-mce-x=&quot;1&quot;" data-mce-x="1">Mentions data-mce-href in text</p>' ),
	'strip_mce_attributes leaves attribute values and text alone'
);

$modula_email_html_clean = '<p data-x="1">Unchanged <a href="{{gallery_url}}">{{gallery_title}}</a><br /></p>';
modula_email_html_test_same(
	$modula_email_html_clean,
	Modula_Settings_Sanitizer::strip_mce_attributes( $modula_email_html_clean ),
	'strip_mce_attributes returns a clean body byte-identical'
);

modula_email_html_test_same(
	'',
	$modula_email_html_sanitizer->email_html( array( 'not' => 'a string' ) ),
	'email_html still rejects non-string values'
);

if ( $failures ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll email_html sanitizer tests passed.\n";
