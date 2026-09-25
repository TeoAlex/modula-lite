<?php
/**
 * CLI tests: unused and content-hash duplicate discovery (W5).
 *
 * php wpchill-folders/tests/test-discovery.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_discovery_assert( $ok, $msg ) {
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

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Discovery\Discovery_Service;
use WPChill\Folders\Discovery\In_Memory_Attachment_Content_Hasher;
use WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider;
use WPChill\Folders\Usage\In_Memory_Usage_Repository;
use WPChill\Folders\Usage\Usage_Service;

$usage_repo = new In_Memory_Usage_Repository();
$usage      = new Usage_Service( $usage_repo );
$usage->index_post(
	10,
	array(
		'post_type'    => 'post',
		'post_content' => '<!-- wp:image {"id":1} --><figure class="wp-image-1"></figure>',
		'thumbnail_id' => 2,
	)
);

$objects = new In_Memory_Foldable_Object_Provider(
	array(
		array(
			'object_id'   => 1,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 2,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 3,
			'object_type' => 'attachment',
		),
		array(
			'object_id'   => 4,
			'object_type' => 'attachment',
		),
	)
);

$discovery = new Discovery_Service( $usage );
$unused    = $discovery->list_unused( $objects );
$unused_ids = array_map(
	static function ( $row ) {
		return (int) $row['object_id'];
	},
	$unused
);
sort( $unused_ids );

wpchill_folders_discovery_assert( array( 3, 4 ) === $unused_ids, 'unused lists foldable objects with usage count 0' );
wpchill_folders_discovery_assert( 0 === $usage->count( 3 ), 'unused object really has zero known usage' );
wpchill_folders_discovery_assert( 1 === $usage->count( 1 ), 'used content attachment is not unused' );
wpchill_folders_discovery_assert( 1 === $usage->count( 2 ), 'used featured attachment is not unused' );

foreach ( $unused as $row ) {
	wpchill_folders_discovery_assert( isset( $row['object_type'] ) && 'attachment' === $row['object_type'], 'unused rows keep object_type' );
	wpchill_folders_discovery_assert( isset( $row['usage_count'] ) && 0 === (int) $row['usage_count'], 'unused rows expose usage_count 0' );
}

$hasher = new In_Memory_Attachment_Content_Hasher(
	array(
		1 => 'aaaaaaaa',
		2 => 'bbbbbbbb',
		3 => 'aaaaaaaa',
		4 => 'cccccccc',
		5 => 'bbbbbbbb',
	)
);
$groups = $discovery->list_duplicate_groups(
	$hasher,
	array( 1, 2, 3, 4, 5 )
);

wpchill_folders_discovery_assert( 2 === count( $groups ), 'only hashes with 2+ attachments become groups' );

$by_hash = array();
foreach ( $groups as $group ) {
	wpchill_folders_discovery_assert( isset( $group['hash'] ) && is_string( $group['hash'] ) && '' !== $group['hash'], 'each group has a content hash' );
	wpchill_folders_discovery_assert( isset( $group['object_ids'] ) && is_array( $group['object_ids'] ), 'each group lists object_ids' );
	$ids = array_map( 'intval', $group['object_ids'] );
	sort( $ids );
	$by_hash[ $group['hash'] ] = $ids;
}

wpchill_folders_discovery_assert( isset( $by_hash['aaaaaaaa'] ) && array( 1, 3 ) === $by_hash['aaaaaaaa'], 'same content hash groups even when ids differ' );
wpchill_folders_discovery_assert( isset( $by_hash['bbbbbbbb'] ) && array( 2, 5 ) === $by_hash['bbbbbbbb'], 'second duplicate group is listed' );
wpchill_folders_discovery_assert( ! isset( $by_hash['cccccccc'] ), 'unique content is omitted from duplicate groups' );

$named_alike = new In_Memory_Attachment_Content_Hasher(
	array(
		10 => 'hash-a',
		11 => 'hash-b',
	)
);
$not_dupes = $discovery->list_duplicate_groups( $named_alike, array( 10, 11 ) );
wpchill_folders_discovery_assert( array() === $not_dupes, 'different content is not a duplicate group even for two attachments' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
