<?php
/**
 * CLI seam test: theme-inherit controls create default vs schema default.
 *
 * php scripts/test-theme-inherit-controls-create-default.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_tic_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

$document = file_get_contents( dirname( __DIR__ ) . '/includes/v2/settings/data/settings-v2-document.php' );
modula_tic_assert(
	is_string( $document ) && false !== strpos( $document, "'themeInheritControls'" ),
	'schema declares pagination.themeInheritControls'
);
modula_tic_assert(
	(bool) preg_match(
		"/'themeInheritControls'\\s*=>\\s*array\\s*\\([\\s\\S]*?'default'\\s*=>\\s*false/",
		(string) $document
	),
	'schema default is false so existing galleries stay painted'
);

$meta_sync = file_get_contents( dirname( __DIR__ ) . '/includes/v2/class-meta-sync.php' );
modula_tic_assert(
	is_string( $meta_sync ) && false !== strpos( $meta_sync, 'stamp_theme_inherit_controls_create_default' ),
	'Meta_Sync has create stamp for theme inherit ON'
);
modula_tic_assert(
	is_string( $meta_sync ) && false !== strpos( $meta_sync, "['themeInheritControls'] = true" ),
	'create stamp writes themeInheritControls true'
);

$beta_admin = file_get_contents( dirname( __DIR__ ) . '/includes/v2/admin/class-beta-gallery-admin.php' );
modula_tic_assert(
	is_string( $beta_admin ) && false !== strpos( $beta_admin, 'apply_new_beta_gallery_create_defaults' ),
	'Beta create choice paths stamp create defaults'
);

$bound = file_get_contents( dirname( __DIR__ ) . '/includes/bound-gallery/class-bound-gallery.php' );
modula_tic_assert(
	is_string( $bound ) && false !== strpos( $bound, 'apply_new_beta_gallery_create_defaults' ),
	'Bound gallery create stamps theme-inherit create default'
);

$convert = (string) $beta_admin;
modula_tic_assert(
	false === strpos(
		substr(
			$convert,
			(int) strpos( $convert, 'function convert_to_beta_gallery' ),
			800
		),
		'apply_new_beta_gallery_create_defaults'
	),
	'Convert to beta does not stamp theme-inherit create default'
);

$chrome = file_get_contents( dirname( __DIR__ ) . '/includes/v2/class-modern-gallery.php' );
modula_tic_assert(
	is_string( $chrome ) && false !== strpos( $chrome, '.modula:not(.modula--theme-inherit-controls) .modula-pagination button' ),
	'critical chrome CSS gates pagination paint behind root modifier'
);
modula_tic_assert(
	is_string( $chrome ) && false !== strpos( $chrome, '.modula:not(.modula--theme-inherit-controls) .filters button' ),
	'critical chrome CSS gates filter button paint behind root modifier'
);

if ( $failed > 0 ) {
	fwrite( STDERR, "\n{$failed} assertion(s) failed\n" );
	exit( 1 );
}

echo "\nAll assertions passed.\n";
exit( 0 );
