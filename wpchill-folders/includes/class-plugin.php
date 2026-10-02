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
	 * @var Storage\Source_Group_Registry
	 */
	private $source_groups;

	/**
	 * @var Storage\Row_Action_Registry
	 */
	private $row_actions;

	/**
	 * @param Config $config Host config.
	 */
	private function __construct( Config $config ) {
		$this->config        = $config;
		$this->source_groups = new Storage\Source_Group_Registry( $config->storage() );
		$this->row_actions   = new Storage\Row_Action_Registry();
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
	 * @return Storage\Source_Group_Registry
	 */
	public function source_groups() {
		return $this->source_groups;
	}

	/**
	 * @return Storage\Row_Action_Registry
	 */
	public function row_actions() {
		return $this->row_actions;
	}

	/**
	 * @return void
	 */
	private function register_hooks() {
		if ( ! function_exists( 'add_action' ) ) {
			return;
		}

		add_action( 'init', array( Schema::class, 'maybe_install' ), 5 );
		Usage\Usage_Service::register_hooks();
		add_action( 'rest_api_init', array( Rest\Status_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Folders_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Memberships_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Favorites_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Objects_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Usage_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\File_Ops_Controller::class, 'register_routes' ) );
		add_action( 'rest_api_init', array( Rest\Import_Controller::class, 'register_routes' ) );
		if ( $this->config->folders() ) {
			add_action( 'rest_api_init', array( Rest\Collections_Controller::class, 'register_routes' ) );
			add_action( 'rest_api_init', array( Rest\Folder_Parity_Controller::class, 'register_routes' ) );
			add_action( 'rest_api_init', array( Rest\Discovery_Controller::class, 'register_routes' ) );
		}
		add_action( 'wpchill_folders_expire_transfer', array( Storage\Folder_Transfer_State::class, 'expire' ) );
		if ( $this->config->storage() ) {
			$this->maybe_load_action_scheduler();
			add_action( 'rest_api_init', array( Rest\Source_Groups_Controller::class, 'register_routes' ) );
			add_action( 'rest_api_init', array( Rest\Cloud_Delete_Controller::class, 'register_routes' ) );
			add_action( 'rest_api_init', array( Rest\Connections_Controller::class, 'register_routes' ) );
			add_action( 'rest_api_init', array( Rest\Folder_Transfers_Controller::class, 'register_routes' ) );
			add_action(
				Storage\Folder_Transfer_Service::HOOK_PROCESS,
				array( Rest\Folder_Transfers_Controller::class, 'process_hook' )
			);
			Admin\Folders_Settings::register_hooks();
			Storage\Attachment_Url_Rewriter::register(
				Rest\Source_Groups_Controller::provider_maps(),
				Rest\Connections_Controller::service()
			);
		}
		Admin\Folders_Workspace::register_hooks();
		Admin\Media_Library::register_hooks();
		Admin\Upload_Into_Folder::register_hooks();
		Admin\Attachment_Location::register_hooks();
	}

	/**
	 * Vendor Action Scheduler inside the Folders copy unit (no Modula import).
	 *
	 * @return void
	 */
	private function maybe_load_action_scheduler() {
		if ( function_exists( 'as_enqueue_async_action' ) ) {
			return;
		}
		// Minimal CLI harnesses define ABSPATH as a non-path; skip until WordPress is real.
		if ( ! defined( 'ABSPATH' ) || ! is_string( ABSPATH ) || ! is_dir( ABSPATH ) ) {
			return;
		}
		$file = WPCHILL_FOLDERS_PATH . 'includes/libraries/action-scheduler/action-scheduler.php';
		if ( is_readable( $file ) ) {
			require_once $file;
		}
	}
}
