<?php
/**
 * CLI tests: New from preset choice on the admin New gallery editor choice.
 *
 * Seams: Beta_Gallery_Admin::normalize_preset_choice() and the
 * `modula_new_beta_gallery_created` action fired by the create-choice paths.
 *
 * php tests/test-new-gallery-preset-choice.php
 *
 * @package Modula
 */

namespace Modula\V2 {
	/**
	 * Records create-time calls in order.
	 */
	class Beta_Settings {
		public static function mark_as_beta_gallery( $post_id ) {
			$GLOBALS['modula_preset_test_calls'][] = array( 'mark_beta_gallery', $post_id );
		}

		public static function mark_as_beta_album( $post_id ) {
			$GLOBALS['modula_preset_test_calls'][] = array( 'mark_beta_album', $post_id );
		}
	}

	/**
	 * Records built-in create defaults.
	 */
	class Meta_Sync {
		public static function apply_new_beta_gallery_create_defaults( $post_id ) {
			$GLOBALS['modula_preset_test_calls'][] = array( 'create_defaults', $post_id );
		}
	}
}

namespace {
	$GLOBALS['modula_preset_failures']   = 0;
	$GLOBALS['modula_preset_test_calls'] = array();

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_preset_test_assert_same( $expected, $actual, $msg ) {
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_preset_failures'];
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	// Minimal WordPress stubs.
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

	function current_user_can( $capability, $post_id = 0 ) {
		return true;
	}

	function get_post_type( $post_id ) {
		return 'modula-gallery';
	}

	function do_action( $hook, ...$args ) {
		$GLOBALS['modula_preset_test_calls'][] = array_merge( array( $hook ), $args );
	}

	require dirname( __DIR__ ) . '/includes/v2/admin/class-beta-gallery-admin.php';

	use Modula\V2\Admin\Beta_Gallery_Admin;

	// --- normalize_preset_choice ---------------------------------------------

	$cases = array(
		array( null, 'default', 'missing arg means default' ),
		array( '', 'default', 'empty string means default' ),
		array( 'blank', 'blank', 'blank stays blank' ),
		array( '42', 42, 'numeric string becomes an int ID' ),
		array( '0', 'default', 'zero falls back to default' ),
		array( '-3', 'default', 'negative falls back to default' ),
		array( '4.5', 'default', 'decimal falls back to default' ),
		array( '42abc', 'default', 'trailing junk falls back to default' ),
		array( 'BLANK', 'default', 'blank is case-sensitive' ),
		array( array( '42' ), 'default', 'array falls back to default' ),
	);
	foreach ( $cases as $case ) {
		modula_preset_test_assert_same( $case[1], Beta_Gallery_Admin::normalize_preset_choice( $case[0] ), 'normalize: ' . $case[2] );
	}

	// --- apply_create_choice_to_post -----------------------------------------

	/**
	 * Run the listing create-choice path for one auto-draft.
	 *
	 * @param array<string, string> $get       Query args.
	 * @param int                   $post_id   Auto-draft ID (one per create).
	 * @param string                $post_type Post type.
	 * @return array<int, array<int, mixed>> Recorded calls.
	 */
	function modula_preset_test_run_create( array $get, $post_id, $post_type = 'modula-gallery' ) {
		$GLOBALS['modula_preset_test_calls'] = array();
		$_GET                                = $get;
		Beta_Gallery_Admin::apply_create_choice_to_post(
			(object) array(
				'ID'        => $post_id,
				'post_type' => $post_type,
			)
		);
		$_GET = array();
		return $GLOBALS['modula_preset_test_calls'];
	}

	/**
	 * @param array<string, string> $get     Query args.
	 * @param int                   $post_id Auto-draft ID.
	 * @return array<int, mixed>|null Last recorded call.
	 */
	function modula_preset_test_last_call( array $get, $post_id ) {
		$calls = modula_preset_test_run_create( $get, $post_id );
		return $calls ? $calls[ count( $calls ) - 1 ] : null;
	}

	$beta_args = array(
		'modula_editor' => 'beta',
		'_wpnonce'      => 'valid-modula-gallery-create-choice',
	);

	modula_preset_test_assert_same(
		array(
			array( 'mark_beta_gallery', 7 ),
			array( 'create_defaults', 7 ),
			array( 'modula_new_beta_gallery_created', 7, 'default' ),
		),
		modula_preset_test_run_create( $beta_args, 7 ),
		'create: main click fires once with default, after built-in defaults'
	);

	modula_preset_test_assert_same(
		array(),
		modula_preset_test_run_create( $beta_args, 7 ),
		'create: a second run for the same gallery neither rewrites defaults nor fires again'
	);

	modula_preset_test_assert_same(
		array( 'modula_new_beta_gallery_created', 8, 12 ),
		modula_preset_test_last_call( $beta_args + array( 'modula_preset' => '12' ), 8 ),
		'create: preset pick passes the int ID'
	);

	modula_preset_test_assert_same(
		array( 'modula_new_beta_gallery_created', 9, 'blank' ),
		modula_preset_test_last_call( $beta_args + array( 'modula_preset' => 'blank' ), 9 ),
		'create: Blank pick passes blank'
	);

	modula_preset_test_assert_same(
		array( 'modula_new_beta_gallery_created', 10, 'default' ),
		modula_preset_test_last_call( $beta_args + array( 'modula_preset' => 'evil<script>' ), 10 ),
		'create: invalid preset arg falls back to default'
	);

	modula_preset_test_assert_same(
		array(),
		modula_preset_test_run_create(
			array(
				'modula_editor' => 'classic',
				'_wpnonce'      => 'valid-modula-gallery-create-choice',
				'modula_preset' => '12',
			),
			11
		),
		'create: classic choice fires nothing'
	);

	modula_preset_test_assert_same(
		array(),
		modula_preset_test_run_create(
			array(
				'modula_editor' => 'beta',
				'modula_preset' => '12',
			),
			12
		),
		'create: no valid nonce fires nothing'
	);

	modula_preset_test_assert_same(
		array( array( 'mark_beta_album', 13 ) ),
		modula_preset_test_run_create(
			array(
				'modula_editor' => 'beta',
				'_wpnonce'      => 'valid-modula-album-create-choice',
				'modula_preset' => '12',
			),
			13,
			'modula-album'
		),
		'create: Beta album create never fires the gallery action'
	);

	if ( $GLOBALS['modula_preset_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_preset_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
