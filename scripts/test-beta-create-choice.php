<?php
/**
 * CLI seam test: New gallery editor choice must mark the auto-draft as Beta
 * even when current_screen fires before the post exists (WordPress 7.1).
 * Album create awaiting-editor-choice must follow Albums editor takeover availability.
 *
 * php scripts/test-beta-create-choice.php
 *
 * @package Modula
 */

$GLOBALS['modula_test_post_types'] = array();
$GLOBALS['modula_test_post_meta']  = array();
$GLOBALS['modula_test_filters']    = array();
$GLOBALS['modula_test_screen']     = null;
$GLOBALS['post']                   = null;

/**
 * @param int $post_id Post ID.
 * @return string|false
 */
function get_post_type( $post_id ) {
	if ( is_object( $post_id ) && isset( $post_id->ID ) ) {
		$post_id = $post_id->ID;
	}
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

/**
 * @return \WP_Screen|null
 */
function get_current_screen() {
	return $GLOBALS['modula_test_screen'] ?? null;
}

/**
 * @param string $hook  Hook.
 * @param mixed  $value Default value.
 * @return mixed
 */
function apply_filters( $hook, $value, ...$unused ) {
	unset( $unused );
	$filters = $GLOBALS['modula_test_filters'] ?? array();
	if ( array_key_exists( $hook, $filters ) ) {
		return $filters[ $hook ];
	}
	return $value;
}

/**
 * @param string $post_type CPT.
 * @return \WP_Screen
 */
function modula_beta_create_choice_set_screen( $post_type ) {
	$screen                        = new WP_Screen();
	$screen->base                  = 'post';
	$screen->action                = 'add';
	$screen->post_type             = $post_type;
	$GLOBALS['modula_test_screen'] = $screen;
	return $screen;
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

$GLOBALS['modula_test_post_types'][60] = 'modula-album';
$album_create                          = new stdClass();
$album_create->ID                      = 60;
$album_create->post_type               = 'modula-album';

$_GET                           = array();
$GLOBALS['modula_test_filters'] = array();
$GLOBALS['post']                = $album_create;
modula_beta_create_choice_set_screen( 'modula-album' );
modula_beta_create_choice_assert(
	! Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'album post-new without create-choice args does not await when takeover is force-OFF'
);
modula_beta_create_choice_assert(
	false === strpos( Beta_Gallery_Admin::filter_body_class( '' ), 'modula-awaiting-editor-choice' ),
	'album post-new without create-choice args does not add awaiting body class when takeover is force-OFF'
);

$GLOBALS['modula_test_filters'] = array(
	'modula_enable_modern_settings_editor' => true,
	'modula_album_takeover_ui'             => false,
);
modula_beta_create_choice_assert(
	! Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'album post-new does not await when only modern settings editor is on'
);

$GLOBALS['modula_test_filters'] = array(
	'modula_enable_modern_settings_editor' => false,
	'modula_album_takeover_ui'             => true,
);
modula_beta_create_choice_assert(
	! Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'album post-new does not await when only album takeover UI is on'
);

$GLOBALS['modula_test_filters'] = array(
	'modula_enable_modern_settings_editor' => true,
	'modula_album_takeover_ui'             => true,
);
modula_beta_create_choice_assert(
	Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'album post-new without create-choice args awaits when takeover is available'
);

$_GET = array(
	Beta_Gallery_Admin::QUERY_ARG => 'classic',
	'_wpnonce'                    => 'valid-nonce',
);
modula_beta_create_choice_assert(
	! Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'album post-new with classic create-choice args does not await when takeover is available'
);

$_GET                           = array();
$GLOBALS['modula_test_filters'] = array();
$GLOBALS['post']                = null;
modula_beta_create_choice_set_screen( 'modula-gallery' );
modula_beta_create_choice_assert(
	Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'gallery post-new without create-choice args still awaits editor choice'
);
modula_beta_create_choice_assert(
	false !== strpos( Beta_Gallery_Admin::filter_body_class( '' ), 'modula-awaiting-editor-choice' ),
	'gallery post-new without create-choice args still adds awaiting body class'
);

$GLOBALS['modula_test_filters'] = array(
	'modula_enable_modern_settings_editor' => true,
	'modula_album_takeover_ui'             => true,
);
modula_beta_create_choice_assert(
	Beta_Gallery_Admin::is_awaiting_editor_choice(),
	'gallery post-new without create-choice args still awaits when album takeover is available'
);

exit( $failures > 0 ? 1 : 0 );
