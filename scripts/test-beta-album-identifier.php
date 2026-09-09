<?php
/**
 * CLI seam test for Beta gallery vs Beta album identifier (stubbed WordPress).
 *
 * php scripts/test-beta-album-identifier.php
 *
 * @package Modula
 */

$GLOBALS['modula_test_post_types'] = array();
$GLOBALS['modula_test_post_meta']  = array();

/**
 * @param int $post_id Post ID.
 * @return string|false
 */
function get_post_type( $post_id ) {
	$post_id = (int) $post_id;
	return $GLOBALS['modula_test_post_types'][ $post_id ] ?? false;
}

/**
 * @param int    $post_id Post ID.
 * @param string $key     Meta key.
 * @param bool   $single  Single.
 * @return mixed
 */
function get_post_meta( $post_id, $key, $single = false ) {
	$post_id = (int) $post_id;
	$value   = $GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] ?? '';
	return $single ? $value : array( $value );
}

/**
 * @param int    $post_id Post ID.
 * @param string $key     Meta key.
 * @param mixed  $value   Value.
 * @return bool
 */
function update_post_meta( $post_id, $key, $value ) {
	$post_id = (int) $post_id;
	if ( ! isset( $GLOBALS['modula_test_post_meta'][ $post_id ] ) ) {
		$GLOBALS['modula_test_post_meta'][ $post_id ] = array();
	}
	$GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] = $value;
	return true;
}

/**
 * @param mixed $value Value.
 * @return int
 */
function absint( $value ) {
	return abs( (int) $value );
}

define( 'ABSPATH', true );

require dirname( __DIR__ ) . '/includes/v2/class-beta-settings.php';

use Modula\V2\Beta_Settings;

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_beta_album_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$GLOBALS['modula_test_post_types'][10] = 'modula-gallery';
$GLOBALS['modula_test_post_types'][20] = 'modula-album';
$GLOBALS['modula_test_post_types'][30] = 'post';

Beta_Settings::mark_as_beta_gallery( 10 );
Beta_Settings::mark_as_beta_album( 20 );
Beta_Settings::mark_as_beta_album( 10 ); // wrong CPT — no-op
Beta_Settings::mark_as_beta_gallery( 20 ); // wrong CPT — no-op

modula_beta_album_assert( Beta_Settings::is_beta_gallery( 10 ), 'gallery with meta is Beta gallery' );
modula_beta_album_assert( ! Beta_Settings::is_beta_album( 10 ), 'gallery is never Beta album' );
modula_beta_album_assert( Beta_Settings::is_beta_album( 20 ), 'album with meta is Beta album' );
modula_beta_album_assert( ! Beta_Settings::is_beta_gallery( 20 ), 'album is never Beta gallery' );
modula_beta_album_assert( ! Beta_Settings::is_beta_album( 30 ), 'other CPT is not Beta album' );
modula_beta_album_assert( ! Beta_Settings::is_beta_gallery( 0 ), 'zero id is not Beta gallery' );
modula_beta_album_assert( ! Beta_Settings::filter_modern_shortcode( true, 20 ), 'modern shortcode stays false for albums' );
modula_beta_album_assert( Beta_Settings::filter_settings_editor( false, 20 ), 'settings editor filter true for Beta album' );
modula_beta_album_assert( Beta_Settings::filter_settings_editor( false, 10 ), 'settings editor filter true for Beta gallery' );
modula_beta_album_assert( ! Beta_Settings::filter_settings_editor( true, 0 ), 'settings editor filter false without post id' );

Beta_Settings::mark_classic_editor_preference( 20 );
modula_beta_album_assert( Beta_Settings::has_classic_editor_preference( 20 ), 'classic preference works on albums' );

exit( $failures > 0 ? 1 : 0 );
