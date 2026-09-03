<?php
/**
 * Library bootstrap singleton.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders;

defined( 'ABSPATH' ) || exit;

/**
 * Class Plugin
 */
final class Plugin {

	/**
	 * @var self|null
	 */
	private static $instance = null;

	/**
	 * @var Config
	 */
	private $config;

	/**
	 * @param Config $config Host config.
	 */
	private function __construct( Config $config ) {
		$this->config = $config;
	}

	/**
	 * Boot once. Subsequent calls return false.
	 *
	 * @param array $config Host config.
	 * @return bool
	 */
	public static function init( array $config ) {
		if ( null !== self::$instance ) {
			return false;
		}

		self::$instance = new self( Config::from_array( $config ) );
		self::$instance->register_hooks();

		return true;
	}

	/**
	 * @return bool
	 */
	public static function is_loaded() {
		return null !== self::$instance;
	}

	/**
	 * @return self|null
	 */
	public static function instance() {
		return self::$instance;
	}

	/**
	 * @return Config
	 */
	public function config() {
		return $this->config;
	}

	/**
	 * @return void
	 */
	private function register_hooks() {
		if ( ! function_exists( 'add_action' ) ) {
			return;
		}

		add_action( 'init', array( Schema::class, 'maybe_install' ), 5 );
		add_action( 'rest_api_init', array( Rest\Status_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Folders_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Memberships_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Objects_Controller::class, 'register_routes' ) );
		Admin\Media_Library::register_hooks();
		Admin\Upload_Into_Folder::register_hooks();
	}
}
