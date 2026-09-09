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
			add_filter( 'image_downsize', array( __CLASS__, 'filter_image_downsize' ), 10, 3 );
			add_filter( 'wp_get_original_image_url', array( __CLASS__, 'filter_original_image_url' ), 10, 2 );
		}
	}

	/**
	 * @param string|false $url           Current URL.
	 * @param int          $attachment_id Attachment id.
	 * @return string|false
	 */
	public static function filter_attachment_url( $url, $attachment_id ) {
		$provider_url = self::provider_public_url( (int) $attachment_id );
		return '' !== $provider_url ? $provider_url : $url;
	}

	/**
	 * @param bool|array   $downsize      Current downsize (false to let core continue).
	 * @param int          $attachment_id Attachment id.
	 * @param string|int[] $size          Size name or [width, height].
	 * @return bool|array
	 */
	public static function filter_image_downsize( $downsize, $attachment_id, $size ) {
		if ( false !== $downsize ) {
			return $downsize;
		}

		$url = self::provider_public_url( (int) $attachment_id );
		if ( '' === $url ) {
			return $downsize;
		}

		$width           = 0;
		$height          = 0;
		$is_intermediate = false;
		$meta            = function_exists( 'get_post_meta' )
			? get_post_meta( (int) $attachment_id, '_wp_attachment_metadata', true )
			: array();

		if ( is_array( $meta ) ) {
			$width  = isset( $meta['width'] ) ? (int) $meta['width'] : 0;
			$height = isset( $meta['height'] ) ? (int) $meta['height'] : 0;
			if ( is_string( $size ) && 'full' !== $size && isset( $meta['sizes'][ $size ] ) && is_array( $meta['sizes'][ $size ] ) ) {
				$size_meta = $meta['sizes'][ $size ];
				$file      = isset( $size_meta['file'] ) ? (string) $size_meta['file'] : '';
				if ( '' !== $file ) {
					$url             = self::replace_url_basename( $url, $file );
					$is_intermediate = true;
				}
				if ( isset( $size_meta['width'] ) ) {
					$width = (int) $size_meta['width'];
				}
				if ( isset( $size_meta['height'] ) ) {
					$height = (int) $size_meta['height'];
				}
			}
		}

		return array( $url, $width, $height, $is_intermediate );
	}

	/**
	 * @param string|false $url           Current original URL.
	 * @param int          $attachment_id Attachment id.
	 * @return string|false
	 */
	public static function filter_original_image_url( $url, $attachment_id ) {
		$rewritten = self::filter_attachment_url( $url, $attachment_id );
		if ( ! is_string( $rewritten ) || '' === $rewritten ) {
			return $url;
		}

		$meta = function_exists( 'get_post_meta' )
			? get_post_meta( (int) $attachment_id, '_wp_attachment_metadata', true )
			: array();
		if ( is_array( $meta ) && ! empty( $meta['original_image'] ) ) {
			$rewritten = self::replace_url_basename( $rewritten, (string) $meta['original_image'] );
		}

		return $rewritten;
	}

	/**
	 * @param int $attachment_id Attachment id.
	 * @return string Empty when this attachment is not on a storage connection.
	 */
	private static function provider_public_url( $attachment_id ) {
		if ( null === self::$maps || null === self::$connections || $attachment_id < 1 ) {
			return '';
		}

		$map = self::$maps->find_by_attachment( $attachment_id );
		if ( null === $map ) {
			return '';
		}

		$connection = self::$connections->find( (string) $map['connection_id'] );
		if ( null === $connection ) {
			return '';
		}

		$provider_url = S3_Compatible_Request::public_object_url( $connection, (string) $map['key'] );
		return is_string( $provider_url ) ? $provider_url : '';
	}

	/**
	 * @param string $url  Absolute URL.
	 * @param string $file Replacement basename.
	 * @return string
	 */
	private static function replace_url_basename( $url, $file ) {
		$path = function_exists( 'wp_parse_url' ) ? wp_parse_url( $url, PHP_URL_PATH ) : parse_url( $url, PHP_URL_PATH );
		$base = function_exists( 'wp_basename' )
			? wp_basename( is_string( $path ) ? $path : $url )
			: basename( is_string( $path ) ? $path : $url );
		if ( ! is_string( $base ) || '' === $base ) {
			return $url;
		}
		return str_replace( $base, $file, $url );
	}
}
