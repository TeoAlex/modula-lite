<?php
/**
 * CLI tests: Smart Captions writes the Media Library Caption (`post_excerpt`) only.
 *
 * `Image_Helper::batch_update_images()` copies a gallery row's `description` to the
 * attachment. It must fill Caption, leave Description (`post_content`) unchanged, and
 * skip attachments whose text already matches. A fake `$wpdb` applies the bulk
 * `INSERT … ON DUPLICATE KEY UPDATE` to an in-memory Media Library.
 *
 * php tests/test-smart-captions-caption-only.php
 *
 * @package Modula
 */

$modula_smart_captions_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_smart_captions_assert_same( $expected, $actual, $msg ) {
	global $modula_smart_captions_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_smart_captions_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['modula_smart_captions_posts'] = array();

/**
 * Reset the in-memory Media Library.
 *
 * @param array $attachments Map of ID => array( title, caption, description ).
 * @return void
 */
function modula_smart_captions_seed( $attachments ) {
	$GLOBALS['modula_smart_captions_posts'] = array();
	foreach ( $attachments as $id => $text ) {
		$GLOBALS['modula_smart_captions_posts'][ $id ] = array(
			'ID'           => $id,
			'post_type'    => 'attachment',
			'post_title'   => $text[0],
			'post_excerpt' => $text[1],
			'post_content' => $text[2],
		);
	}
	$GLOBALS['wpdb']->queries = array();
}

/**
 * Fake wpdb: prepare() keeps its arguments behind a token, and query() applies the
 * posts upsert by column name, so the test sees which fields a write changes.
 */
class Modula_Smart_Captions_Fake_Wpdb {
	public $posts    = 'wp_posts';
	public $postmeta = 'wp_postmeta';
	public $queries  = array();
	private $prepared = array();

	public function prepare( $query, ...$args ) {
		$token                    = '@@' . count( $this->prepared ) . '@@';
		$this->prepared[ $token ] = $args;
		return $token;
	}

	public function query( $query ) {
		$this->queries[] = $query;
		if ( ! preg_match( '/^INSERT INTO wp_posts \(([^)]*)\) VALUES (.*) ON DUPLICATE KEY UPDATE/s', $query, $match ) ) {
			return 0;
		}
		$columns = array_map( 'trim', explode( ',', $match[1] ) );
		preg_match_all( '/@@\d+@@/', $match[2], $tokens );
		foreach ( $tokens[0] as $token ) {
			$row = array_combine( $columns, $this->prepared[ $token ] );
			$id  = (int) $row['ID'];
			foreach ( $row as $column => $value ) {
				$GLOBALS['modula_smart_captions_posts'][ $id ][ $column ] = $value;
			}
		}
		return count( $tokens[0] );
	}
}

$GLOBALS['wpdb'] = new Modula_Smart_Captions_Fake_Wpdb();

function apply_filters( $hook, $value, ...$args ) {
	return $value;
}

function absint( $value ) {
	return abs( (int) $value );
}

function sanitize_text_field( $value ) {
	return trim( (string) $value );
}

function wp_unslash( $value ) {
	return $value;
}

function is_serialized( $value ) {
	return false;
}

function get_post( $id ) {
	$id = (int) $id;
	return isset( $GLOBALS['modula_smart_captions_posts'][ $id ] ) ? (object) $GLOBALS['modula_smart_captions_posts'][ $id ] : null;
}

function get_post_meta( $id, $key = '', $single = false ) {
	return '';
}

function clean_post_cache( $id ) {
}

require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-attachment-text-write.php';
require_once dirname( __DIR__ ) . '/includes/features/ai/helpers/class-image-helper.php';

use Modula\Ai\Helpers\Image_Helper;

// Single: one generated caption fills Caption; Description is unchanged.
modula_smart_captions_seed( array( 105 => array( 'Photo', '', 'Theme description' ) ) );
Image_Helper::batch_update_images(
	array(
		array(
			'id'          => 105,
			'title'       => 'Photo',
			'description' => 'A red barn at dusk',
		),
	)
);
modula_smart_captions_assert_same( 'A red barn at dusk', get_post( 105 )->post_excerpt, 'single: the generated caption fills Caption' );
modula_smart_captions_assert_same( 'Theme description', get_post( 105 )->post_content, 'single: Description is unchanged' );

// Bulk: several images in one batch fill Caption only.
modula_smart_captions_seed(
	array(
		106 => array( 'One', 'Old caption', 'SEO text one' ),
		107 => array( 'Two', '', '' ),
	)
);
Image_Helper::batch_update_images(
	array(
		array(
			'id'          => 106,
			'description' => 'New caption one',
		),
		array(
			'id'          => 107,
			'title'       => 'Two renamed',
			'description' => 'New caption two',
		),
	)
);
modula_smart_captions_assert_same( 'New caption one', get_post( 106 )->post_excerpt, 'bulk: the first caption fills Caption' );
modula_smart_captions_assert_same( 'SEO text one', get_post( 106 )->post_content, 'bulk: the first Description is unchanged' );
modula_smart_captions_assert_same( 'New caption two', get_post( 107 )->post_excerpt, 'bulk: the second caption fills Caption' );
modula_smart_captions_assert_same( '', get_post( 107 )->post_content, 'bulk: an empty Description stays empty' );
modula_smart_captions_assert_same( 'Two renamed', get_post( 107 )->post_title, 'bulk: the title is still written' );

// Unchanged: Caption already matches, so nothing is written, whatever Description holds.
modula_smart_captions_seed( array( 108 => array( 'Same', 'Same caption', 'Different description' ) ) );
Image_Helper::batch_update_images(
	array(
		array(
			'id'          => 108,
			'title'       => 'Same',
			'description' => 'Same caption',
		),
	)
);
modula_smart_captions_assert_same( array(), $GLOBALS['wpdb']->queries, 'unchanged: an attachment whose Caption matches is not written' );

// Empty incoming caption never clears a Caption.
modula_smart_captions_seed( array( 109 => array( 'Kept', 'Kept caption', '' ) ) );
Image_Helper::batch_update_images(
	array(
		array(
			'id'          => 109,
			'description' => '',
		),
	)
);
modula_smart_captions_assert_same( 'Kept caption', get_post( 109 )->post_excerpt, 'an empty caption does not clear Caption' );
modula_smart_captions_assert_same( array(), $GLOBALS['wpdb']->queries, 'an empty caption issues no write' );

if ( $modula_smart_captions_failures ) {
	echo "\n{$modula_smart_captions_failures} failure(s)\n";
	exit( 1 );
}
echo "\nAll passed\n";
