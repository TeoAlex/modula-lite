<?php
/**
 * CLI tests: the read-only gallery list of the Divi module's gallery picker.
 *
 * GET modula/v2/builder-galleries?post={id}&search={text}&include={id} lists galleries for a page
 * builder's gallery picker: every status but trash and auto-draft, bounded, searchable by title or
 * ID, labelled with title, ID and any non-published status. The user must be able to edit the page
 * being edited; galleries they may not read are left out. It writes nothing.
 *
 * php tests/test-builder-galleries-route.php
 *
 * @package Modula
 */

namespace {

	$modula_list_failures = 0;

	/**
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $msg      Label.
	 * @return void
	 */
	function modula_list_assert_same( $expected, $actual, $msg ) {
		global $modula_list_failures;
		if ( $expected === $actual ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_list_failures;
		echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	$GLOBALS['modula_list_writes']    = 0;
	$GLOBALS['modula_list_routes']    = array();
	$GLOBALS['modula_list_denied']    = array();
	$GLOBALS['modula_list_logged_in'] = true;
	$GLOBALS['modula_list_queries']   = array();
	$GLOBALS['modula_list_posts']     = array(
		10 => array(
			'post_type'   => 'page',
			'post_status' => 'publish',
			'post_title'  => 'Home',
		),
		20 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'post_title'  => 'Summer trip',
		),
		21 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'draft',
			'post_title'  => 'Winter draft',
		),
		22 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'pending',
			'post_title'  => 'Spring review',
		),
		23 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'trash',
			'post_title'  => 'Old trashed',
		),
		24 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'auto-draft',
			'post_title'  => 'Auto Draft',
		),
		25 => array(
			'post_type'   => 'modula-gallery',
			'post_status' => 'publish',
			'post_title'  => '',
		),
	);

	/**
	 * Stub WP_Error.
	 */
	class WP_Error {
		/** @var string */
		public $code;

		/** @var string */
		public $message;

		/** @var mixed */
		public $data;

		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code    = $code;
			$this->message = $message;
			$this->data    = $data;
		}

		public function get_error_code() {
			return $this->code;
		}

		public function get_error_message() {
			return $this->message;
		}

		public function get_error_data() {
			return $this->data;
		}
	}

	/**
	 * Stub WP_Post.
	 */
	class WP_Post {
		public $ID;
		public $post_type;
		public $post_status;
		public $post_title;

		public function __construct( $id, array $fields ) {
			$this->ID          = $id;
			$this->post_type   = $fields['post_type'];
			$this->post_status = $fields['post_status'];
			$this->post_title  = $fields['post_title'];
		}
	}

	/**
	 * Stub WP_REST_Response.
	 */
	class WP_REST_Response {
		/** @var mixed */
		public $data;

		/** @var int */
		public $status;

		public function __construct( $data = null, $status = 200 ) {
			$this->data   = $data;
			$this->status = $status;
		}

		public function get_data() {
			return $this->data;
		}

		public function get_status() {
			return $this->status;
		}
	}

	/**
	 * Stub WP_REST_Server constants.
	 */
	class WP_REST_Server {
		const READABLE = 'GET';
	}

	/**
	 * Stub WP_REST_Request: query params, already validated by the route schema.
	 */
	class Modula_List_Request implements ArrayAccess {
		/** @var array */
		private $params;

		public function __construct( array $params ) {
			$this->params = $params;
		}

		public function get_param( $key ) {
			return $this->params[ $key ] ?? null;
		}

		#[\ReturnTypeWillChange]
		public function offsetExists( $offset ) {
			return isset( $this->params[ $offset ] );
		}

		#[\ReturnTypeWillChange]
		public function offsetGet( $offset ) {
			return $this->params[ $offset ] ?? null;
		}

		#[\ReturnTypeWillChange]
		public function offsetSet( $offset, $value ) {
		}

		#[\ReturnTypeWillChange]
		public function offsetUnset( $offset ) {
		}
	}

	/**
	 * Stub: the visitor-readable rule (ADR 0028): published, or the user can read_post.
	 */
	class Modula_Helper {
		public static function is_visitor_readable_gallery( $gallery ) {
			return 'publish' === $gallery->post_status || current_user_can( 'read_post', $gallery->ID );
		}
	}

	function add_action( $hook, $callback, $priority = 10, $accepted_args = 1 ) {
	}

	function register_rest_route( $namespace, $route, $args ) {
		$GLOBALS['modula_list_routes'][ $namespace . $route ] = $args;
	}

	function rest_authorization_required_code() {
		return $GLOBALS['modula_list_logged_in'] ? 403 : 401;
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}

	function current_user_can( $capability, ...$args ) {
		$object_id = isset( $args[0] ) ? (int) $args[0] : 0;
		return ! in_array( $capability . ':' . $object_id, $GLOBALS['modula_list_denied'], true );
	}

	function get_post( $id ) {
		$id = (int) $id;
		return isset( $GLOBALS['modula_list_posts'][ $id ] ) ? new WP_Post( $id, $GLOBALS['modula_list_posts'][ $id ] ) : null;
	}

	/**
	 * Stub get_posts(): the subset of WP_Query the route relies on. `any` leaves out the statuses
	 * WordPress registers with exclude_from_search (trash, auto-draft); `s` matches the title.
	 */
	function get_posts( $args ) {
		$GLOBALS['modula_list_queries'][] = $args;
		$found                            = array();
		foreach ( $GLOBALS['modula_list_posts'] as $id => $fields ) {
			$excluded_status = 'any' === $args['post_status']
				? in_array( $fields['post_status'], array( 'trash', 'auto-draft' ), true )
				: ! in_array( $fields['post_status'], (array) $args['post_status'], true );
			if ( $args['post_type'] !== $fields['post_type'] || $excluded_status ) {
				continue;
			}
			if ( isset( $args['post__in'] ) && ! in_array( $id, $args['post__in'], true ) ) {
				continue;
			}
			if ( isset( $args['s'] ) && '' !== $args['s'] && false === stripos( $fields['post_title'], $args['s'] ) ) {
				continue;
			}
			$found[] = new WP_Post( $id, $fields );
		}
		usort(
			$found,
			static function ( $a, $b ) {
				return $b->ID - $a->ID;
			}
		);
		return array_slice( $found, 0, $args['posts_per_page'] );
	}

	function get_post_status_object( $status ) {
		$labels = array(
			'draft'   => 'Draft',
			'pending' => 'Pending',
			'private' => 'Private',
			'future'  => 'Scheduled',
		);
		return isset( $labels[ $status ] ) ? (object) array( 'label' => $labels[ $status ] ) : null;
	}

	// Every WordPress write counts; the route must make none.
	function update_post_meta( ...$args ) {
		++$GLOBALS['modula_list_writes'];
		return true;
	}

	function wp_update_post( ...$args ) {
		++$GLOBALS['modula_list_writes'];
		return 1;
	}

	function update_option( ...$args ) {
		++$GLOBALS['modula_list_writes'];
		return true;
	}

	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-settings-controller.php';
	require_once dirname( __DIR__ ) . '/includes/v2/rest/class-builder-preview-controller.php';

	use Modula\V2\Rest\Builder_Preview_Controller;

	const MODULA_LIST_ROUTE = 'modula/v2/builder-galleries';

	/**
	 * Run the route as WordPress would: permission first, then the callback.
	 *
	 * @param array $params Query params, with the route's defaults.
	 * @return mixed Response or WP_Error.
	 */
	function modula_list_call( array $params ) {
		$request = new Modula_List_Request(
			array_merge(
				array(
					'post'    => 10,
					'search'  => '',
					'include' => 0,
				),
				$params
			)
		);
		$route   = $GLOBALS['modula_list_routes'][ MODULA_LIST_ROUTE ];
		$allowed = call_user_func( $route['permission_callback'], $request );
		if ( true !== $allowed ) {
			return $allowed;
		}
		return call_user_func( $route['callback'], $request );
	}

	/**
	 * @param mixed $result Route result.
	 * @return int|null HTTP status of an error.
	 */
	function modula_list_error_status( $result ) {
		return is_wp_error( $result ) ? ( $result->get_error_data()['status'] ?? null ) : null;
	}

	Builder_Preview_Controller::register_routes();
	$modula_list_route = $GLOBALS['modula_list_routes'][ MODULA_LIST_ROUTE ] ?? null;

	// Registration: a read, with the page ID required and the search and chosen gallery bounded at the boundary.
	modula_list_assert_same( 'GET', $modula_list_route['methods'] ?? null, 'the route is a read' );
	modula_list_assert_same( 'integer', $modula_list_route['args']['post']['type'] ?? null, 'the page ID is an integer' );
	modula_list_assert_same( true, $modula_list_route['args']['post']['required'] ?? null, 'the page ID is required' );
	modula_list_assert_same( 1, $modula_list_route['args']['post']['minimum'] ?? null, 'the page ID is positive' );
	modula_list_assert_same( 'string', $modula_list_route['args']['search']['type'] ?? null, 'the search is text' );
	modula_list_assert_same( '', $modula_list_route['args']['search']['default'] ?? null, 'no search lists every gallery' );
	modula_list_assert_same( 'integer', $modula_list_route['args']['include']['type'] ?? null, 'the chosen gallery is an integer' );
	modula_list_assert_same( 0, $modula_list_route['args']['include']['default'] ?? null, 'no chosen gallery by default' );

	// Permission: the user must be able to edit the page being edited.
	$GLOBALS['modula_list_denied'] = array( 'edit_post:10' );
	$modula_list_result            = modula_list_call( array() );
	modula_list_assert_same( 'rest_forbidden', is_wp_error( $modula_list_result ) ? $modula_list_result->get_error_code() : '', 'a user who cannot edit the page is refused' );
	modula_list_assert_same( 403, modula_list_error_status( $modula_list_result ), 'with status 403 when logged in' );
	$GLOBALS['modula_list_logged_in'] = false;
	modula_list_assert_same( 401, modula_list_error_status( modula_list_call( array() ) ), 'with status 401 when logged out' );
	modula_list_assert_same( array(), $GLOBALS['modula_list_queries'], 'a refused request queries no galleries' );
	$GLOBALS['modula_list_logged_in'] = true;
	$GLOBALS['modula_list_denied']    = array();

	/**
	 * @param mixed $result Route result.
	 * @return array|null Listed galleries, or null when the route refused.
	 */
	function modula_list_galleries( $result ) {
		return $result instanceof WP_REST_Response ? $result->get_data() : null;
	}

	// Every status but trash and auto-draft, newest first, each with its title, ID and non-published status.
	modula_list_assert_same(
		array(
			array(
				'id'    => 25,
				'label' => '(no title) (#25)',
			),
			array(
				'id'    => 22,
				'label' => 'Spring review (#22) (Pending)',
			),
			array(
				'id'    => 21,
				'label' => 'Winter draft (#21) (Draft)',
			),
			array(
				'id'    => 20,
				'label' => 'Summer trip (#20)',
			),
		),
		modula_list_galleries( modula_list_call( array() ) ),
		'galleries are listed with title and ID, drafts and pending ones marked, trash and auto-drafts left out'
	);
	$modula_list_query = end( $GLOBALS['modula_list_queries'] );
	modula_list_assert_same( 'modula-gallery', $modula_list_query['post_type'] ?? null, 'only galleries are queried' );
	modula_list_assert_same( 50, $modula_list_query['posts_per_page'] ?? null, 'the query is bounded' );
	modula_list_assert_same( true, $modula_list_query['no_found_rows'] ?? null, 'the query counts no rows it does not return' );

	/**
	 * @param mixed $result Route result.
	 * @return int[]|null IDs of the listed galleries.
	 */
	function modula_list_ids( $result ) {
		$galleries = modula_list_galleries( $result );
		return null === $galleries ? null : array_column( $galleries, 'id' );
	}

	// A draft the user may not read (someone else's) is not listed, so its title does not leak.
	$GLOBALS['modula_list_denied'] = array( 'read_post:21' );
	modula_list_assert_same( array( 25, 22, 20 ), modula_list_ids( modula_list_call( array() ) ), 'a gallery the user cannot read is left out' );
	$GLOBALS['modula_list_denied'] = array();

	// The search finds galleries by title, beyond the first page of the list.
	modula_list_assert_same( array( 21 ), modula_list_ids( modula_list_call( array( 'search' => 'winter' ) ) ), 'a search lists the galleries whose title matches' );
	$modula_list_query = end( $GLOBALS['modula_list_queries'] );
	modula_list_assert_same( array( 'post_title' ), $modula_list_query['search_columns'] ?? null, 'the search looks at titles only' );
	modula_list_assert_same( array(), modula_list_ids( modula_list_call( array( 'search' => 'trashed' ) ) ), 'a search does not find a trashed gallery' );

	/**
	 * The picker keys its options by ID, so the order of pinned and searched galleries is not shown.
	 *
	 * @param mixed $result Route result.
	 * @return int[]|null IDs of the listed galleries, ascending.
	 */
	function modula_list_sorted_ids( $result ) {
		$ids = modula_list_ids( $result );
		if ( null !== $ids ) {
			sort( $ids );
		}
		return $ids;
	}

	// The chosen gallery is always listed, so the picker can show its label; a typed ID finds its gallery.
	modula_list_assert_same(
		array( 20, 21 ),
		modula_list_sorted_ids(
			modula_list_call(
				array(
					'search'  => 'winter',
					'include' => 20,
				)
			)
		),
		'the chosen gallery is listed, whatever the search'
	);
	modula_list_assert_same( array( 20, 21, 22, 25 ), modula_list_sorted_ids( modula_list_call( array( 'include' => 20 ) ) ), 'the chosen gallery is listed once' );
	modula_list_assert_same( array( 22 ), modula_list_ids( modula_list_call( array( 'search' => ' 22 ' ) ) ), 'a search for an ID lists that gallery' );
	foreach ( array(
		'a trashed gallery'     => 23,
		'an auto-draft'         => 24,
		'a page'                => 10,
		'a missing post'        => 4242,
		'an unreadable gallery' => 21,
	) as $modula_list_label => $modula_list_include ) {
		$GLOBALS['modula_list_denied'] = array( 'read_post:21' );
		modula_list_assert_same(
			array(),
			modula_list_ids(
				modula_list_call(
					array(
						'search'  => 'no such title',
						'include' => $modula_list_include,
					)
				)
			),
			"{$modula_list_label} is not listed when chosen"
		);
		$GLOBALS['modula_list_denied'] = array();
	}
	modula_list_assert_same( 0, $GLOBALS['modula_list_writes'], 'the route writes nothing' );

	if ( $modula_list_failures ) {
		echo "\n{$modula_list_failures} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll passed\n";
}
