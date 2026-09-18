<?php
/**
 * CLI seam test: frontend Edit gallery link resolves classic/modern gallery_id.
 *
 * php scripts/test-modula-edit-gallery.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_edit_gallery_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

if ( ! function_exists( 'get_option' ) ) {
	/**
	 * @param string $option  Option.
	 * @param mixed  $default Default.
	 * @return mixed
	 */
	function get_option( $option, $default = false ) {
		unset( $option );
		return $default;
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		unset( $hook );
		return $value;
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function __( $text, $domain = '' ) {
		unset( $domain );
		return (string) $text;
	}
}

$GLOBALS['modula_edit_gallery_last_post_id'] = null;

if ( ! function_exists( 'edit_post_link' ) ) {
	/**
	 * @param string $text   Link text.
	 * @param string $before Before.
	 * @param string $after  After.
	 * @param int    $id     Post id.
	 * @param string $class  Class.
	 * @return void
	 */
	function edit_post_link( $text = null, $before = '', $after = '', $id = 0, $class = 'post-edit-link' ) {
		unset( $text, $before, $after, $class );
		$GLOBALS['modula_edit_gallery_last_post_id'] = (int) $id;
	}
}

require_once dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';
require_once dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';

/**
 * @param string $gallery_id Settings gallery_id.
 * @return int|null Post id passed to edit_post_link, or null if not called.
 */
function modula_edit_gallery_capture_post_id( $gallery_id ) {
	$GLOBALS['modula_edit_gallery_last_post_id'] = null;
	set_error_handler(
		static function ( $errno, $errstr ) {
			if ( E_WARNING === $errno || E_NOTICE === $errno || E_USER_WARNING === $errno || E_USER_NOTICE === $errno ) {
				throw new ErrorException( $errstr, 0, $errno );
			}
			return false;
		}
	);
	try {
		modula_edit_gallery( array( 'gallery_id' => $gallery_id ) );
	} finally {
		restore_error_handler();
	}
	return $GLOBALS['modula_edit_gallery_last_post_id'];
}

try {
	$post_id = modula_edit_gallery_capture_post_id( 'jtg-42' );
	modula_edit_gallery_assert( 42 === $post_id, 'classic jtg- gallery_id resolves Edit link post id' );
} catch ( Throwable $e ) {
	++$failed;
	echo 'FAIL  classic jtg- gallery_id resolves Edit link post id (' . $e->getMessage() . ")\n";
}

try {
	$post_id = modula_edit_gallery_capture_post_id( 'modula-42' );
	modula_edit_gallery_assert( 42 === $post_id, 'modern modula- gallery_id resolves Edit link post id' );
} catch ( Throwable $e ) {
	++$failed;
	echo 'FAIL  modern modula- gallery_id resolves Edit link post id (' . $e->getMessage() . ")\n";
}

try {
	$post_id = modula_edit_gallery_capture_post_id( '42' );
	modula_edit_gallery_assert( 42 === $post_id, 'bare numeric gallery_id resolves Edit link post id' );
} catch ( Throwable $e ) {
	++$failed;
	echo 'FAIL  bare numeric gallery_id resolves Edit link post id (' . $e->getMessage() . ")\n";
}

if ( $failed > 0 ) {
	echo "\n{$failed} assertion(s) failed\n";
	exit( 1 );
}

echo "\nAll assertions passed\n";
exit( 0 );
