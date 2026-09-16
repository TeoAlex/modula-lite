<?php
/**
 * CLI seam test: visitor shortcode unpublished vs not-found copy.
 *
 * php scripts/test-visitor-unpublished-gallery-message.php
 *
 * @package Modula
 */

if ( ! class_exists( 'WP_Post' ) ) {
	/**
	 * Minimal WP_Post stub for helper tests.
	 */
	class WP_Post {
		/** @var int */
		public $ID = 0;
		/** @var string */
		public $post_type = '';
		/** @var string */
		public $post_status = '';
	}
}

$GLOBALS['modula_test_can_read_post'] = false;

if ( ! function_exists( 'get_post' ) ) {
	/**
	 * @param mixed $post Post or ID.
	 * @return WP_Post|null
	 */
	function get_post( $post ) {
		if ( $post instanceof WP_Post ) {
			return $post;
		}
		return null;
	}
}

if ( ! function_exists( 'current_user_can' ) ) {
	/**
	 * @param string $capability Capability.
	 * @param mixed  $args       Optional object id.
	 * @return bool
	 */
	function current_user_can( $capability, $args = null ) {
		unset( $capability, $args );
		return ! empty( $GLOBALS['modula_test_can_read_post'] );
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function esc_html__( $text, $domain = '' ) {
		unset( $domain );
		return (string) $text;
	}
}

require_once dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_visitor_msg_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

/**
 * @param string $status Post status.
 * @return WP_Post
 */
function modula_visitor_msg_gallery( $status ) {
	$post              = new WP_Post();
	$post->ID          = 42;
	$post->post_type   = 'modula-gallery';
	$post->post_status = $status;
	return $post;
}

$GLOBALS['modula_test_can_read_post'] = false;

modula_visitor_msg_assert(
	'Gallery not found.' === Modula_Helper::visitor_shortcode_unavailable_message( null ),
	'missing gallery uses not-found message'
);

$wrong_type              = new WP_Post();
$wrong_type->ID          = 7;
$wrong_type->post_type   = 'post';
$wrong_type->post_status = 'publish';
modula_visitor_msg_assert(
	'Gallery not found.' === Modula_Helper::visitor_shortcode_unavailable_message( $wrong_type ),
	'wrong post type uses not-found message'
);

$draft_msg = Modula_Helper::visitor_shortcode_unavailable_message( modula_visitor_msg_gallery( 'draft' ) );
modula_visitor_msg_assert(
	'This gallery is not published.' === $draft_msg,
	'draft without read_post uses unpublished message'
);
modula_visitor_msg_assert(
	false === strpos( $draft_msg, 'not found' ),
	'draft unpublished message is not not-found copy'
);

$private_msg = Modula_Helper::visitor_shortcode_unavailable_message( modula_visitor_msg_gallery( 'private' ) );
modula_visitor_msg_assert(
	'This gallery is not published.' === $private_msg,
	'private without read_post uses unpublished message'
);

$GLOBALS['modula_test_can_read_post'] = true;
modula_visitor_msg_assert(
	true === Modula_Helper::is_visitor_readable_gallery( modula_visitor_msg_gallery( 'draft' ) ),
	'user with read_post can still read draft gallery'
);

$GLOBALS['modula_test_can_read_post'] = false;
modula_visitor_msg_assert(
	'This gallery is not published.' === Modula_Helper::visitor_unpublished_gallery_message(),
	'shared unpublished message helper returns expected copy'
);

if ( $failed > 0 ) {
	fwrite( STDERR, "\n{$failed} assertion(s) failed\n" );
	exit( 1 );
}

echo "\nAll assertions passed\n";
exit( 0 );
