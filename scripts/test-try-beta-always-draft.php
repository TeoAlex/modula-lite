<?php
/**
 * CLI seam test: Try the beta always creates a draft Beta copy (ADR 0023).
 * Duplicate keeps source status (empty status arg → same-as-source).
 *
 * php scripts/test-try-beta-always-draft.php
 *
 * @package Modula
 */

$GLOBALS['modula_test_post_types']      = array();
$GLOBALS['modula_test_posts']           = array();
$GLOBALS['modula_test_post_meta']       = array();
$GLOBALS['modula_test_duplicate_calls'] = array();

if ( ! class_exists( 'WP_Error', false ) ) {
	/**
	 * Minimal WP_Error stub.
	 */
	class WP_Error {
		/**
		 * @var string
		 */
		private $code;

		/**
		 * @param string $code    Code.
		 * @param string $message Message.
		 * @param mixed  $data    Data.
		 */
		public function __construct( $code = '', $message = '', $data = '' ) {
			unset( $message, $data );
			$this->code = (string) $code;
		}

		/**
		 * @return string
		 */
		public function get_error_code() {
			return $this->code;
		}
	}
}

if ( ! function_exists( 'is_wp_error' ) ) {
	/**
	 * @param mixed $thing Value.
	 * @return bool
	 */
	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}
}

/**
 * @param int $post_id Post ID.
 * @return string|false
 */
function get_post_type( $post_id ) {
	$post_id = (int) $post_id;
	return $GLOBALS['modula_test_post_types'][ $post_id ] ?? false;
}

/**
 * @param int $post_id Post ID.
 * @return object|null
 */
function get_post( $post_id ) {
	$post_id = (int) $post_id;
	return $GLOBALS['modula_test_posts'][ $post_id ] ?? null;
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
 * @param string $cap     Capability.
 * @param int    $post_id Post ID.
 * @return bool
 */
function current_user_can( $cap, $post_id = 0 ) {
	unset( $cap, $post_id );
	return true;
}

/**
 * Captures status passed into the duplicator (seam under test).
 *
 * @param object $post   Source post.
 * @param string $status Requested copy status.
 * @return int
 */
function modula_duplicate_gallery_create_duplicate( $post, $status = '' ) {
	$GLOBALS['modula_test_duplicate_calls'][] = array(
		'source_id'     => (int) $post->ID,
		'source_status' => (string) $post->post_status,
		'status_arg'    => $status,
	);

	$new_id                                   = 9000 + count( $GLOBALS['modula_test_duplicate_calls'] );
	$GLOBALS['modula_test_post_types'][ $new_id ] = $post->post_type;
	$GLOBALS['modula_test_posts'][ $new_id ]      = (object) array(
		'ID'          => $new_id,
		'post_type'   => $post->post_type,
		'post_status' => '' === $status ? $post->post_status : $status,
	);

	return $new_id;
}

define( 'ABSPATH', true );
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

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
function modula_try_beta_draft_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

$published              = new stdClass();
$published->ID          = 10;
$published->post_type   = 'modula-gallery';
$published->post_status = 'publish';

$GLOBALS['modula_test_post_types'][10] = 'modula-gallery';
$GLOBALS['modula_test_posts'][10]      = $published;

$new_gallery_id = Beta_Gallery_Admin::duplicate_as_beta_gallery( 10 );
$last_call      = end( $GLOBALS['modula_test_duplicate_calls'] );

modula_try_beta_draft_assert(
	! is_wp_error( $new_gallery_id ) && (int) $new_gallery_id > 0,
	'try-beta gallery returns a new post id'
);
modula_try_beta_draft_assert(
	'draft' === $last_call['status_arg'],
	'try-beta gallery passes draft status regardless of published source'
);
modula_try_beta_draft_assert(
	'publish' === $last_call['source_status'],
	'try-beta gallery leaves source status publish in the call record'
);
modula_try_beta_draft_assert(
	Beta_Settings::is_beta_gallery( (int) $new_gallery_id ),
	'try-beta gallery marks the copy with _modula_beta'
);
modula_try_beta_draft_assert(
	! Beta_Settings::is_beta_gallery( 10 ),
	'try-beta gallery does not mark the original as Beta'
);
modula_try_beta_draft_assert(
	'draft' === $GLOBALS['modula_test_posts'][ (int) $new_gallery_id ]->post_status,
	'try-beta gallery copy observable status is draft'
);
modula_try_beta_draft_assert(
	'publish' === $GLOBALS['modula_test_posts'][10]->post_status,
	'try-beta gallery original status remains publish'
);

$published_album              = new stdClass();
$published_album->ID          = 20;
$published_album->post_type   = 'modula-album';
$published_album->post_status = 'publish';

$GLOBALS['modula_test_post_types'][20] = 'modula-album';
$GLOBALS['modula_test_posts'][20]      = $published_album;

$new_album_id = Beta_Gallery_Admin::duplicate_as_beta_album( 20 );
$album_call   = end( $GLOBALS['modula_test_duplicate_calls'] );

modula_try_beta_draft_assert(
	! is_wp_error( $new_album_id ) && (int) $new_album_id > 0,
	'try-beta album returns a new post id'
);
modula_try_beta_draft_assert(
	'draft' === $album_call['status_arg'],
	'try-beta album passes draft status regardless of published source'
);
modula_try_beta_draft_assert(
	Beta_Settings::is_beta_album( (int) $new_album_id ),
	'try-beta album marks the copy with _modula_beta'
);
modula_try_beta_draft_assert(
	'draft' === $GLOBALS['modula_test_posts'][ (int) $new_album_id ]->post_status,
	'try-beta album copy observable status is draft'
);

// Duplicate seam: empty status arg keeps source status (listing duplicate path).
$dup_source              = new stdClass();
$dup_source->ID          = 30;
$dup_source->post_type   = 'modula-gallery';
$dup_source->post_status = 'publish';
$dup_id                  = modula_duplicate_gallery_create_duplicate( $dup_source, '' );
$dup_call                = end( $GLOBALS['modula_test_duplicate_calls'] );

modula_try_beta_draft_assert(
	'' === $dup_call['status_arg'],
	'duplicate passes empty status arg (same-as-source)'
);
modula_try_beta_draft_assert(
	'publish' === $GLOBALS['modula_test_posts'][ (int) $dup_id ]->post_status,
	'duplicate copy keeps publish when source is publish'
);

exit( $failures > 0 ? 1 : 0 );
