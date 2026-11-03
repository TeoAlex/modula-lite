<?php
/**
 * CLI tests: the editor choice dialog on a bare Add New Gallery / Add New Album.
 *
 * Seams: Beta_Gallery_Admin::is_awaiting_editor_choice() and render_create_modal().
 * An album post-new that awaits the choice must render the dialog (album-editor-1to1
 * ticket 36); with the Albums editor takeover forced off it stays the classic screen.
 *
 * php tests/test-create-choice-modal-gate.php
 *
 * @package Modula
 */

namespace Modula\V2 {
	/**
	 * No post is Beta yet on a bare post-new.
	 */
	class Beta_Settings {
		public static function current_gallery_id() {
			return 0;
		}

		public static function current_album_id() {
			return 0;
		}

		public static function is_beta_gallery( $post_id ) {
			return false;
		}

		public static function is_beta_album( $post_id ) {
			return false;
		}
	}
}

namespace Modula_Pro\Extensions\Albums\V2\Admin {
	/**
	 * Pro's takeover rule, switched per case.
	 */
	class Album_Takeover_Admin {
		/** @var bool */
		public static $available = true;

		public static function is_takeover_ui_available() {
			return self::$available;
		}
	}
}

namespace {
	$GLOBALS['modula_modal_gate_failures'] = 0;
	$GLOBALS['modula_modal_gate_screen']   = null;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_modal_gate_assert_same( $expected, $actual, $msg ) {
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_modal_gate_failures'];
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	// Minimal WordPress stubs.
	function get_current_screen() {
		return $GLOBALS['modula_modal_gate_screen'];
	}

	function wp_unslash( $value ) {
		return $value;
	}

	function sanitize_key( $key ) {
		return is_string( $key ) ? strtolower( preg_replace( '/[^a-z0-9_\-]/i', '', $key ) ) : '';
	}

	function sanitize_text_field( $value ) {
		return is_string( $value ) ? trim( $value ) : '';
	}

	function wp_verify_nonce( $nonce, $action ) {
		return 'valid-' . $action === $nonce;
	}

	function __( $text, $domain ) {
		return $text;
	}

	function esc_html( $text ) {
		return $text;
	}

	function esc_html_e( $text, $domain ) {
		echo $text; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- test stub.
	}

	function esc_attr_e( $text, $domain ) {
		echo $text; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- test stub.
	}

	require dirname( __DIR__ ) . '/includes/v2/admin/class-beta-gallery-admin.php';

	use Modula\V2\Admin\Beta_Gallery_Admin;
	use Modula_Pro\Extensions\Albums\V2\Admin\Album_Takeover_Admin;

	/**
	 * Render one admin screen.
	 *
	 * @param string                $post_type Screen post type.
	 * @param string                $base      Screen base (`post`, `edit`).
	 * @param string                $action    Screen action (`add` on post-new).
	 * @param array<string, string> $get       Query args.
	 * @return array{awaiting: bool, modal: string} Awaiting state and the footer markup.
	 */
	function modula_modal_gate_render( $post_type, $base = 'post', $action = 'add', array $get = array() ) {
		$GLOBALS['modula_modal_gate_screen'] = (object) array(
			'post_type' => $post_type,
			'base'      => $base,
			'action'    => $action,
		);
		$_GET                                = $get;
		$awaiting                            = Beta_Gallery_Admin::is_awaiting_editor_choice();
		ob_start();
		Beta_Gallery_Admin::render_create_modal();
		$modal = (string) ob_get_clean();
		$_GET  = array();
		return array(
			'awaiting' => $awaiting,
			'modal'    => $modal,
		);
	}

	/**
	 * @param string $markup Footer markup.
	 * @return bool Whether the editor choice dialog is in it.
	 */
	function modula_modal_gate_has_dialog( $markup ) {
		return false !== strpos( $markup, 'id="modula-beta-create-modal"' );
	}

	// --- Add New Gallery ------------------------------------------------------

	$gallery_new = modula_modal_gate_render( 'modula-gallery' );
	modula_modal_gate_assert_same( true, $gallery_new['awaiting'], 'bare gallery post-new awaits the choice' );
	modula_modal_gate_assert_same( true, modula_modal_gate_has_dialog( $gallery_new['modal'] ), 'bare gallery post-new renders the dialog' );
	modula_modal_gate_assert_same( true, false !== strpos( $gallery_new['modal'], 'modern gallery experience' ), 'gallery dialog keeps the gallery copy' );

	$gallery_list = modula_modal_gate_render( 'modula-gallery', 'edit', '' );
	modula_modal_gate_assert_same( true, modula_modal_gate_has_dialog( $gallery_list['modal'] ), 'gallery listing still renders the dialog for its create links' );

	// --- Add New Album ----------------------------------------------------------

	Album_Takeover_Admin::$available = true;

	$album_new = modula_modal_gate_render( 'modula-album' );
	modula_modal_gate_assert_same( true, $album_new['awaiting'], 'bare album post-new awaits the choice' );
	modula_modal_gate_assert_same( true, modula_modal_gate_has_dialog( $album_new['modal'] ), 'bare album post-new renders the dialog' );
	modula_modal_gate_assert_same( true, false !== strpos( $album_new['modal'], 'modern album experience' ), 'album dialog speaks of albums' );

	$album_classic = modula_modal_gate_render(
		'modula-album',
		'post',
		'add',
		array(
			'modula_editor' => 'classic',
			'_wpnonce'      => 'valid-modula-album-create-choice',
		)
	);
	modula_modal_gate_assert_same( false, $album_classic['awaiting'], 'album post-new with the classic choice does not await' );
	modula_modal_gate_assert_same( false, modula_modal_gate_has_dialog( $album_classic['modal'] ), 'album post-new with the classic choice has no dialog' );

	$album_edit = modula_modal_gate_render( 'modula-album', 'post', '' );
	modula_modal_gate_assert_same( false, modula_modal_gate_has_dialog( $album_edit['modal'] ), 'album edit screen has no dialog' );

	Album_Takeover_Admin::$available = false;

	$album_off = modula_modal_gate_render( 'modula-album' );
	modula_modal_gate_assert_same( false, $album_off['awaiting'], 'force-OFF: bare album post-new does not await' );
	modula_modal_gate_assert_same( false, modula_modal_gate_has_dialog( $album_off['modal'] ), 'force-OFF: bare album post-new has no dialog' );

	if ( $GLOBALS['modula_modal_gate_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_modal_gate_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
