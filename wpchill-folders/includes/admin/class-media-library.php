<?php
/**
 * Media Library sidebar browse, attachment query filter, and media-modal assets.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Admin;

use WPChill\Folders\Memberships\Wpdb_Membership_Repository;
use WPChill\Folders\Plugin;
use WPChill\Folders\Rest\Folders_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;

defined( 'ABSPATH' ) || exit;

/**
 * Class Media_Library
 */
final class Media_Library {

	/**
	 * @var Attachment_Query_Filter|null
	 */
	private static $query_filter = null;

	/**
	 * @return void
	 */
	public static function register_hooks() {
		if ( function_exists( 'add_action' ) ) {
			add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
			add_action( 'wp_enqueue_media', array( __CLASS__, 'enqueue_media_assets' ) );
			add_action( 'pre_get_posts', array( __CLASS__, 'filter_main_attachment_query' ) );
			add_action( 'restrict_manage_posts', array( __CLASS__, 'render_list_table_folder_field' ) );
		}

		if ( function_exists( 'add_filter' ) ) {
			add_filter( 'ajax_query_attachments_args', array( __CLASS__, 'filter_ajax_query_attachments_args' ) );
			add_filter( 'rest_attachment_query', array( __CLASS__, 'filter_rest_attachment_query' ), 10, 2 );
			add_filter( 'rest_attachment_collection_params', array( __CLASS__, 'filter_rest_attachment_collection_params' ) );
		}
	}

	/**
	 * @param Attachment_Query_Filter $filter Filter override (tests).
	 * @return void
	 */
	public static function set_query_filter( Attachment_Query_Filter $filter ) {
		self::$query_filter = $filter;
	}

	/**
	 * @return Attachment_Query_Filter
	 */
	public static function query_filter() {
		if ( null === self::$query_filter ) {
			self::$query_filter = new Attachment_Query_Filter(
				new Wpdb_Membership_Repository(),
				Folders_Controller::folder_repository()
			);
		}
		return self::$query_filter;
	}

	/**
	 * @param string $hook Admin page hook.
	 * @return void
	 */
	public static function enqueue( $hook ) {
		if ( 'upload.php' !== $hook ) {
			return;
		}

		self::enqueue_assets();
	}

	/**
	 * Media modal (post/page editors, wp.media pickers).
	 *
	 * @return void
	 */
	public static function enqueue_media_assets() {
		if ( function_exists( 'is_admin' ) && ! is_admin() ) {
			return;
		}

		self::enqueue_assets();
	}

	/**
	 * @return void
	 */
	private static function enqueue_assets() {
		if ( ! self::current_user_can_manage() ) {
			return;
		}

		$config = Plugin::instance() ? Plugin::instance()->config() : null;
		if ( null === $config ) {
			return;
		}

		$asset_path = self::trailingslash( $config->asset_path() );
		$asset_url  = self::trailingslash( $config->asset_url() );
		$asset_file = $asset_path . 'media-library.asset.php';

		if ( '' === $asset_path || '' === $asset_url || ! is_readable( $asset_file ) ) {
			return;
		}

		$asset = include $asset_file;
		if ( ! is_array( $asset ) ) {
			$asset = array();
		}

		$dependencies = isset( $asset['dependencies'] ) && is_array( $asset['dependencies'] )
			? $asset['dependencies']
			: array( 'wp-element', 'wp-api-fetch', 'wp-i18n', 'wp-components' );
		$version      = isset( $asset['version'] ) ? (string) $asset['version'] : WPCHILL_FOLDERS_VERSION;
		$mode         = self::library_mode();
		$is_upload    = false;
		if ( function_exists( 'get_current_screen' ) ) {
			$screen    = get_current_screen();
			$is_upload = $screen && 'upload' === $screen->id;
		}

		if ( $is_upload && 'grid' === $mode ) {
			$dependencies[] = 'media-grid';
		}
		$dependencies[] = 'media-views';

		if ( function_exists( 'wp_enqueue_script' ) ) {
			if ( $is_upload && 'grid' === $mode ) {
				wp_enqueue_script( 'media-grid' );
				self::prime_grid_query_vars();
			}

			wp_enqueue_script(
				'wpchill-folders-media-library',
				$asset_url . 'media-library.js',
				array_values( array_unique( $dependencies ) ),
				$version,
				true
			);

			if ( function_exists( 'wp_add_inline_script' ) && function_exists( 'wp_json_encode' ) ) {
				wp_add_inline_script(
					'wpchill-folders-media-library',
					'window.wpchillFoldersMediaLibrary = ' . wp_json_encode( self::boot_data() ) . ';',
					'before'
				);
			} elseif ( function_exists( 'wp_localize_script' ) ) {
				wp_localize_script(
					'wpchill-folders-media-library',
					'wpchillFoldersMediaLibrary',
					self::boot_data()
				);
			}
		}

		if ( function_exists( 'wp_enqueue_style' ) && is_readable( $asset_path . 'media-library.css' ) ) {
			wp_enqueue_style(
				'wpchill-folders-media-library',
				$asset_url . 'media-library.css',
				array( 'dashicons' ),
				$version
			);
		}
	}

	/**
	 * Script data for the Media Library sidebar (localize + CLI tests).
	 *
	 * @return array
	 */
	public static function boot_data() {
		$storage       = false;
		$folders       = false;
		$folders_url   = '';
		$source_groups = array();
		$row_actions   = array(
			'media_folder'  => array(),
			'remote_prefix' => array(),
		);

		if ( Plugin::is_loaded() ) {
			$plugin  = Plugin::instance();
			$storage = $plugin->config()->storage();
			$folders = $plugin->config()->folders();
			$folders_url = $plugin->config()->folders_upsell_url();
			if ( $storage ) {
				$payload       = Source_Groups_Controller::get_source_groups_payload();
				$source_groups = isset( $payload['groups'] ) && is_array( $payload['groups'] )
					? $payload['groups']
					: array();
			}
			$row_actions['media_folder']  = $plugin->row_actions()->for_slot( 'media_folder' );
			$row_actions['remote_prefix'] = $plugin->row_actions()->for_slot( 'remote_prefix' );
		}

		$mode = self::library_mode();

		return array(
			'restUrl'       => function_exists( 'rest_url' )
				? rest_url( WPCHILL_FOLDERS_REST_NAMESPACE . '/' )
				: '/wp-json/' . WPCHILL_FOLDERS_REST_NAMESPACE . '/',
			'restNonce'     => function_exists( 'wp_create_nonce' ) ? wp_create_nonce( 'wp_rest' ) : '',
			'uploadUrl'     => function_exists( 'admin_url' ) ? admin_url( 'async-upload.php' ) : '',
			'uploadNonce'   => function_exists( 'wp_create_nonce' ) ? wp_create_nonce( 'media-form' ) : '',
			'initialFolder' => (string) self::folder_from_request(),
			'libraryMode'   => $mode,
			'userId'        => function_exists( 'get_current_user_id' ) ? (int) get_current_user_id() : 0,
			'storage'          => $storage,
			'folders'          => $folders,
			'foldersUpsellUrl' => $folders_url,
			'sourceGroups'     => $source_groups,
			'rowActions'    => $row_actions,
		);
	}

	/**
	 * @param array $query Attachment query args from ajax.
	 * @return array
	 */
	public static function filter_ajax_query_attachments_args( $query ) {
		if ( ! is_array( $query ) ) {
			$query = array();
		}

		$request_query = array();
		if ( isset( $_REQUEST['query'] ) && is_array( $_REQUEST['query'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			$request_query = function_exists( 'wp_unslash' ) ? wp_unslash( $_REQUEST['query'] ) : $_REQUEST['query']; // phpcs:ignore WordPress.Security.NonceVerification.Recommended,WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
		}

		$folder = self::folder_from_ajax_query( $query, $request_query );
		$query  = self::query_filter()->strip_folder_arg( $query );

		return self::query_filter()->apply( $query, $folder );
	}

	/**
	 * Core query-attachments intersects allowed keys before ajax_query_attachments_args,
	 * so wpchill_folder must be read from the raw request query.
	 *
	 * @param array $query         Query args after WP's key allow-list.
	 * @param array $request_query Raw $_REQUEST['query'] (may include wpchill_folder).
	 * @return string|int
	 */
	public static function folder_from_ajax_query( array $query, array $request_query ) {
		$raw = '';
		if ( isset( $request_query['wpchill_folder'] ) ) {
			$raw = $request_query['wpchill_folder'];
		} elseif ( isset( $query['wpchill_folder'] ) ) {
			$raw = $query['wpchill_folder'];
		}

		if ( function_exists( 'sanitize_text_field' ) && is_string( $raw ) ) {
			$raw = sanitize_text_field( $raw );
		}

		return self::query_filter()->normalize_folder( $raw );
	}

	/**
	 * REST `GET /wp/v2/media?wpchill_folder=` uses the same All / Uncategorized /
	 * media folder semantics as the media modal's ajax query.
	 *
	 * @param array  $args    WP_Query args built by the attachments controller.
	 * @param object $request REST request (anything with get_param()).
	 * @return array
	 */
	public static function filter_rest_attachment_query( $args, $request ) {
		if ( ! is_array( $args ) || ! is_object( $request ) || ! method_exists( $request, 'get_param' ) ) {
			return $args;
		}

		$raw = $request->get_param( 'wpchill_folder' );
		if ( null === $raw || '' === $raw ) {
			return $args;
		}

		return self::query_filter()->apply( $args, self::query_filter()->normalize_folder( $raw ) );
	}

	/**
	 * Declare `wpchill_folder` on the media collection so REST validates it.
	 *
	 * @param array $params Collection params.
	 * @return array
	 */
	public static function filter_rest_attachment_collection_params( $params ) {
		if ( ! is_array( $params ) ) {
			$params = array();
		}

		$params['wpchill_folder'] = array(
			'description'       => 'Limit to a media folder: all, uncategorized, or a media folder id.',
			'type'              => 'string',
			'sanitize_callback' => 'sanitize_text_field',
		);

		return $params;
	}

	/**
	 * @param \WP_Query $query Query.
	 * @return void
	 */
	public static function filter_main_attachment_query( $query ) {
		if ( ! is_object( $query ) || ! method_exists( $query, 'is_main_query' ) || ! method_exists( $query, 'set' ) ) {
			return;
		}

		if ( function_exists( 'is_admin' ) && ! is_admin() ) {
			return;
		}

		if ( ! $query->is_main_query() ) {
			return;
		}

		global $pagenow;
		if ( ! isset( $pagenow ) || 'upload.php' !== $pagenow ) {
			return;
		}

		$folder = self::folder_from_request();
		if ( 'all' === self::query_filter()->normalize_folder( $folder ) ) {
			return;
		}

		$args = self::query_filter()->apply(
			array(
				'post__in'     => $query->get( 'post__in' ),
				'post__not_in' => $query->get( 'post__not_in' ),
			),
			$folder
		);

		if ( isset( $args['post__in'] ) ) {
			$query->set( 'post__in', $args['post__in'] );
		}
		if ( isset( $args['post__not_in'] ) ) {
			$query->set( 'post__not_in', $args['post__not_in'] );
		}
	}

	/**
	 * Persist folder view across list-table search/pagination.
	 *
	 * @return void
	 */
	public static function render_list_table_folder_field() {
		if ( ! function_exists( 'get_current_screen' ) ) {
			return;
		}

		$screen = get_current_screen();
		if ( ! $screen || 'upload' !== $screen->id ) {
			return;
		}

		$folder = self::query_filter()->normalize_folder( self::folder_from_request() );
		if ( 'all' === $folder ) {
			return;
		}

		printf(
			'<input type="hidden" name="wpchill_folder" value="%s" />',
			esc_attr( (string) $folder )
		);
	}

	/**
	 * @return string|int
	 */
	public static function folder_from_request() {
		$raw = '';
		if ( isset( $_GET['wpchill_folder'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			$raw = function_exists( 'wp_unslash' ) ? wp_unslash( $_GET['wpchill_folder'] ) : $_GET['wpchill_folder']; // phpcs:ignore WordPress.Security.NonceVerification.Recommended,WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
			if ( function_exists( 'sanitize_text_field' ) ) {
				$raw = sanitize_text_field( $raw );
			}
		}

		return self::query_filter()->normalize_folder( $raw );
	}

	/**
	 * Seed media-grid's initial query with the selected folder view.
	 *
	 * @return void
	 */
	private static function prime_grid_query_vars() {
		if ( ! function_exists( 'wp_add_inline_script' ) ) {
			return;
		}

		$folder = self::query_filter()->normalize_folder( self::folder_from_request() );
		if ( 'all' === $folder ) {
			return;
		}

		$json = function_exists( 'wp_json_encode' ) ? wp_json_encode( (string) $folder ) : '"' . addslashes( (string) $folder ) . '"';
		wp_add_inline_script(
			'media-grid',
			'window._wpMediaGridSettings = window._wpMediaGridSettings || {};' .
			'window._wpMediaGridSettings.queryVars = Object.assign({}, window._wpMediaGridSettings.queryVars || {}, { wpchill_folder: ' . $json . ' });',
			'before'
		);
	}

	/**
	 * @return string
	 */
	private static function library_mode() {
		$mode = 'grid';
		if ( function_exists( 'get_user_option' ) && function_exists( 'get_current_user_id' ) ) {
			$stored = get_user_option( 'media_library_mode', get_current_user_id() );
			if ( is_string( $stored ) && '' !== $stored ) {
				$mode = $stored;
			}
		}
		if ( isset( $_GET['mode'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			$mode = function_exists( 'sanitize_key' )
				? sanitize_key( wp_unslash( $_GET['mode'] ) ) // phpcs:ignore WordPress.Security.NonceVerification.Recommended,WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
				: (string) $_GET['mode']; // phpcs:ignore WordPress.Security.NonceVerification.Recommended,WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
		}
		return in_array( $mode, array( 'grid', 'list' ), true ) ? $mode : 'grid';
	}

	/**
	 * @return bool
	 */
	private static function current_user_can_manage() {
		$capability = 'upload_files';
		if ( Plugin::is_loaded() ) {
			$capability = Plugin::instance()->config()->capability();
		}
		if ( function_exists( 'current_user_can' ) ) {
			return current_user_can( $capability );
		}
		return true;
	}

	/**
	 * @param string $path Path or URL.
	 * @return string
	 */
	private static function trailingslash( $path ) {
		$path = (string) $path;
		if ( '' === $path ) {
			return '';
		}
		if ( function_exists( 'trailingslashit' ) ) {
			return trailingslashit( $path );
		}
		return rtrim( $path, '/\\' ) . '/';
	}
}
