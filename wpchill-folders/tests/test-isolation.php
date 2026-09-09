<?php
/**
 * CLI tests: wpchill-folders copy unit has zero Modula app imports (ADR 0015).
 *
 * php wpchill-folders/tests/test-isolation.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_isolation_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$root = dirname( __DIR__ );
$hits = array();
$skip = array(
	'/build/',
	'/node_modules/',
	'/vendor/',
	'/includes/libraries/action-scheduler/',
);

$iterator = new RecursiveIteratorIterator(
	new RecursiveDirectoryIterator( $root, FilesystemIterator::SKIP_DOTS )
);

foreach ( $iterator as $file ) {
	if ( ! $file->isFile() ) {
		continue;
	}

	$path = str_replace( '\\', '/', $file->getPathname() );
	$skip_file = false;
	foreach ( $skip as $needle ) {
		if ( false !== strpos( $path, $needle ) ) {
			$skip_file = true;
			break;
		}
	}
	if ( $skip_file ) {
		continue;
	}

	$ext = strtolower( $file->getExtension() );
	if ( ! in_array( $ext, array( 'php', 'js', 'jsx', 'scss' ), true ) ) {
		continue;
	}

	$contents = file_get_contents( $path );
	if ( false === $contents ) {
		continue;
	}

	if ( preg_match( '/^\s*use\s+Modula\\\\/m', $contents ) ) {
		$hits[] = $path . ': use Modula\\';
	}
	if ( preg_match( '/\bMODULA_[A-Z0-9_]+\b/', $contents ) ) {
		$hits[] = $path . ': MODULA_ constant';
	}
	if ( preg_match( '/from\s+[\'"][^\'"]*modula/i', $contents ) ) {
		$hits[] = $path . ': JS import of modula';
	}
	if ( preg_match( '/require(_once)?\s*\(?\s*[\'"].*modula-/i', $contents ) ) {
		$hits[] = $path . ': require of a modula path';
	}
}

wpchill_folders_isolation_assert(
	array() === $hits,
	'wpchill-folders has zero Modula app imports'
);
if ( $hits ) {
	foreach ( $hits as $hit ) {
		echo "  {$hit}\n";
	}
}

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
