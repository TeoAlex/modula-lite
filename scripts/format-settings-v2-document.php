#!/usr/bin/env php
<?php
/**
 * Reformat includes/v2/settings/data/settings-v2-document.php for WPCS (tabs, array(, no trailing whitespace).
 *
 * Usage: php scripts/format-settings-v2-document.php
 *
 * @package Modula
 */

$root = dirname( __DIR__ );
$data_file = $root . '/includes/v2/settings/data/settings-v2-document.php';

if ( ! is_readable( $data_file ) ) {
	fwrite( STDERR, "Missing $data_file\n" );
	exit( 1 );
}

/** @var array<string, mixed> $doc */
$doc = require $data_file;

/**
 * @param mixed $data
 * @param int   $depth
 * @return string
 */
function modula_wpcs_php_array_export( $data, $depth = 0 ) {
	$tab     = str_repeat( "\t", $depth );
	$tab_in  = str_repeat( "\t", $depth + 1 );

	if ( ! is_array( $data ) ) {
		return rtrim( var_export( $data, true ) );
	}

	if ( array() === $data ) {
		return 'array()';
	}

	$lines = array( $tab . 'array(' );

	foreach ( $data as $key => $value ) {
		$key_out = var_export( $key, true );

		$val_out = modula_wpcs_php_array_export( $value, $depth + 1 );

		if ( strpos( $val_out, "\n" ) !== false ) {
			$lines[] = $tab_in . $key_out . ' =>';
			$lines[] = $val_out . ',';
		} else {
			$lines[] = $tab_in . $key_out . ' => ' . $val_out . ',';
		}
	}

	$lines[] = $tab . ')';

	return implode( "\n", $lines );
}

$body = modula_wpcs_php_array_export( $doc, 0 );

$header = "<?php\n/**\n * Modula gallery settings v2 document — PHP source of truth for types, defaults, items, and docs.\n * Generated JSON for the React app: apps/settings-editor/generated/modula-settings-schema-v2.json.\n *\n * @package Modula\n */\n\nreturn ";

$out = $header . $body . ";\n";

if ( false === file_put_contents( $data_file, $out ) ) {
	fwrite( STDERR, "Could not write $data_file\n" );
	exit( 1 );
}

echo "Formatted $data_file\n";
