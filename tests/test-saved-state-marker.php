<?php
/**
 * CLI tests: the saved-state marker the recovery copy compares (explicit-save
 * ticket 07). Seams: Saved_State_Marker (any post type, given its stored
 * keys) and the gallery's marker in Gallery_Post::rest_response_meta(), which
 * every v2 gallery write response carries.
 *
 * php tests/test-saved-state-marker.php
 *
 * @package Modula
 */

namespace {
	$GLOBALS['modula_marker_failures'] = 0;
	$GLOBALS['modula_marker_posts']    = array();
	$GLOBALS['modula_marker_meta']     = array();

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	/**
	 * @param bool   $condition Passes when true.
	 * @param string $msg       Label.
	 * @return void
	 */
	function modula_marker_assert( $condition, $msg ) {
		if ( $condition ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$GLOBALS['modula_marker_failures'];
		echo "FAIL - {$msg}\n";
	}

	// Minimal WordPress stubs.
	function absint( $value ) {
		return abs( (int) $value );
	}

	function __( $text, $domain = 'default' ) {
		return $text;
	}

	function get_post( $post_id ) {
		return isset( $GLOBALS['modula_marker_posts'][ $post_id ] ) ? $GLOBALS['modula_marker_posts'][ $post_id ] : null;
	}

	function get_post_status( $post_id ) {
		$post = get_post( $post_id );
		return $post ? $post->post_status : false;
	}

	function get_post_status_object( $status ) {
		return (object) array( 'label' => ucfirst( $status ) );
	}

	function get_post_meta( $post_id, $key = '', $single = false ) {
		$meta = isset( $GLOBALS['modula_marker_meta'][ $post_id ] ) ? $GLOBALS['modula_marker_meta'][ $post_id ] : array();
		if ( '' === $key ) {
			return $meta;
		}
		return isset( $meta[ $key ] ) ? $meta[ $key ] : array();
	}

	function maybe_serialize( $data ) {
		return serialize( $data ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.serialize_serialize -- stub of the WordPress function.
	}

	function home_url( $path = '' ) {
		return 'https://example.test' . $path;
	}

	function get_current_user_id() {
		return 7;
	}

	$GLOBALS['modula_marker_filters'] = array();

	function apply_filters( $hook, $value, ...$args ) {
		foreach ( $GLOBALS['modula_marker_filters'][ $hook ] ?? array() as $callback ) {
			$value = $callback( $value, ...$args );
		}
		return $value;
	}

	/**
	 * @param int    $id     Post ID.
	 * @param string $status Post status.
	 * @param string $title  Post title.
	 * @param string $type   Post type.
	 * @return void
	 */
	function modula_marker_post( $id, $status, $title, $type = 'modula-gallery' ) {
		$GLOBALS['modula_marker_posts'][ $id ] = (object) array(
			'ID'          => $id,
			'post_type'   => $type,
			'post_status' => $status,
			'post_title'  => $title,
		);
	}

	/**
	 * Stored meta as get_post_meta( $id ) returns it: key => list of raw values.
	 *
	 * @param int    $id    Post ID.
	 * @param string $key   Meta key.
	 * @param string $value Raw stored value.
	 * @return void
	 */
	function modula_marker_meta( $id, $key, $value ) {
		$GLOBALS['modula_marker_meta'][ $id ][ $key ] = array( $value );
	}

	/** Stand-in for WP_REST_Request: only the method is read. */
	class Modula_Marker_Request {
		/** @var string */
		private $method;

		/**
		 * @param string $method HTTP method.
		 */
		public function __construct( $method ) {
			$this->method = $method;
		}

		/** @return string */
		public function get_method() {
			return $this->method;
		}
	}

	/** Stand-in for WP_REST_Response: data in, data out. */
	class Modula_Marker_Response {
		/** @var array */
		private $data;

		/**
		 * @param array $data Response body.
		 */
		public function __construct( array $data ) {
			$this->data = $data;
		}

		/** @return array */
		public function get_data() {
			return $this->data;
		}

		/**
		 * @param array $data Response body.
		 * @return void
		 */
		public function set_data( $data ) {
			$this->data = $data;
		}
	}

	require_once dirname( __DIR__ ) . '/includes/v2/class-meta-sync.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-freeform-catalog.php';
	require_once dirname( __DIR__ ) . '/includes/v2/images/class-chunked-storage.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-saved-state-marker.php';
	require_once dirname( __DIR__ ) . '/includes/v2/class-gallery-post.php';

	use Modula\V2\Gallery_Post;
	use Modula\V2\Saved_State_Marker;

	$marker = function () {
		return Gallery_Post::rest_response_meta( 20 )['savedState'];
	};

	modula_marker_post( 20, 'publish', 'Lake' );
	modula_marker_meta( 20, 'modula-settings', 'a:1:{s:6:"gutter";i:10;}' );
	modula_marker_meta( 20, 'modula-images', 'a:0:{}' );
	modula_marker_meta( 20, 'modula_images_v2_p0', '[]' );

	$first = $marker();
	modula_marker_assert( is_string( $first ) && '' !== $first, 'a saved gallery has a marker in its write responses' );
	modula_marker_assert( $first === $marker(), 'the marker is the same while nothing is stored' );

	modula_marker_meta( 20, 'modula-settings', 'a:1:{s:6:"gutter";i:20;}' );
	$after_settings = $marker();
	modula_marker_assert( $after_settings !== $first, 'a settings write changes it' );

	modula_marker_meta( 20, 'modula_images_v2_p0', '[{"id":3}]' );
	$after_items = $marker();
	modula_marker_assert( $after_items !== $after_settings, 'an items write changes it, also one stored only in an images chunk' );

	modula_marker_meta( 20, 'modulaSorting', 'dateCreatedDesc' );
	$after_sorting = $marker();
	modula_marker_assert( $after_sorting !== $after_items, 'a sort mode write changes it' );

	$GLOBALS['modula_marker_posts'][20]->post_title = 'Lake at dusk';
	$after_title = $marker();
	modula_marker_assert( $after_title !== $after_sorting, 'a title change (Quick edit, the editor) changes it' );

	$GLOBALS['modula_marker_posts'][20]->post_status = 'draft';
	$after_status = $marker();
	modula_marker_assert( $after_status !== $after_title, 'a status change changes it' );

	modula_marker_meta( 20, '_edit_lock', '1731500000:1' );
	modula_marker_meta( 20, '_modula_filter_list_image_revision', 'abc' );
	modula_marker_assert( $after_status === $marker(), 'bookkeeping meta that is not the gallery does not change it' );

	// An extension registers its own gallery-state meta key.
	modula_marker_meta( 20, 'my_extension_layer', 'a' );
	$before_extension = $marker();
	modula_marker_meta( 20, 'my_extension_layer', 'b' );
	modula_marker_assert( $before_extension === $marker(), 'meta no one registered does not change it' );
	$GLOBALS['modula_marker_filters']['modula_gallery_saved_state_meta_keys'] = array(
		function ( $keys ) {
			$keys[] = 'my_extension_layer';
			return $keys;
		},
	);
	$with_extension = $marker();
	modula_marker_meta( 20, 'my_extension_layer', 'c' );
	modula_marker_assert( $with_extension !== $marker(), 'a key an extension registers through modula_gallery_saved_state_meta_keys changes it' );
	$GLOBALS['modula_marker_filters']['modula_gallery_saved_state_meta_keys'] = array(
		function () {
			return 'not a list';
		},
	);
	modula_marker_assert( in_array( 'modula-images', Gallery_Post::saved_state_meta_keys(), true ), 'a filter that returns no list keeps the gallery keys' );
	$GLOBALS['modula_marker_filters']['modula_gallery_saved_state_meta_keys'] = array(
		function ( $keys ) {
			return array_merge( $keys, array( '', 42, array( 'x' ) ) );
		},
	);
	$filtered_keys = Gallery_Post::saved_state_meta_keys();
	modula_marker_assert(
		in_array( 'modula-images', $filtered_keys, true )
			&& ! in_array( '', $filtered_keys, true )
			&& ! in_array( 42, $filtered_keys, true )
			&& ! in_array( array( 'x' ), $filtered_keys, true ),
		'only non-empty string keys are kept'
	);
	$GLOBALS['modula_marker_filters'] = array();

	modula_marker_post( 21, 'auto-draft', 'Auto Draft' );
	modula_marker_assert( null === Gallery_Post::rest_response_meta( 21 )['savedState'], 'a never-saved gallery has no marker' );
	modula_marker_assert( null === Saved_State_Marker::for_post( 99, array( 'x' ) ), 'a missing post has no marker' );

	modula_marker_post( 30, 'publish', 'Trips', 'modula-album' );
	modula_marker_meta( 30, 'modula-album-members', '[1,2]' );
	$album = Saved_State_Marker::for_post( 30, array( 'modula-album-members' ) );
	modula_marker_meta( 30, 'modula-album-members', '[2,1]' );
	modula_marker_assert( $album !== Saved_State_Marker::for_post( 30, array( 'modula-album-members' ) ), 'another post type gets a marker from its own stored keys' );

	modula_marker_assert(
		array(
			'site' => 'https://example.test/',
			'user' => 7,
		) === Saved_State_Marker::recovery_identity(),
		'the recovery identity names the site and the user'
	);

	$put = Saved_State_Marker::add_to_write_response(
		new Modula_Marker_Response( array( 'id' => 20 ) ),
		get_post( 20 ),
		new Modula_Marker_Request( 'PUT' ),
		Gallery_Post::saved_state_meta_keys(),
		Gallery_Post::saved_state_meta_key_prefixes()
	);
	modula_marker_assert( $marker() === $put->get_data()['savedState'], 'a core REST write of the gallery returns the marker' );

	$get = Saved_State_Marker::add_to_write_response(
		new Modula_Marker_Response( array( 'id' => 20 ) ),
		get_post( 20 ),
		new Modula_Marker_Request( 'GET' ),
		Gallery_Post::saved_state_meta_keys(),
		Gallery_Post::saved_state_meta_key_prefixes()
	);
	modula_marker_assert( ! array_key_exists( 'savedState', $get->get_data() ), 'a read leaves the response as it was' );

	if ( $GLOBALS['modula_marker_failures'] > 0 ) {
		echo "\n{$GLOBALS['modula_marker_failures']} failure(s)\n";
		exit( 1 );
	}
	echo "\nAll saved-state marker tests passed.\n";
}
