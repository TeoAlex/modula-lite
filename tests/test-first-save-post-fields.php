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

namespace Modula\V2 {
	/**
	 * Stub: ensure_persistable() seeds default settings after a promotion.
	 */
	class Meta_Sync {
		/**
		 * @param int $post_id Gallery post ID.
		 * @return void
		 */
		public static function ensure_default_settings( $post_id ) {
		}
	}
}

namespace {
	$GLOBALS['modula_first_save_failures'] = 0;
	$GLOBALS['modula_first_save_posts']    = array();
	$GLOBALS['modula_first_save_can']      = true;
	$GLOBALS['modula_first_save_filter']   = null;
	$GLOBALS['modula_first_save_updates']  = array();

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

	function get_post_type( $post_id ) {
		return isset( $GLOBALS['modula_first_save_posts'][ $post_id ] ) ? 'modula-gallery' : false;
	}

	function is_wp_error( $value ) {
		return false;
	}

	function wp_update_post( $postarr, $wp_error = false ) {
		$GLOBALS['modula_first_save_updates'][] = $postarr;
		return $postarr['ID'];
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

	/**
	 * Title and status ensure_persistable() stores when it promotes the post.
	 *
	 * @param int    $id             Post ID.
	 * @param string $title_fallback Title fallback passed by the v2 write.
	 * @return array{title: mixed, status: mixed}|null Null when nothing was written.
	 */
	function modula_first_save_promotion( $id, $title_fallback = '' ) {
		$GLOBALS['modula_first_save_updates'] = array();
		\Modula\V2\Gallery_Post::ensure_persistable( $id, $title_fallback );
		if ( array() === $GLOBALS['modula_first_save_updates'] ) {
			return null;
		}
		$update = $GLOBALS['modula_first_save_updates'][0];
		return array(
			'title'  => $update['post_title'],
			'status' => $update['post_status'],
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

	// One promotion rule: what the first save shows is what a v2 write promotes to.
	foreach ( array( 12, 13, 14 ) as $modula_first_save_id ) {
		foreach ( array( true, false ) as $modula_first_save_can_publish ) {
			$GLOBALS['modula_first_save_can'] = $modula_first_save_can_publish;
			modula_first_save_assert_same(
				Gallery_Post::first_save_post_fields( $modula_first_save_id ),
				modula_first_save_promotion( $modula_first_save_id ),
				"gallery {$modula_first_save_id} (can publish: " . ( $modula_first_save_can_publish ? 'yes' : 'no' ) . ') is promoted to what its first save shows'
			);
		}
	}
	$GLOBALS['modula_first_save_can'] = true;

	$GLOBALS['modula_first_save_filter'] = function () {
		return 'pending';
	};
	modula_first_save_assert_same( 'pending', modula_first_save_promotion( 12 )['status'], 'promotion applies the auto-promote status filter' );
	$GLOBALS['modula_first_save_filter'] = function () {
		return false;
	};
	modula_first_save_assert_same( 'draft', modula_first_save_promotion( 12 )['status'], 'promotion stores Draft for a non-string filtered status (what wp_update_post made of it)' );
	modula_first_save_assert_same( 'draft', Gallery_Post::first_save_post_fields( 12 )['status'], 'the first save shows Draft for a non-string filtered status' );
	$GLOBALS['modula_first_save_filter'] = function () {
		return '';
	};
	modula_first_save_assert_same( 'draft', modula_first_save_promotion( 12 )['status'], 'promotion stores Draft for an empty filtered status' );
	modula_first_save_assert_same( 'draft', Gallery_Post::first_save_post_fields( 12 )['status'], 'the first save shows Draft for an empty filtered status' );
	$GLOBALS['modula_first_save_filter'] = null;

	modula_first_save_assert_same( 'Trip', modula_first_save_promotion( 12, '  Trip  ' )['title'], 'promotion uses the trimmed title fallback for a placeholder title' );
	modula_first_save_assert_same( 'Gallery #12', modula_first_save_promotion( 12, '   ' )['title'], 'a blank title fallback gives the numbered title' );
	modula_first_save_assert_same( 'Holidays', modula_first_save_promotion( 14, 'Trip' )['title'], 'a real title wins over the title fallback' );
	modula_first_save_assert_same( null, modula_first_save_promotion( 15 ), 'a saved gallery is not promoted' );

	if ( $GLOBALS['modula_first_save_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_first_save_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll first-save post field tests passed.\n";
}
