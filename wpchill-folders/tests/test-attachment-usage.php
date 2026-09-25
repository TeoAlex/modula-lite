<?php
/**
 * CLI tests: Attachment usage index + trash guard.
 *
 * php wpchill-folders/tests/test-attachment-usage.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_usage_assert( $ok, $msg ) {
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

if ( ! function_exists( 'add_filter' ) ) {
	/**
	 * @return true
	 */
	function add_filter() {
		return true;
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Usage\In_Memory_Usage_Repository;
use WPChill\Folders\Usage\Usage_Service;

$repo    = new In_Memory_Usage_Repository();
$service = new Usage_Service( $repo );

$content = 'Hello <!-- wp:image {"id":42} -->'
	. '<figure><img src="http://example.test/wp-content/uploads/2026/09/a.jpg" class="wp-image-42" /></figure>'
	. '<!-- /wp:image --> and <img data-id="99" class="alignnone size-full wp-image-99" />';

$ids = $service->extract_attachment_ids_from_content( $content );
sort( $ids );
wpchill_folders_usage_assert( array( 42, 99 ) === $ids, 'extracts attachment ids from blocks and classnames' );

$service->index_post(
	10,
	array(
		'post_type'    => 'post',
		'post_content' => $content,
		'thumbnail_id' => 7,
	)
);

wpchill_folders_usage_assert( 1 === $service->count( 42 ), 'content usage counted for 42' );
wpchill_folders_usage_assert( 1 === $service->count( 99 ), 'content usage counted for 99' );
wpchill_folders_usage_assert( 1 === $service->count( 7 ), 'featured image counted for 7' );
wpchill_folders_usage_assert( 0 === $service->count( 1 ), 'unknown attachment has zero usage' );

// Same post with content + featured for one attachment counts as one place.
$service->index_post(
	50,
	array(
		'post_type'    => 'post',
		'post_content' => '<img class="wp-image-77" />',
		'thumbnail_id' => 77,
	)
);
wpchill_folders_usage_assert( 1 === $service->count( 77 ), 'content+featured on one post counts once' );

$list = $service->list_for_attachment( 42 );
wpchill_folders_usage_assert( 1 === count( $list ), 'list returns one row for 42' );
wpchill_folders_usage_assert( 10 === (int) $list[0]['post_id'], 'list includes post_id' );
wpchill_folders_usage_assert( 'content' === $list[0]['context'], 'list includes content context' );

$service->index_post(
	10,
	array(
		'post_type'    => 'post',
		'post_content' => 'no images',
		'thumbnail_id' => 7,
	)
);
wpchill_folders_usage_assert( 0 === $service->count( 42 ), 'reindex clears stale content refs' );
wpchill_folders_usage_assert( 1 === $service->count( 7 ), 'featured still indexed after content clear' );

$service->index_post(
	11,
	array(
		'post_type'    => 'page',
		'post_content' => '<img class="wp-image-7" />',
		'thumbnail_id' => 0,
	)
);
wpchill_folders_usage_assert( 2 === $service->count( 7 ), 'same attachment can appear in multiple posts' );

$pages_only = $service->index_post(
	12,
	array(
		'post_type'    => 'product',
		'post_content' => '<img class="wp-image-8" />',
		'thumbnail_id' => 8,
	)
);
wpchill_folders_usage_assert( false === $pages_only, 'non post/page types are ignored' );
wpchill_folders_usage_assert( 0 === $service->count( 8 ), 'product content not indexed' );

$post = (object) array(
	'ID'        => 50,
	'post_type' => 'attachment',
);
$blocked = $service->filter_pre_delete_attachment( null, $post, true );
wpchill_folders_usage_assert( null === $blocked, 'trash guard allows delete when no usage' );

$repo->replace_for_post(
	20,
	array(
		array(
			'attachment_id' => 50,
			'context'       => 'content',
		),
	)
);
$blocked = $service->filter_pre_delete_attachment( null, $post, true );
wpchill_folders_usage_assert( false === $blocked, 'Empty Trash blocked when attachment has known usage' );

$soft = $service->filter_pre_delete_attachment( null, $post, false );
wpchill_folders_usage_assert( null === $soft, 'moving to trash still allowed with usage' );

$rewritten = $service->rewrite_attachment_urls(
	7,
	'http://example.test/wp-content/uploads/2026/09/old.jpg',
	'http://example.test/wp-content/uploads/2026/09/new.jpg',
	array(
		10 => 'before http://example.test/wp-content/uploads/2026/09/old.jpg after',
		11 => '<img class="wp-image-7" src="http://example.test/wp-content/uploads/2026/09/old.jpg" />',
		99 => 'unrelated',
	)
);
wpchill_folders_usage_assert( 2 === $rewritten['updated'], 'rewrite updates indexed posts only' );
wpchill_folders_usage_assert(
	false === strpos( $rewritten['contents'][10], 'old.jpg' ),
	'rewrite replaces old basename URL in featured post content'
);
wpchill_folders_usage_assert(
	false !== strpos( $rewritten['contents'][11], 'new.jpg' ),
	'rewrite replaces old URL in content-usage post'
);

echo $failures ? "FAILED {$failures}\n" : "ALL PASS\n";
exit( $failures ? 1 : 0 );
