<?php
/**
 * Attachment content hash contract for duplicate discovery.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Discovery;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Attachment_Content_Hasher
 */
interface Attachment_Content_Hasher {

	/**
	 * Hash of the attachment's file bytes (not the filename).
	 *
	 * @param int $attachment_id Attachment id.
	 * @return string|null Hex digest, or null when unreadable.
	 */
	public function hash( $attachment_id );
}
