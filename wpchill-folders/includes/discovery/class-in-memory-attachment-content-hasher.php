<?php
/**
 * In-memory content hasher (tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Discovery;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Attachment_Content_Hasher
 */
final class In_Memory_Attachment_Content_Hasher implements Attachment_Content_Hasher {

	/**
	 * @var array<int,string>
	 */
	private $hashes;

	/**
	 * @param array<int,string> $hashes Map attachment id => content hash.
	 */
	public function __construct( array $hashes = array() ) {
		$this->hashes = array();
		foreach ( $hashes as $id => $hash ) {
			$this->hashes[ (int) $id ] = (string) $hash;
		}
	}

	/**
	 * {@inheritdoc}
	 */
	public function hash( $attachment_id ) {
		$id = (int) $attachment_id;
		if ( ! isset( $this->hashes[ $id ] ) || '' === $this->hashes[ $id ] ) {
			return null;
		}
		return $this->hashes[ $id ];
	}
}
