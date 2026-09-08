<?php
/**
 * Rewrite attachment URLs for ingested remote objects.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Attachment_Url_Rewriter
 */
final class Attachment_Url_Rewriter {

	/**
	 * @var Provider_Map_Repository|null
	 */
	private static $maps = null;

	/**
	 * @var Connection_Service|null
	 */
	private static $connections = null;

	/**
	 * @param Provider_Map_Repository $maps        Maps.
	 * @param Connection_Service      $connections Connections.
	 * @return void
	 */
	public static function register( Provider_Map_Repository $maps, Connection_Service $connections ) {
		self::$maps        = $maps;
		self::$connections = $connections;

		if ( function_exists( 'add_filter' ) ) {
			add_filter( 'wp_get_attachment_url', array( __CLASS__, 'filter_attachment_url' ), 10, 2 );
		}
	}

	/**
	 * @param string|false $url           Current URL.
	 * @param int          $attachment_id Attachment id.
	 * @return string|false
	 */
	public static function filter_attachment_url( $url, $attachment_id ) {
		if ( null === self::$maps || null === self::$connections ) {
			return $url;
		}

		$map = self::$maps->find_by_attachment( (int) $attachment_id );
		if ( null === $map ) {
			return $url;
		}

		$connection = self::$connections->find( (string) $map['connection_id'] );
		if ( null === $connection ) {
			return $url;
		}

		$provider_url = S3_Compatible_Request::public_object_url( $connection, (string) $map['key'] );
		return '' !== $provider_url ? $provider_url : $url;
	}
}
