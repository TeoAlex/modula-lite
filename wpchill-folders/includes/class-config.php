<?php
/**
 * Host configuration for wpchill-folders.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders;

defined( 'ABSPATH' ) || exit;

/**
 * Class Config
 */
final class Config {

	/**
	 * @var string
	 */
	private $text_domain;

	/**
	 * @var string
	 */
	private $capability;

	/**
	 * @var string
	 */
	private $asset_url;

	/**
	 * @var string
	 */
	private $asset_path;

	/**
	 * @var array
	 */
	private $object_types;

	/**
	 * @var bool
	 */
	private $storage;

	/**
	 * @param array $config Raw host config.
	 */
	private function __construct( array $config ) {
		$this->text_domain  = isset( $config['text_domain'] ) ? (string) $config['text_domain'] : 'wpchill-folders';
		$this->capability   = isset( $config['capability'] ) ? (string) $config['capability'] : 'upload_files';
		$this->asset_url    = isset( $config['asset_url'] ) ? (string) $config['asset_url'] : '';
		$this->asset_path   = isset( $config['asset_path'] ) ? (string) $config['asset_path'] : '';
		$this->object_types = isset( $config['object_types'] ) && is_array( $config['object_types'] )
			? $config['object_types']
			: array( 'attachment' );
		$this->storage      = ! empty( $config['storage'] );
	}

	/**
	 * @param array $config Raw host config.
	 * @return self
	 */
	public static function from_array( array $config ) {
		return new self( $config );
	}

	/**
	 * @return string
	 */
	public function text_domain() {
		return $this->text_domain;
	}

	/**
	 * @return string
	 */
	public function capability() {
		return $this->capability;
	}

	/**
	 * @return string
	 */
	public function asset_url() {
		return $this->asset_url;
	}

	/**
	 * @return string
	 */
	public function asset_path() {
		return $this->asset_path;
	}

	/**
	 * @return array
	 */
	public function object_types() {
		return $this->object_types;
	}

	/**
	 * Host storage entitlement. False: no extra source groups, storage settings, or transfer routes.
	 *
	 * @return bool
	 */
	public function storage() {
		return $this->storage;
	}

	/**
	 * Fixed REST namespace (not host-prefixed).
	 *
	 * @return string
	 */
	public function rest_namespace() {
		return WPCHILL_FOLDERS_REST_NAMESPACE;
	}
}
