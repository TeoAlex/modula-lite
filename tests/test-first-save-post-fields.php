<?php
/**
 * CLI tests: the title and status a new gallery's first editor save stores
 * (explicit-save ticket 06). Seam: Gallery_Post::first_save_post_fields(),
 * which must match what ensure_persistable() promotes an auto-draft to.
 *
 * php tests/test-first-save-post-fields.php
 *
 * @package Modula
 */

namespace {
	$GLOBALS['modula_first_save_failures'] = 0;
	$GLOBALS['modula_first_save_posts']    = array();
	$GLOBALS['modula_first_save_can']      = true;
	$GLOBALS['modula_first_save_filter']   = null;

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_first_save_assert_same( $expected, $actual, $msg ) {
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_first_save_failures'];
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	// Minimal WordPress stubs.
	function absint( $value ) {
		return abs( (int) $value );
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function get_post( $post_id ) {
		return isset( $GLOBALS['modula_first_save_posts'][ $post_id ] ) ? $GLOBALS['modula_first_save_posts'][ $post_id ] : null;
	}

	function current_user_can( $capability, $post_id = 0 ) {
		return 'publish_post' === $capability ? $GLOBALS['modula_first_save_can'] : true;
	}

	function apply_filters( $hook, $value, ...$args ) {
		if ( 'modula_gallery_auto_promote_status' === $hook && is_callable( $GLOBALS['modula_first_save_filter'] ) ) {
			return call_user_func( $GLOBALS['modula_first_save_filter'], $value, ...$args );
		}
		return $value;
	}

	/**
	 * @param int    $id     Post ID.
	 * @param string $status Post status.
	 * @param string $title  Post title.
	 * @return void
	 */
	function modula_first_save_post( $id, $status, $title ) {
		$GLOBALS['modula_first_save_posts'][ $id ] = (object) array(
			'ID'          => $id,
			'post_status' => $status,
			'post_title'  => $title,
		);
	}

	require_once dirname( __DIR__ ) . '/includes/v2/class-gallery-post.php';

	use Modula\V2\Gallery_Post;

	modula_first_save_post( 12, 'auto-draft', 'Auto Draft' );
	modula_first_save_assert_same(
		array(
			'title'  => 'Gallery #12',
			'status' => 'publish',
		),
		Gallery_Post::first_save_post_fields( 12 ),
		'a new gallery with the placeholder title is stored as Published with the fallback title'
	);

	modula_first_save_post( 13, 'auto-draft', '' );
	modula_first_save_assert_same( 'Gallery #13', Gallery_Post::first_save_post_fields( 13 )['title'], 'an empty title gets the fallback title' );

	modula_first_save_post( 14, 'auto-draft', 'Holidays' );
	modula_first_save_assert_same( 'Holidays', Gallery_Post::first_save_post_fields( 14 )['title'], 'a real title is kept' );

	$GLOBALS['modula_first_save_can'] = false;
	modula_first_save_assert_same( 'draft', Gallery_Post::first_save_post_fields( 12 )['status'], 'a user who cannot publish gets Draft' );
	$GLOBALS['modula_first_save_can'] = true;

	$GLOBALS['modula_first_save_filter'] = function ( $status, $post_id ) {
		return 12 === $post_id ? 'private' : $status;
	};
	modula_first_save_assert_same( 'private', Gallery_Post::first_save_post_fields( 12 )['status'], 'the auto-promote status filter applies, as on promotion' );
	$GLOBALS['modula_first_save_filter'] = null;

	modula_first_save_post( 15, 'draft', 'Saved' );
	modula_first_save_assert_same( null, Gallery_Post::first_save_post_fields( 15 ), 'a saved gallery has no first save' );
	modula_first_save_assert_same( null, Gallery_Post::first_save_post_fields( 99 ), 'a missing post has no first save' );

	if ( $GLOBALS['modula_first_save_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_first_save_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll first-save post field tests passed.\n";
}
