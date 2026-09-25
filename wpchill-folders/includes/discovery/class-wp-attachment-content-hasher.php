<?php
/**
 * WordPress attached-file content hasher.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Discovery;

defined( 'ABSPATH' ) || exit;

/**
 * Class Wp_Attachment_Content_Hasher
 */
final class Wp_Attachment_Content_Hasher implements Attachment_Content_Hasher {

	/**
	 * {@inheritdoc}
	 */
	public function hash( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		if ( $attachment_id <= 0 || ! function_exists( 'get_attached_file' ) ) {
			return null;
		}

		$path = get_attached_file( $attachment_id );
		if ( ! is_string( $path ) || '' === $path || ! is_readable( $path ) ) {
			return null;
		}

		$hash = hash_file( 'sha256', $path );
		if ( ! is_string( $hash ) || '' === $hash ) {
			return null;
		}

		return $hash;
	}
}
