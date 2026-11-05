<?php
/**
 * CLI tests: Beta gallery items load their caption from the Media Library Caption.
 *
 * The visitor and the gallery editor bootstrap both read rows through
 * Shortcode::get_gallery_images(). A non-empty Caption (`post_excerpt`) wins over the
 * caption cached on the row; an empty Caption keeps the row copy. The Media Library
 * Description (`post_content`) is never shown.
 *
 * php tests/test-beta-visitor-caption.php
 *
 * @package Modula
 */

namespace Modula\V2 {

	/**
	 * Stub: the gallery's stored modula-images rows.
	 */
	class Meta_Sync {
		/** @var array<int, array<string, mixed>> */
		public static $rows = array();

		public static function get_images_v2( $gallery_id ) {
			return self::$rows;
		}

		public static function ensure_embedded_rows_in_gallery_images_list( $gallery_id, $images ) {
			return $images;
		}
	}
}

namespace {

	$modula_visitor_caption_failures = 0;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_visitor_caption_assert_same( $expected, $actual, $msg ) {
		global $modula_visitor_caption_failures;
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_visitor_caption_failures;
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}
	if ( ! defined( 'OBJECT_K' ) ) {
		define( 'OBJECT_K', 'OBJECT_K' );
	}

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function add_filter( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function apply_filters( $hook, $value, ...$args ) {
		return $value;
	}

	function absint( $value ) {
		return abs( (int) $value );
	}

	/**
	 * Stub: the shortcode builds one in its constructor.
	 */
	class Modula_Item_Data_Processor {
	}

	/**
	 * Stub $wpdb: one prefetch per table, counted so a per-row read would show.
	 */
	class Modula_Visitor_Caption_Wpdb {
		public $posts    = 'wp_posts';
		public $postmeta = 'wp_postmeta';

		/** @var array<int, object> */
		public $attachments = array();

		/** @var int */
		public $post_queries = 0;

		public function prepare( $query, $args ) {
			return array( $query, $args );
		}

		public function get_results( $prepared, $output ) {
			list( $query, $ids ) = $prepared;
			$out                 = array();
			if ( false !== strpos( $query, 'postmeta' ) ) {
				return $out;
			}
			++$this->post_queries;
			foreach ( $ids as $id ) {
				if ( isset( $this->attachments[ $id ] ) ) {
					$out[ $id ] = $this->attachments[ $id ];
				}
			}
			return $out;
		}
	}

	require_once dirname( __DIR__ ) . '/includes/core/helpers/modula-attachment-text-write.php';
	require_once dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';
	require_once dirname( __DIR__ ) . '/includes/v2/shortcode/class-shortcode.php';

	/**
	 * @param int    $id      Attachment ID.
	 * @param string $caption Media Library Caption.
	 * @param string $content Media Library Description.
	 * @return object
	 */
	function modula_visitor_caption_attachment( $id, $caption, $content ) {
		return (object) array(
			'ID'           => $id,
			'post_title'   => 'Attachment ' . $id,
			'post_excerpt' => $caption,
			'post_content' => $content,
		);
	}

	$GLOBALS['wpdb']              = new Modula_Visitor_Caption_Wpdb();
	$GLOBALS['wpdb']->attachments = array(
		105 => modula_visitor_caption_attachment( 105, 'Library caption', 'Library description' ),
		106 => modula_visitor_caption_attachment( 106, '', 'Customer caption' ),
		107 => modula_visitor_caption_attachment( 107, '', 'Only in Description' ),
	);
	\Modula\V2\Meta_Sync::$rows   = array(
		array(
			'id'          => 105,
			'description' => 'Stale row copy',
		),
		array(
			'id'          => 106,
			'description' => 'Customer caption',
		),
		array(
			'id'          => 107,
			'description' => '',
		),
	);

	$modula_visitor_caption_shortcode = new \Modula\V2\Shortcode\Shortcode( false );

	foreach ( array( 'public', 'settings_editor' ) as $modula_visitor_caption_context ) {
		$GLOBALS['wpdb']->post_queries = 0;
		$modula_visitor_caption_items  = $modula_visitor_caption_shortcode->get_gallery_images( 116, array( 'type' => 'grid' ), $modula_visitor_caption_context );

		modula_visitor_caption_assert_same( 'Library caption', $modula_visitor_caption_items[0]['description'], "{$modula_visitor_caption_context}: a non-empty Caption replaces the row copy" );
		modula_visitor_caption_assert_same( 'Library caption', $modula_visitor_caption_items[0]['caption'], "{$modula_visitor_caption_context}: the item caption is the Caption" );
		modula_visitor_caption_assert_same( 'Customer caption', $modula_visitor_caption_items[1]['description'], "{$modula_visitor_caption_context}: an empty Caption keeps the row copy" );
		modula_visitor_caption_assert_same( 'Customer caption', $modula_visitor_caption_items[1]['caption'], "{$modula_visitor_caption_context}: the item caption falls back to the row copy" );
		modula_visitor_caption_assert_same( '', $modula_visitor_caption_items[2]['description'], "{$modula_visitor_caption_context}: Description is never shown as the caption" );
		modula_visitor_caption_assert_same( '', $modula_visitor_caption_items[2]['caption'], "{$modula_visitor_caption_context}: the item caption never reads Description" );
		modula_visitor_caption_assert_same( 1, $GLOBALS['wpdb']->post_queries, "{$modula_visitor_caption_context}: attachments load in one prefetch" );
	}

	if ( $modula_visitor_caption_failures ) {
		echo "\n{$modula_visitor_caption_failures} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
