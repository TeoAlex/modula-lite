<?php
/**
 * Put object bytes onto a storage connection.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Object_Store
 */
interface Object_Store {

	/**
	 * @param array  $connection   Connection fields.
	 * @param string $key          Remote object key.
	 * @param string $body         Object bytes.
	 * @param string $content_type MIME type.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public function put( array $connection, $key, $body, $content_type = '' );

	/**
	 * @param array  $connection Connection fields.
	 * @param string $key        Remote object key.
	 * @return string|\WP_Error|array{code:string,message:string} Object body, or error.
	 */
	public function get( array $connection, $key );

	/**
	 * @param array  $connection Connection fields.
	 * @param string $key        Remote object key.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public function delete( array $connection, $key );
}
