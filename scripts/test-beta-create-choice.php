<?php
/**
 * CLI seam test: New gallery editor choice must mark the auto-draft as Beta
 * even when current_screen fires before the post exists (WordPress 7.1).
 *
 * php scripts/test-beta-create-choice.php
 *
 * @package Modula
 */

$GLOBALS['modula_test_post_types'] = array();
$GLOBALS['modula_test_post_meta']  = array();
$GLOBALS['post']                   = null;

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

/**
 * @param mixed $value Value.
 * @return mixed
 */
function wp_unslash( $value ) {
	return $value;
}

/**
 * @param mixed $value Value.
 * @return string
 */
function sanitize_text_field( $value ) {
	return is_string( $value ) ? $value : '';
}

/**
 * @param mixed $value Value.
 * @return string
 */
function sanitize_key( $value ) {
	return strtolower( preg_replace( '/[^a-z0-9_\-]/', '', (string) $value ) );
}

/**
 * @param string $nonce  Nonce.
 * @param string $action Action.
 * @return bool
 */
function wp_verify_nonce( $nonce, $action ) {
	return 'valid-nonce' === $nonce && (
		'modula-gallery-create-choice' === $action
		|| 'modula-album-create-choice' === $action
	);
}

/**
 * @param string $cap     Capability.
 * @param int    $post_id Post ID.
 * @return bool
 */
function current_user_can( $cap, $post_id = 0 ) {
	unset( $cap, $post_id );
	return true;
}

if ( ! class_exists( 'WP_Screen', false ) ) {
	/**
	 * Minimal WP_Screen stub.
	 */
	class WP_Screen {
		/**
		 * @var string
		 */
		public $base = '';

		/**
		 * @var string
		 */
		public $action = '';

		/**
		 * @var string
		 */
		public $post_type = '';
	}
}

define( 'ABSPATH', true );

require dirname( __DIR__ ) . '/includes/v2/class-beta-settings.php';
require dirname( __DIR__ ) . '/includes/v2/admin/class-beta-gallery-admin.php';

use Modula\V2\Admin\Beta_Gallery_Admin;
use Modula\V2\Beta_Settings;

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_beta_create_choice_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$GLOBALS['modula_test_post_types'][42] = 'modula-gallery';
$GLOBALS['modula_test_post_types'][43] = 'modula-album';

$_GET = array(
	Beta_Gallery_Admin::QUERY_ARG => 'beta',
	'_wpnonce'                    => 'valid-nonce',
);

$screen            = new WP_Screen();
$screen->base      = 'post';
$screen->action    = 'add';
$screen->post_type = 'modula-gallery';

$GLOBALS['post'] = null;
Beta_Gallery_Admin::apply_create_choice( $screen );
modula_beta_create_choice_assert(
	! Beta_Settings::is_beta_gallery( 42 ),
	'current_screen before auto-draft does not mark Beta (WordPress 7.1 order)'
);

$draft            = new stdClass();
$draft->ID        = 42;
$draft->post_type = 'modula-gallery';
Beta_Gallery_Admin::apply_create_choice_on_insert( 42, $draft, false );
modula_beta_create_choice_assert(
	Beta_Settings::is_beta_gallery( 42 ),
	'insert of gallery auto-draft with beta choice marks Beta gallery'
);

$_GET             = array(
	Beta_Gallery_Admin::QUERY_ARG => 'beta',
	'_wpnonce'                    => 'valid-nonce',
);
$album            = new stdClass();
$album->ID        = 43;
$album->post_type = 'modula-album';
Beta_Gallery_Admin::apply_create_choice_on_insert( 43, $album, false );
modula_beta_create_choice_assert(
	Beta_Settings::is_beta_album( 43 ),
	'insert of album auto-draft with beta choice marks Beta album'
);

$_GET                                  = array(
	Beta_Gallery_Admin::QUERY_ARG => 'classic',
	'_wpnonce'                    => 'valid-nonce',
);
$classic                               = new stdClass();
$classic->ID                           = 50;
$classic->post_type                    = 'modula-gallery';
$GLOBALS['modula_test_post_types'][50] = 'modula-gallery';
Beta_Gallery_Admin::apply_create_choice_on_insert( 50, $classic, false );
modula_beta_create_choice_assert(
	! Beta_Settings::is_beta_gallery( 50 ),
	'classic choice does not mark Beta gallery'
);

exit( $failures > 0 ? 1 : 0 );
