<?php
/**
 * CLI seam tests: create Beta bound gallery from a media folder (ticket 01).
 *
 * php scripts/test-bound-gallery-bind-media-folder.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_bound_gallery_assert( $ok, $msg ) {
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

if ( ! defined( 'MODULA_PATH' ) ) {
	define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );
}

if ( ! defined( 'MODULA_URL' ) ) {
	define( 'MODULA_URL', 'https://example.test/wp-content/plugins/modula/' );
}

$GLOBALS['modula_test_posts']     = array();
$GLOBALS['modula_test_post_meta'] = array();
$GLOBALS['modula_test_next_post'] = 100;
$GLOBALS['modula_test_actions']   = array();

if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_text_field( $value ) {
		return is_string( $value ) ? $value : '';
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return string
	 */
	function sanitize_key( $value ) {
		return strtolower( preg_replace( '/[^a-z0-9_\-]/', '', (string) $value ) );
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function __( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html__( $text ) {
		return $text;
	}
}

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10 ) {
		$GLOBALS['modula_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		return true;
	}
}

if ( ! function_exists( 'did_action' ) ) {
	/**
	 * @return int
	 */
	function did_action() {
		return 0;
	}
}

if ( ! function_exists( 'current_user_can' ) ) {
	/**
	 * @return bool
	 */
	function current_user_can() {
		return true;
	}
}

if ( ! function_exists( 'wp_insert_post' ) ) {
	/**
	 * @param array $args          Args.
	 * @param bool  $wp_error      Unused.
	 * @return int
	 */
	function wp_insert_post( $args, $wp_error = false ) {
		unset( $wp_error );
		$id                                  = $GLOBALS['modula_test_next_post']++;
		$GLOBALS['modula_test_posts'][ $id ] = array_merge(
			array(
				'ID'          => $id,
				'post_type'   => 'post',
				'post_status' => 'draft',
				'post_title'  => '',
			),
			$args,
			array( 'ID' => $id )
		);
		return $id;
	}
}

if ( ! function_exists( 'get_post' ) ) {
	/**
	 * @param int $post_id Post ID.
	 * @return object|null
	 */
	function get_post( $post_id ) {
		$post_id = (int) $post_id;
		if ( ! isset( $GLOBALS['modula_test_posts'][ $post_id ] ) ) {
			return null;
		}
		return (object) $GLOBALS['modula_test_posts'][ $post_id ];
	}
}

if ( ! function_exists( 'get_post_type' ) ) {
	/**
	 * @param int $post_id Post ID.
	 * @return string|false
	 */
	function get_post_type( $post_id ) {
		$post = get_post( $post_id );
		return $post ? $post->post_type : false;
	}
}

if ( ! function_exists( 'get_post_meta' ) ) {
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
}

if ( ! function_exists( 'update_post_meta' ) ) {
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
}

if ( ! function_exists( 'wp_get_attachment_image_url' ) ) {
	/**
	 * @param int $attachment_id Attachment ID.
	 * @return string
	 */
	function wp_get_attachment_image_url( $attachment_id ) {
		return 'https://example.test/attachment-' . (int) $attachment_id . '.jpg';
	}
}

if ( ! function_exists( 'wp_filter_post_kses' ) ) {
	/**
	 * @param string $data Data.
	 * @return string
	 */
	function wp_filter_post_kses( $data ) {
		return (string) $data;
	}
}

if ( ! function_exists( 'get_edit_post_link' ) ) {
	/**
	 * @param int $post_id Post ID.
	 * @return string
	 */
	function get_edit_post_link( $post_id ) {
		return 'https://example.test/wp-admin/post.php?post=' . (int) $post_id . '&action=edit';
	}
}

if ( ! class_exists( 'WP_Error', false ) ) {
	/**
	 * Minimal WP_Error stub.
	 */
	class WP_Error {
		/**
		 * @var string
		 */
		public $code;

		/**
		 * @var string
		 */
		public $message;

		/**
		 * @var mixed
		 */
		public $data;

		/**
		 * @param string $code    Code.
		 * @param string $message Message.
		 * @param mixed  $data    Data.
		 */
		public function __construct( $code = '', $message = '', $data = '' ) {
			$this->code    = $code;
			$this->message = $message;
			$this->data    = $data;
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
	 * @param mixed $thing Thing.
	 * @return bool
	 */
	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}
}

if ( ! class_exists( 'Modula_CPT_Fields_Helper', false ) ) {
	/**
	 * Minimal defaults stub.
	 */
	class Modula_CPT_Fields_Helper {
		/**
		 * @return array
		 */
		public static function get_defaults() {
			return array(
				'type' => 'creative-gallery',
			);
		}
	}
}

if ( ! class_exists( 'Modula\\V2\\Beta_Settings', false ) ) {
	/**
	 * Minimal Beta flag stub.
	 */
	class Modula_V2_Beta_Settings_Stub {
		const META_KEY = '_modula_beta';

		/**
		 * @param int $post_id Post ID.
		 * @return void
		 */
		public static function mark_as_beta_gallery( $post_id ) {
			update_post_meta( (int) $post_id, self::META_KEY, '1' );
		}

		/**
		 * @param int $post_id Post ID.
		 * @return bool
		 */
		public static function is_beta_gallery( $post_id ) {
			return '1' === (string) get_post_meta( (int) $post_id, self::META_KEY, true );
		}
	}

	class_alias( 'Modula_V2_Beta_Settings_Stub', 'Modula\\V2\\Beta_Settings' );
}

require MODULA_PATH . 'wpchill-folders/wpchill-folders.php';

$folder_repo     = new \WPChill\Folders\Folders\In_Memory_Folder_Repository();
$membership_repo = new \WPChill\Folders\Memberships\In_Memory_Membership_Repository();
$parent          = $folder_repo->insert(
	array(
		'name'       => 'Weddings',
		'slug'       => 'weddings',
		'parent_id'  => null,
		'menu_order' => 0,
	)
);
$child           = $folder_repo->insert(
	array(
		'name'       => 'Reception',
		'slug'       => 'reception',
		'parent_id'  => (int) $parent['id'],
		'menu_order' => 0,
	)
);
$membership_repo->assign( (int) $parent['id'], 10, 'attachment' );
$membership_repo->assign( (int) $parent['id'], 20, 'attachment' );
$membership_repo->assign( (int) $child['id'], 30, 'attachment' );

$membership_service = new \WPChill\Folders\Memberships\Membership_Service(
	$membership_repo,
	$folder_repo,
	new \WPChill\Folders\Objects\In_Memory_Foldable_Object_Provider(
		array(
			array(
				'object_id'   => 10,
				'object_type' => 'attachment',
			),
			array(
				'object_id'   => 20,
				'object_type' => 'attachment',
			),
			array(
				'object_id'   => 30,
				'object_type' => 'attachment',
			),
		)
	)
);

// Seed attachment "posts" for image row building.
foreach ( array( 10, 20, 30 ) as $attachment_id ) {
	$GLOBALS['modula_test_posts'][ $attachment_id ] = array(
		'ID'           => $attachment_id,
		'post_type'    => 'attachment',
		'post_status'  => 'inherit',
		'post_title'   => 'Attachment ' . $attachment_id,
		'post_content' => '',
	);
}

require MODULA_PATH . 'includes/bound-gallery/bootstrap.php';

$scheduled_on_init = false;
foreach ( $GLOBALS['modula_test_actions'] as $action ) {
	if ( 'init' !== $action['hook'] || ! is_array( $action['callback'] ) ) {
		continue;
	}
	if ( 'register_row_action' === $action['callback'][1] ) {
		$scheduled_on_init = true;
		break;
	}
}
modula_bound_gallery_assert(
	$scheduled_on_init,
	'bound gallery row action registration waits for init so translations are not loaded too early'
);

\Modula\Bound_Gallery\Bound_Gallery::set_folder_repository( $folder_repo );
\Modula\Bound_Gallery\Bound_Gallery::set_membership_service( $membership_service );

modula_bound_gallery_assert(
	class_exists( '\\Modula\\Bound_Gallery\\Host', false )
		&& class_exists( '\\Modula\\Bound_Gallery\\Bound_Gallery', false ),
	'bound gallery host code is loadable from includes/bound-gallery'
);

// --- Lite: no CPT ---
if ( defined( 'MODULA_PRO_VERSION' ) ) {
	modula_bound_gallery_assert( false, 'test harness must not define MODULA_PRO_VERSION yet' );
} else {
	modula_bound_gallery_assert( true, 'Lite harness has no MODULA_PRO_VERSION' );
}

$lite_result = \Modula\Bound_Gallery\Bound_Gallery::create_from_media_folder( (int) $parent['id'] );
modula_bound_gallery_assert( is_wp_error( $lite_result ), 'Lite create_from_media_folder refuses without Pro' );
modula_bound_gallery_assert(
	0 === count(
		array_filter(
			$GLOBALS['modula_test_posts'],
			static function ( $post ) {
				return isset( $post['post_type'] ) && 'modula-gallery' === $post['post_type'];
			}
		)
	),
	'Lite create does not insert a modula-gallery CPT'
);

// --- Pro: create Beta bound gallery, direct members only ---
define( 'MODULA_PRO_VERSION', '2.0.0-test' );

$pro_result = \Modula\Bound_Gallery\Bound_Gallery::create_from_media_folder( (int) $parent['id'] );
modula_bound_gallery_assert( ! is_wp_error( $pro_result ) && is_int( $pro_result ), 'Pro create_from_media_folder returns gallery id' );

$gallery_id = (int) $pro_result;
modula_bound_gallery_assert(
	'modula-gallery' === get_post_type( $gallery_id ),
	'Pro creates a modula-gallery CPT'
);
modula_bound_gallery_assert(
	\Modula\V2\Beta_Settings::is_beta_gallery( $gallery_id ),
	'created gallery is marked Beta (_modula_beta)'
);
modula_bound_gallery_assert(
	'media_folder' === get_post_meta( $gallery_id, \Modula\Bound_Gallery\Bound_Gallery::META_TARGET_TYPE, true ),
	'bind target type is media_folder'
);
modula_bound_gallery_assert(
	(string) (int) $parent['id'] === (string) get_post_meta( $gallery_id, \Modula\Bound_Gallery\Bound_Gallery::META_TARGET_ID, true ),
	'bind target id is the selected media folder'
);

$images = get_post_meta( $gallery_id, 'modula-images', true );
modula_bound_gallery_assert( is_array( $images ), 'modula-images is an array' );
$tile_ids = array_values(
	array_map(
		static function ( $row ) {
			return isset( $row['id'] ) ? (int) $row['id'] : 0;
		},
		$images
	)
);
modula_bound_gallery_assert(
	array( 10, 20 ) === $tile_ids,
	'tiles match direct folder members only in membership order (nested child attachments excluded)'
);

$settings = get_post_meta( $gallery_id, 'modula-settings', true );
modula_bound_gallery_assert( is_array( $settings ) && ! empty( $settings ), 'gallery has default modula-settings for shortcode' );

// --- Host row action registration ---
wpchill_folders_init(
	array(
		'text_domain'  => 'modula-best-grid-gallery',
		'capability'   => 'upload_files',
		'asset_url'    => MODULA_URL . 'wpchill-folders/build/',
		'asset_path'   => MODULA_PATH . 'wpchill-folders/build/',
		'object_types' => array( 'attachment' ),
	)
);

\Modula\Bound_Gallery\Host::register_row_action();

$boot          = \WPChill\Folders\Admin\Media_Library::boot_data();
$media_actions = isset( $boot['rowActions']['media_folder'] ) ? $boot['rowActions']['media_folder'] : array();
$found         = false;
foreach ( $media_actions as $action ) {
	if ( isset( $action['id'] ) && \Modula\Bound_Gallery\Bound_Gallery::ACTION_ID === $action['id'] ) {
		$found = true;
		modula_bound_gallery_assert(
			isset( $action['label'] ) && '' !== $action['label'],
			'bound gallery row action has a label'
		);
	}
}
modula_bound_gallery_assert( $found, 'bound gallery registers create action on media_folder slot' );

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
