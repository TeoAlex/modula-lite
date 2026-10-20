<?php
/**
 * CLI tests: Media Library attachment query matches REST list-in-folder views.
 *
 * php wpchill-folders/tests/test-attachment-query-filter.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_query_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @return true
	 */
	function add_action() {
		return true;
	}
}

if ( ! function_exists( 'sanitize_title' ) ) {
	/**
	 * @param string $title Title.
	 * @return string
	 */
	function sanitize_title( $title ) {
		$title = strtolower( trim( $title ) );
		$title = preg_replace( '/[^a-z0-9]+/', '-', $title );
		return trim( (string) $title, '-' );
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Admin\Attachment_Query_Filter;
use WPChill\Folders\Admin\Media_Library;
use WPChill\Folders\Folders\Folder_Service;
use WPChill\Folders\Folders\In_Memory_Folder_Repository;
use WPChill\Folders\Memberships\In_Memory_Membership_Repository;
use WPChill\Folders\Memberships\Membership_Service;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Rest\Objects_Controller;

wpchill_folders_query_assert(
	class_exists( Attachment_Query_Filter::class, false ),
	'Attachment_Query_Filter is loaded'
);

if ( ! class_exists( Attachment_Query_Filter::class, false ) ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

$folder_repo     = new In_Memory_Folder_Repository();
$membership_repo = new In_Memory_Membership_Repository();
$objects         = new In_Memory_Foldable_Object_Provider(
	array(
		array( 'object_id' => 11, 'object_type' => 'attachment' ),
		array( 'object_id' => 22, 'object_type' => 'attachment' ),
		array( 'object_id' => 33, 'object_type' => 'attachment' ),
	)
);
$folder_service     = new Folder_Service( $folder_repo, $membership_repo );
$membership_service = new Membership_Service( $membership_repo, $folder_repo, $objects );
$filter             = new Attachment_Query_Filter( $membership_repo, $folder_repo );

$folder_a = $folder_service->create( array( 'name' => 'A' ) );
$folder_b = $folder_service->create( array( 'name' => 'B' ) );
$a_id     = (int) $folder_a['id'];
$b_id     = (int) $folder_b['id'];

$membership_service->assign(
	array(
		'folder_id'   => $a_id,
		'object_id'   => 11,
		'object_type' => 'attachment',
	)
);
$membership_service->assign(
	array(
		'folder_id'   => $b_id,
		'object_id'   => 22,
		'object_type' => 'attachment',
	)
);

$all = $filter->apply( array( 'post_type' => 'attachment' ), 'all' );
wpchill_folders_query_assert(
	array( 'post_type' => 'attachment' ) === $all,
	'all view leaves attachment query unrestricted'
);

$in_a = $filter->apply( array(), $a_id );
wpchill_folders_query_assert(
	isset( $in_a['post__in'] ) && array( 11 ) === array_map( 'intval', $in_a['post__in'] ),
	'folder view restricts to REST members of that media folder'
);

$empty_folder = $folder_service->create( array( 'name' => 'Empty' ) );
$empty_ids    = $filter->apply( array(), (int) $empty_folder['id'] );
wpchill_folders_query_assert(
	isset( $empty_ids['post__in'] ) && array( 0 ) === array_map( 'intval', $empty_ids['post__in'] ),
	'empty media folder query matches empty REST list (no attachments)'
);

$missing = $filter->apply( array(), 99999 );
wpchill_folders_query_assert(
	isset( $missing['post__in'] ) && array( 0 ) === array_map( 'intval', $missing['post__in'] ),
	'missing media folder query matches empty REST list'
);

$uncategorized = $filter->apply( array(), 'uncategorized' );
$excluded      = isset( $uncategorized['post__not_in'] ) ? array_map( 'intval', $uncategorized['post__not_in'] ) : array();
sort( $excluded );
wpchill_folders_query_assert(
	array( 11, 22 ) === $excluded,
	'uncategorized view excludes assigned attachments (REST Uncategorized)'
);

$intersect = $filter->apply( array( 'post__in' => array( 11, 33 ) ), $a_id );
wpchill_folders_query_assert(
	isset( $intersect['post__in'] ) && array( 11 ) === array_map( 'intval', $intersect['post__in'] ),
	'folder view intersects an existing post__in restriction'
);

$stripped = $filter->strip_folder_arg(
	array(
		'post_mime_type' => 'image',
		'wpchill_folder' => 'uncategorized',
	)
);
wpchill_folders_query_assert(
	! isset( $stripped['wpchill_folder'] ) && 'image' === $stripped['post_mime_type'],
	'wpchill_folder is removed before WP_Query sees the args'
);

Media_Library::set_query_filter( $filter );
Objects_Controller::set_service( $membership_service );

$from_stripped_core = Media_Library::folder_from_ajax_query(
	array( 'post_mime_type' => 'image' ),
	array( 'wpchill_folder' => (string) $a_id )
);
wpchill_folders_query_assert(
	(int) $from_stripped_core === $a_id,
	'ajax folder is read from the raw request after WP strips unknown query keys'
);

$ajax_applied = Media_Library::filter_ajax_query_attachments_args( array( 'post_mime_type' => 'image' ) );
wpchill_folders_query_assert(
	array( 'post_mime_type' => 'image' ) === $ajax_applied,
	'ajax filter without a request folder leaves All unrestricted'
);

$_REQUEST['query'] = array( 'wpchill_folder' => (string) $a_id );
$ajax_from_request = Media_Library::filter_ajax_query_attachments_args( array( 'post_mime_type' => 'image' ) );
wpchill_folders_query_assert(
	isset( $ajax_from_request['post__in'] ) && array( 11 ) === array_map( 'intval', $ajax_from_request['post__in'] ),
	'ajax filter applies REST members using request wpchill_folder after core key strip'
);
unset( $_REQUEST['query'] );

/**
 * REST request stub carrying only the wpchill_folder param.
 *
 * @param mixed $folder Raw param value (null when absent).
 * @return object
 */
function wpchill_folders_media_request( $folder ) {
	return new class( $folder ) {
		/** @var mixed */
		private $folder;

		/**
		 * @param mixed $folder Folder param.
		 */
		public function __construct( $folder ) {
			$this->folder = $folder;
		}

		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_param( $key ) {
			return 'wpchill_folder' === $key ? $this->folder : null;
		}
	};
}

$rest_unfiltered = Media_Library::filter_rest_attachment_query(
	array( 'post_type' => 'attachment' ),
	wpchill_folders_media_request( null )
);
wpchill_folders_query_assert(
	array( 'post_type' => 'attachment' ) === $rest_unfiltered,
	'REST media query without wpchill_folder is unchanged'
);

$rest_in_a = Media_Library::filter_rest_attachment_query(
	array( 'post_type' => 'attachment' ),
	wpchill_folders_media_request( (string) $a_id )
);
wpchill_folders_query_assert(
	isset( $rest_in_a['post__in'] ) && array( 11 ) === array_map( 'intval', $rest_in_a['post__in'] ),
	'REST media query with wpchill_folder restricts to that media folder'
);

$rest_uncategorized = Media_Library::filter_rest_attachment_query(
	array(),
	wpchill_folders_media_request( 'uncategorized' )
);
$rest_excluded      = isset( $rest_uncategorized['post__not_in'] ) ? array_map( 'intval', $rest_uncategorized['post__not_in'] ) : array();
sort( $rest_excluded );
wpchill_folders_query_assert(
	array( 11, 22 ) === $rest_excluded,
	'REST media query with uncategorized excludes assigned attachments'
);

$rest_params = Media_Library::filter_rest_attachment_collection_params( array( 'search' => array() ) );
wpchill_folders_query_assert(
	isset( $rest_params['search'], $rest_params['wpchill_folder']['type'] ) && 'string' === $rest_params['wpchill_folder']['type'],
	'REST media collection declares the wpchill_folder param'
);

$rest_list = Objects_Controller::list_objects(
	new class( $a_id ) {
		/** @var int */
		private $folder_id;

		/**
		 * @param int $folder_id Folder id.
		 */
		public function __construct( $folder_id ) {
			$this->folder_id = $folder_id;
		}

		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_param( $key ) {
			if ( 'folder' === $key ) {
				return (string) $this->folder_id;
			}
			if ( 'object_type' === $key ) {
				return 'attachment';
			}
			return null;
		}
	}
);
$rest_ids = array();
if ( is_array( $rest_list ) && isset( $rest_list['objects'] ) ) {
	foreach ( $rest_list['objects'] as $row ) {
		$rest_ids[] = (int) $row['object_id'];
	}
}
wpchill_folders_query_assert(
	array( 11 ) === $rest_ids && array( 11 ) === array_map( 'intval', $in_a['post__in'] ),
	'REST list-in-folder object ids match the Media Library folder query'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
