<?php
/**
 * In-memory object store (CLI tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Object_Store
 */
final class In_Memory_Object_Store implements Object_Store {

	/**
	 * @var array<string, array{body:string,content_type:string,bucket:string}>
	 */
	public $objects = array();

	/**
	 * {@inheritdoc}
	 */
	public function put( array $connection, $key, $body, $content_type = '' ) {
		$this->objects[ (string) $key ] = array(
			'body'         => (string) $body,
			'content_type' => (string) $content_type,
			'bucket'       => isset( $connection['bucket'] ) ? (string) $connection['bucket'] : '',
		);
		return true;
	}

	/**
	 * {@inheritdoc}
	 */
	public function get( array $connection, $key ) {
		unset( $connection );
		$key = (string) $key;
		if ( ! isset( $this->objects[ $key ] ) ) {
			return array(
				'code'    => 'wpchill_folders_onload_failed',
				'message' => 'Object not found.',
			);
		}
		return (string) $this->objects[ $key ]['body'];
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( array $connection, $key ) {
		unset( $connection );
		unset( $this->objects[ (string) $key ] );
		return true;
	}
}
