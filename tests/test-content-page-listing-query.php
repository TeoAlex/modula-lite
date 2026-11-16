<?php
/**
 * CLI tests: what GET /listing and /listing/view answer for the content page.
 *
 * Status "all" and status lists, status segment counts, content sections,
 * the product type filter and its facets, title order, the row's product type
 * and cover, and the saved view fields (ADR 0055, content-page ticket 05).
 *
 * The WP_Query stub filters an in-memory site by post type, status, post__in,
 * the has-proofing flag and a title search, orders by title/date/modified and
 * pages, so the assertions read like REST answers.
 *
 * Seams: Content_Page_Controller::get_listing(), get_listing_view(),
 * update_listing_view().
 *
 * php tests/test-content-page-listing-query.php
 *
 * @package Modula
 */

namespace Modula\V2 {
	/**
	 * No row is Beta or has an editor preference here.
	 */
	class Beta_Settings {
		public static function is_beta_gallery() {
			return false;
		}

		public static function is_beta_album() {
			return false;
		}

		public static function has_classic_settings_backup() {
			return false;
		}

		public static function has_classic_editor_preference() {
			return false;
		}
	}
}

namespace Modula\V2\Settings {
	/**
	 * The schema's product names for the gallery types used here.
	 */
	class Gallery_Type_Labels {
		public static function label_for( $type ) {
			$labels = array(
				'grid'   => 'Masonry',
				'slider' => 'Slider',
			);
			return isset( $labels[ $type ] ) ? $labels[ $type ] : $type;
		}
	}
}

namespace {
	use Modula\V2\Rest\Content_Page_Controller;

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}
	if ( ! defined( 'MINUTE_IN_SECONDS' ) ) {
		define( 'MINUTE_IN_SECONDS', 60 );
	}

	$failures = 0;

	/**
	 * @param bool   $ok  Assertion.
	 * @param string $msg Label.
	 * @return void
	 */
	function modula_listing_query_test_assert( $ok, $msg ) {
		global $failures;
		if ( $ok ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$failures;
		echo "FAIL - {$msg}\n";
	}

	/**
	 * Builds one fixture post.
	 *
	 * @param int    $id       ID.
	 * @param string $type     Post type.
	 * @param string $title    Title.
	 * @param string $status   Status.
	 * @param string $modified Modified date.
	 * @param array  $meta     Post meta.
	 * @param bool   $proofing Whether the has-proofing clause matches it.
	 * @return object
	 */
	function modula_listing_query_test_post( $id, $type, $title, $status, $modified, $meta = array(), $proofing = false ) {
		return (object) array(
			'ID'                => $id,
			'post_type'         => $type,
			'post_title'        => $title,
			'post_status'       => $status,
			'post_name'         => strtolower( $title ),
			'post_password'     => '',
			'post_author'       => 1,
			'post_date'         => $modified,
			'post_date_gmt'     => $modified,
			'post_modified'     => $modified,
			'post_modified_gmt' => $modified,
			'meta'              => $meta,
			'proofing'          => $proofing,
		);
	}

	/**
	 * Resets the site: galleries and albums in every status, both types registered.
	 *
	 * @param bool $albums Whether modula-album is registered.
	 * @return void
	 */
	function modula_listing_query_test_reset( $albums = true ) {
		$grid   = array( 'modula-settings' => array( 'type' => 'grid' ) );
		$slider = array( 'modula-settings' => array( 'type' => 'slider' ) );

		$posts = array(
			modula_listing_query_test_post(
				1,
				'modula-gallery',
				'Beach',
				'publish',
				'2026-01-05 10:00:00',
				array(
					'modula-settings' => array( 'type' => 'grid' ),
					'modula-images'   => array(
						array(
							'id'              => 'video_1',
							'video_thumbnail' => 'video-cover.jpg',
						),
						array( 'id' => 11 ),
					),
				)
			),
			modula_listing_query_test_post(
				2,
				'modula-gallery',
				'alpine',
				'draft',
				'2026-01-04 10:00:00',
				array(
					'modula-settings' => array( 'type' => 'slider' ),
					'modula-images'   => array( array( 'id' => 12 ) ),
				)
			),
			modula_listing_query_test_post( 3, 'modula-gallery', 'Cabin', 'private', '2026-01-03 10:00:00', $grid, true ),
			modula_listing_query_test_post( 4, 'modula-gallery', 'Dunes', 'trash', '2026-01-02 10:00:00', $slider ),
			modula_listing_query_test_post( 5, 'modula-gallery', 'Estate', 'pending', '2026-01-01 10:00:00' ),
		);
		if ( $albums ) {
			$posts[] = modula_listing_query_test_post( 6, 'modula-album', 'Family', 'publish', '2026-01-07 10:00:00', array( 'modula-album-settings' => array( 'album_type' => 'custom-grid' ) ) );
			$posts[] = modula_listing_query_test_post( 7, 'modula-album', 'Garden', 'draft', '2026-01-06 10:00:00', array( 'modula-album-settings' => array( 'album_type' => 'grid' ) ) );
		}

		$by_id = array();
		foreach ( $posts as $post ) {
			$by_id[ $post->ID ] = $post;
		}

		$types = array( 'modula-gallery' => 'galleries' );
		if ( $albums ) {
			$types['modula-album'] = 'albums';
		}

		$GLOBALS['modula_listing_query_test'] = array(
			'posts'      => $by_id,
			'types'      => $types,
			'transients' => array(),
			'user_meta'  => array(),
		);

		WP_Query::$queries = array();
	}

	/**
	 * Filters, orders and pages the fixture site like the listing's queries.
	 */
	class WP_Query {
		/** @var array<int, array<string, mixed>> Every query's args, in order. */
		public static $queries = array();
		/** @var array */
		public $posts = array();
		/** @var int */
		public $found_posts = 0;
		/** @var int */
		public $max_num_pages = 0;

		/**
		 * @param array<string, mixed> $args Query args.
		 */
		public function __construct( $args ) {
			self::$queries[] = $args;

			$matches = array_values( array_filter( $GLOBALS['modula_listing_query_test']['posts'], array( new Modula_Listing_Query_Test_Match( $args ), 'matches' ) ) );
			$orderby = isset( $args['orderby'] ) ? $args['orderby'] : 'modified';
			$asc     = isset( $args['order'] ) && 'ASC' === $args['order'];
			usort(
				$matches,
				static function ( $a, $b ) use ( $orderby, $asc ) {
					$cmp = 'title' === $orderby ? strcasecmp( $a->post_title, $b->post_title ) : strcmp( $a->{'post_' . $orderby}, $b->{'post_' . $orderby} );
					return $asc ? $cmp : -$cmp;
				}
			);

			$per_page            = isset( $args['posts_per_page'] ) ? (int) $args['posts_per_page'] : 10;
			$this->found_posts   = count( $matches );
			$this->max_num_pages = $per_page > 0 ? (int) ceil( $this->found_posts / $per_page ) : 1;
			$offset              = $per_page > 0 ? ( max( 1, (int) ( isset( $args['paged'] ) ? $args['paged'] : 1 ) ) - 1 ) * $per_page : 0;
			$this->posts         = $per_page > 0 ? array_slice( $matches, $offset, $per_page ) : $matches;
		}
	}

	/**
	 * One query's WHERE, applied to a fixture post.
	 */
	class Modula_Listing_Query_Test_Match {
		/** @var array<string, mixed> */
		private $args;

		/**
		 * @param array<string, mixed> $args Query args.
		 */
		public function __construct( $args ) {
			$this->args = $args;
		}

		/**
		 * @param object $post Fixture post.
		 * @return bool
		 */
		public function matches( $post ) {
			$args = $this->args;
			if ( ! in_array( $post->post_type, (array) $args['post_type'], true ) ) {
				return false;
			}
			if ( ! in_array( $post->post_status, (array) $args['post_status'], true ) ) {
				return false;
			}
			if ( isset( $args['post__in'] ) && ! in_array( $post->ID, $args['post__in'], true ) ) {
				return false;
			}
			if ( ! empty( $args['modula_listing_has_proofing'] ) && ! $post->proofing ) {
				return false;
			}
			return ! isset( $args['s'] ) || false !== stripos( $post->post_title, $args['s'] );
		}
	}

	/**
	 * REST request stub.
	 */
	class Modula_Listing_Query_Test_Request {
		/** @var array<string, mixed> */
		private $params;

		/**
		 * @param array<string, mixed> $params Params.
		 */
		public function __construct( $params ) {
			$this->params = $params;
		}

		/**
		 * @param string $key Param.
		 * @return mixed
		 */
		public function get_param( $key ) {
			return isset( $this->params[ $key ] ) ? $this->params[ $key ] : null;
		}

		/**
		 * @return array<string, mixed>
		 */
		public function get_json_params() {
			return $this->params;
		}
	}

	function get_post_type_object( $post_type ) {
		$types = $GLOBALS['modula_listing_query_test']['types'];
		if ( ! isset( $types[ $post_type ] ) ) {
			return null;
		}
		return (object) array( 'cap' => (object) array( 'edit_posts' => 'edit_' . $types[ $post_type ] ) );
	}

	function post_type_exists( $post_type ) {
		return null !== get_post_type_object( $post_type );
	}

	function current_user_can() {
		return true;
	}

	function get_post_meta( $id, $key ) {
		$post = isset( $GLOBALS['modula_listing_query_test']['posts'][ $id ] ) ? $GLOBALS['modula_listing_query_test']['posts'][ $id ] : null;
		return $post && isset( $post->meta[ $key ] ) ? $post->meta[ $key ] : '';
	}

	function wp_count_posts( $post_type ) {
		$counts = array();
		foreach ( $GLOBALS['modula_listing_query_test']['posts'] as $post ) {
			if ( $post_type === $post->post_type ) {
				$counts[ $post->post_status ] = isset( $counts[ $post->post_status ] ) ? $counts[ $post->post_status ] + 1 : 1;
			}
		}
		return (object) $counts;
	}

	function get_posts() {
		return array();
	}

	function get_transient( $key ) {
		return isset( $GLOBALS['modula_listing_query_test']['transients'][ $key ] ) ? $GLOBALS['modula_listing_query_test']['transients'][ $key ] : false;
	}

	function set_transient( $key, $value ) {
		$GLOBALS['modula_listing_query_test']['transients'][ $key ] = $value;
		return true;
	}

	function get_current_user_id() {
		return 7;
	}

	function get_user_meta( $user_id, $key ) {
		return isset( $GLOBALS['modula_listing_query_test']['user_meta'][ $key ] ) ? $GLOBALS['modula_listing_query_test']['user_meta'][ $key ] : '';
	}

	function update_user_meta( $user_id, $key, $value ) {
		$GLOBALS['modula_listing_query_test']['user_meta'][ $key ] = $value;
		return true;
	}

	function get_post_thumbnail_id() {
		return 0;
	}

	function wp_get_attachment_image_src( $id ) {
		return array( "img-{$id}.jpg" );
	}

	function get_edit_post_link( $id ) {
		return "edit-{$id}";
	}

	function get_permalink( $id ) {
		return "view-{$id}";
	}

	function get_userdata() {
		return false;
	}

	function get_sample_permalink( $id ) {
		return array( 'https://example.test/%postname%/', "slug-{$id}" );
	}

	function wp_timezone_string() {
		return 'UTC';
	}

	function rest_ensure_response( $value ) {
		return $value;
	}

	function rest_sanitize_boolean( $value ) {
		return (bool) $value;
	}

	function add_filter() {
		return true;
	}

	function remove_filter() {
		return true;
	}

	function __( $text ) {
		return $text;
	}

	function _n( $single, $plural, $number ) {
		return 1 === $number ? $single : $plural;
	}

	function wp_strip_all_tags( $text ) {
		return strip_tags( $text );
	}

	function sanitize_key( $key ) {
		return strtolower( preg_replace( '/[^a-z0-9_\-]/i', '', (string) $key ) );
	}

	require dirname( __DIR__ ) . '/includes/v2/class-gallery-post.php';
	require dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';
	require dirname( __DIR__ ) . '/includes/v2/rest/class-listing-gallery-item-counts.php';
	require dirname( __DIR__ ) . '/includes/v2/rest/class-listing-gallery-miniature.php';
	require dirname( __DIR__ ) . '/includes/v2/rest/class-content-page-controller.php';

	/**
	 * GET /listing with the given params.
	 *
	 * @param array<string, mixed> $params Query params.
	 * @return array<string, mixed>
	 */
	function modula_listing_query_test_get( $params ) {
		$params = array_merge(
			array(
				'page'     => 1,
				'per_page' => 20,
				'orderby'  => 'modified',
				'order'    => 'desc',
				'section'  => 'all',
			),
			$params
		);
		return Content_Page_Controller::get_listing( new Modula_Listing_Query_Test_Request( $params ) );
	}

	/**
	 * @param array<string, mixed> $listing Listing response.
	 * @return int[] Row IDs in order.
	 */
	function modula_listing_query_test_ids( $listing ) {
		return array_map(
			static function ( $row ) {
				return $row['id'];
			},
			$listing['rows']
		);
	}

	/**
	 * @param array<string, mixed> $listing Listing response.
	 * @return array<string, int> Facet count by key, in response order.
	 */
	function modula_listing_query_test_facets( $listing ) {
		$facets = array();
		foreach ( $listing['productTypes'] as $facet ) {
			$facets[ $facet['key'] ] = $facet['count'];
		}
		return $facets;
	}

	// Status "all" and status lists.
	modula_listing_query_test_reset();
	$listing = modula_listing_query_test_get( array( 'status' => 'all' ) );
	modula_listing_query_test_assert( array( 6, 7, 1, 2, 3, 5 ) === modula_listing_query_test_ids( $listing ), 'status all lists every non-trash status, newest modified first' );
	$main_query = end( WP_Query::$queries );
	modula_listing_query_test_assert( array( 'publish', 'draft', 'private', 'pending', 'future' ) === $main_query['post_status'], 'status all queries publish, draft, private, pending and future' );

	$listing = modula_listing_query_test_get( array( 'status' => 'publish,private' ) );
	modula_listing_query_test_assert( array( 6, 1, 3 ) === modula_listing_query_test_ids( $listing ), 'a status list (Status column filter) narrows the rows' );

	$listing = modula_listing_query_test_get( array( 'status' => 'trash' ) );
	modula_listing_query_test_assert( array( 4 ) === modula_listing_query_test_ids( $listing ), 'status trash lists the Trash segment' );

	$listing = modula_listing_query_test_get( array() );
	modula_listing_query_test_assert( array( 6, 1 ) === modula_listing_query_test_ids( $listing ), 'no status keeps the former default, Published' );

	$listing = modula_listing_query_test_get( array( 'status' => 'bogus' ) );
	modula_listing_query_test_assert( array( 6, 1 ) === modula_listing_query_test_ids( $listing ), 'an unknown status falls back to Published' );

	// Status segment counts.
	$listing = modula_listing_query_test_get( array( 'status' => 'all' ) );
	modula_listing_query_test_assert(
		array(
			'all'     => 6,
			'publish' => 2,
			'draft'   => 2,
			'trash'   => 1,
		) === $listing['segmentCounts'],
		'segment counts: All counts private and pending, Drafts counts draft, Trash apart'
	);

	$listing = modula_listing_query_test_get(
		array(
			'status' => 'publish',
			'search' => 'beach',
		)
	);
	modula_listing_query_test_assert(
		array(
			'all'     => 1,
			'publish' => 1,
			'draft'   => 0,
			'trash'   => 0,
		) === $listing['segmentCounts'],
		'segment counts follow the search'
	);

	$listing = modula_listing_query_test_get(
		array(
			'status'      => 'publish',
			'productType' => array( 'gallery:slider' ),
		)
	);
	modula_listing_query_test_assert(
		array(
			'all'     => 1,
			'publish' => 0,
			'draft'   => 1,
			'trash'   => 1,
		) === $listing['segmentCounts'],
		'segment counts follow the type filter, not the current status'
	);
	modula_listing_query_test_assert( 2 === $listing['statusCounts']['publish'] && 6 === $listing['totals']['rows'], 'the former statusCounts and totals stay in the response, unfiltered' );

	// Sections.
	$listing = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'section' => 'galleries',
		)
	);
	modula_listing_query_test_assert( array( 1, 2, 3, 5 ) === modula_listing_query_test_ids( $listing ), 'section galleries lists galleries only' );
	modula_listing_query_test_assert( 4 === $listing['segmentCounts']['all'] && 1 === $listing['segmentCounts']['trash'], 'segment counts follow the section' );

	$listing = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'section' => 'albums',
		)
	);
	modula_listing_query_test_assert( array( 6, 7 ) === modula_listing_query_test_ids( $listing ), 'section albums lists albums only' );

	$listing    = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'section' => 'proofing',
		)
	);
	$main_query = end( WP_Query::$queries );
	modula_listing_query_test_assert( array( 3 ) === modula_listing_query_test_ids( $listing ), 'section proofing lists galleries with Image Proofing on' );
	modula_listing_query_test_assert( array( 'modula-gallery' ) === $main_query['post_type'] && ! empty( $main_query['modula_listing_has_proofing'] ), 'section proofing reuses the has-proofing clause and leaves albums out' );
	modula_listing_query_test_assert( 1 === $listing['segmentCounts']['all'] && 0 === $listing['segmentCounts']['trash'], 'proofing segment counts count proofing galleries only' );

	$listing = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'section' => 'unknown',
		)
	);
	modula_listing_query_test_assert( 6 === count( $listing['rows'] ), 'an unknown section reads as All' );

	modula_listing_query_test_reset( false );
	$listing = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'section' => 'albums',
		)
	);
	$album_queries = array_filter(
		WP_Query::$queries,
		static function ( $args ) {
			return in_array( 'modula-album', (array) $args['post_type'], true );
		}
	);
	modula_listing_query_test_assert( array() === $listing['rows'] && array() === $album_queries, 'section albums lists nothing and queries no albums without the album CPT' );
	modula_listing_query_test_assert( 0 === $listing['segmentCounts']['all'] && array() === $listing['productTypes'], 'section albums without the album CPT has empty counts and types' );
	modula_listing_query_test_assert(
		array(
			'all'       => 4,
			'galleries' => 4,
			'albums'    => 0,
			'proofing'  => 1,
		) === $listing['sectionCounts'],
		'section counts without the album CPT: All counts galleries only, Albums 0'
	);

	// Section counts (the content section tabs).
	modula_listing_query_test_reset();
	$listing = modula_listing_query_test_get(
		array(
			'status'  => 'publish',
			'section' => 'galleries',
			'search'  => 'beach',
		)
	);
	modula_listing_query_test_assert(
		array(
			'all'       => 6,
			'galleries' => 4,
			'albums'    => 2,
			'proofing'  => 1,
		) === $listing['sectionCounts'],
		'section counts: non-trash rows per section, whatever the section, status and search'
	);
	$proofing_query = WP_Query::$queries[0];
	modula_listing_query_test_assert( ! empty( $proofing_query['modula_listing_has_proofing'] ) && ! isset( $proofing_query['s'] ) && array( 'publish', 'draft', 'private', 'pending', 'future' ) === $proofing_query['post_status'], 'the Proofing count uses the has-proofing clause over non-trash galleries, without the search' );

	// Product type filter and facets.
	modula_listing_query_test_reset();
	$listing = modula_listing_query_test_get( array( 'status' => 'all' ) );
	modula_listing_query_test_assert(
		array(
			'album:custom-grid' => 1,
			'album:grid'        => 1,
			'gallery:grid'      => 2,
			'gallery:slider'    => 1,
		) === modula_listing_query_test_facets( $listing ),
		'types present for the status, by label (Custom grid, Grid, Masonry, Slider); the trashed slider and the untyped gallery left out'
	);
	modula_listing_query_test_assert(
		array(
			'key'     => 'gallery:grid',
			'rowType' => 'gallery',
			'slug'    => 'grid',
			'label'   => 'Masonry',
			'count'   => 2,
		) === $listing['productTypes'][2],
		'a type facet carries key, row type, slug, product name and count'
	);

	$listing = modula_listing_query_test_get(
		array(
			'status'      => 'all',
			'productType' => array( 'gallery:grid' ),
		)
	);
	modula_listing_query_test_assert( array( 1, 3 ) === modula_listing_query_test_ids( $listing ), 'type filter lists only that gallery type' );
	modula_listing_query_test_assert( 2 === $listing['pagination']['total'], 'type filter pagination counts filtered rows' );
	modula_listing_query_test_assert( 4 === count( $listing['productTypes'] ), 'type facets ignore the type filter, so other types stay pickable' );

	$listing = modula_listing_query_test_get(
		array(
			'status'      => 'all',
			'productType' => 'gallery:slider,album:grid',
		)
	);
	modula_listing_query_test_assert( array( 7, 2 ) === modula_listing_query_test_ids( $listing ), 'type filter takes several gallery and album types' );

	$listing = modula_listing_query_test_get(
		array(
			'status'      => 'all',
			'productType' => array( 'album:custom-grid' ),
		)
	);
	modula_listing_query_test_assert( array( 6 ) === modula_listing_query_test_ids( $listing ), 'album and gallery types with the same slug stay apart' );

	$listing    = modula_listing_query_test_get(
		array(
			'status'      => 'all',
			'productType' => array( 'gallery:polaroid' ),
		)
	);
	$main_query = end( WP_Query::$queries );
	modula_listing_query_test_assert( array() === $listing['rows'] && array( 0 ) === $main_query['post__in'], 'a type with no rows lists nothing' );

	$listing = modula_listing_query_test_get(
		array(
			'status'      => 'all',
			'productType' => array( 'grid', 'gallery:<b>' ),
		)
	);
	modula_listing_query_test_assert( 6 === count( $listing['rows'] ), 'malformed type keys are dropped, leaving the list unfiltered' );

	$listing = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'section' => 'galleries',
		)
	);
	modula_listing_query_test_assert( array( 'gallery:grid', 'gallery:slider' ) === array_keys( modula_listing_query_test_facets( $listing ) ), 'type facets follow the section' );

	$listing = modula_listing_query_test_get( array( 'status' => 'draft' ) );
	modula_listing_query_test_assert(
		array(
			'album:grid'     => 1,
			'gallery:slider' => 1,
		) === modula_listing_query_test_facets( $listing ),
		'type facets follow the status segment'
	);

	// Order.
	$listing    = modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'orderby' => 'title',
			'order'   => 'asc',
		)
	);
	$main_query = end( WP_Query::$queries );
	modula_listing_query_test_assert( 'title' === $main_query['orderby'] && 'ASC' === $main_query['order'], 'A–Z orders by title ascending' );
	modula_listing_query_test_assert( array( 2, 1, 3, 5, 6, 7 ) === modula_listing_query_test_ids( $listing ), 'A–Z lists alpine, Beach, Cabin, Estate, Family, Garden' );

	modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'orderby' => 'items',
		)
	);
	$main_query = end( WP_Query::$queries );
	modula_listing_query_test_assert( 'modified' === $main_query['orderby'], 'an unknown orderby (item count) falls back to modified' );

	modula_listing_query_test_get(
		array(
			'status'  => 'all',
			'orderby' => 'date',
			'order'   => 'asc',
		)
	);
	$main_query = end( WP_Query::$queries );
	modula_listing_query_test_assert( 'date' === $main_query['orderby'] && 'ASC' === $main_query['order'], 'Oldest first keeps the date order' );

	// Rows: product type and cover.
	$listing = modula_listing_query_test_get( array( 'status' => 'all' ) );
	$rows    = array();
	foreach ( $listing['rows'] as $row ) {
		$rows[ $row['id'] ] = $row;
	}
	modula_listing_query_test_assert( 'gallery:grid' === $rows[1]['productType'] && 'Masonry' === $rows[1]['productTypeName'], 'a gallery row carries its product type key and name' );
	modula_listing_query_test_assert(
		array(
			'url'       => 'video-cover.jpg',
			'isVideo'   => true,
			'miniature' => null,
		) === $rows[1]['cover'],
		'a gallery cover is its first item, flagged when that item is a video'
	);
	modula_listing_query_test_assert(
		array(
			'url'       => 'img-12.jpg',
			'isVideo'   => false,
			'miniature' => null,
		) === $rows[2]['cover'],
		'an image cover is not flagged as video'
	);
	modula_listing_query_test_assert(
		array(
			'url'       => '',
			'isVideo'   => false,
			'miniature' => null,
		) === $rows[3]['cover'],
		'a gallery without items has an empty cover'
	);
	modula_listing_query_test_assert(
		array(
			'images'     => 1,
			'videos'     => 1,
			'blocks'     => 0,
			'shortcodes' => 0,
			'galleries'  => 0,
			'total'      => 2,
		) === $rows[1]['items'],
		'the items facet counts each kind'
	);
	modula_listing_query_test_assert( '' === $rows[5]['productType'] && '' === $rows[5]['productTypeName'], 'a gallery without a stored type has no product type' );
	modula_listing_query_test_assert( 'album:custom-grid' === $rows[6]['productType'] && 'Custom grid' === $rows[6]['productTypeName'], 'an album row carries its album type key and name' );
	modula_listing_query_test_assert( false === $rows[6]['cover']['isVideo'], 'an album cover is never flagged as video' );

	// Saved view.
	modula_listing_query_test_reset();
	$saved = Content_Page_Controller::update_listing_view(
		new Modula_Listing_Query_Test_Request(
			array(
				'segment'       => 'draft',
				'section'       => 'albums',
				'perPage'       => 30,
				'sort'          => array(
					'field'     => 'title',
					'direction' => 'asc',
				),
				'columnFilters' => array(
					'type'   => array( 'gallery:grid', 'grid', 'album:custom-grid' ),
					'status' => array( 'private', 'trash', 'publish' ),
					'folder' => array( 'x' ),
				),
				'unknown'       => 'value',
			)
		)
	);
	modula_listing_query_test_assert(
		array(
			'sort'          => array(
				'field'     => 'title',
				'direction' => 'asc',
			),
			'perPage'       => 30,
			'segment'       => 'draft',
			'section'       => 'albums',
			'columnFilters' => array(
				'type'   => array( 'gallery:grid', 'album:custom-grid' ),
				'status' => array( 'private', 'publish' ),
			),
		) === $saved,
		'the view stores segment, section, rows per page, sort and column filters, dropping unknown fields and values'
	);
	modula_listing_query_test_assert( Content_Page_Controller::get_listing_view() === $saved, 'the saved view reads back' );

	$saved = Content_Page_Controller::update_listing_view(
		new Modula_Listing_Query_Test_Request(
			array(
				'segment' => 'private',
				'section' => 'presets',
				'perPage' => 25,
				'sort'    => array( 'field' => 'items' ),
			)
		)
	);
	modula_listing_query_test_assert( array() === $saved, 'unknown segment, section, rows per page and sort field are not stored' );

	modula_listing_query_test_reset( false );
	$saved = Content_Page_Controller::update_listing_view( new Modula_Listing_Query_Test_Request( array( 'section' => 'albums' ) ) );
	modula_listing_query_test_assert( array() === $saved, 'section albums is not stored without the album CPT' );

	$saved = Content_Page_Controller::update_listing_view(
		new Modula_Listing_Query_Test_Request(
			array(
				'type'    => 'table',
				'fields'  => array( 'items', 'status' ),
				'perPage' => 20,
				'sort'    => array(
					'field'     => 'updated',
					'direction' => 'desc',
				),
			)
		)
	);
	modula_listing_query_test_assert( 'table' === $saved['type'] && array( 'items', 'status' ) === $saved['fields'] && 20 === $saved['perPage'] && 'updated' === $saved['sort']['field'], 'the current app\'s view fields still save' );

	echo $failures ? "\n{$failures} failure(s)\n" : "\nAll passed\n";
	exit( $failures ? 1 : 0 );
}
