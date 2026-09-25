<?php
/**
 * Discovery application service: unused and content-hash duplicates.
 *
 * Listing only — does not delete, merge, empty trash, or rewrite URLs.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Discovery;

use WPChill\Folders\Objects\Foldable_Object_Provider;
use WPChill\Folders\Usage\Usage_Service;

defined( 'ABSPATH' ) || exit;

/**
 * Class Discovery_Service
 */
final class Discovery_Service {

	/**
	 * @var Usage_Service
	 */
	private $usage;

	/**
	 * @param Usage_Service $usage Attachment usage index.
	 */
	public function __construct( Usage_Service $usage ) {
		$this->usage = $usage;
	}

	/**
	 * Foldable objects with zero known attachment usage.
	 *
	 * @param Foldable_Object_Provider $objects     Object listing.
	 * @param string                   $object_type Object type.
	 * @return array[] Rows with object_id, object_type, usage_count.
	 */
	public function list_unused( Foldable_Object_Provider $objects, $object_type = 'attachment' ) {
		$out = array();
		foreach ( $objects->list_objects( $object_type ) as $row ) {
			$object_id = isset( $row['object_id'] ) ? (int) $row['object_id'] : 0;
			if ( $object_id <= 0 ) {
				continue;
			}
			$count = $this->usage->count( $object_id );
			if ( $count > 0 ) {
				continue;
			}
			$out[] = array(
				'object_id'   => $object_id,
				'object_type' => isset( $row['object_type'] ) ? (string) $row['object_type'] : (string) $object_type,
				'usage_count' => 0,
			);
		}
		return $out;
	}

	/**
	 * Groups of attachments that share the same file-content hash.
	 *
	 * @param Attachment_Content_Hasher $hasher         Content hasher.
	 * @param int[]                     $attachment_ids Candidate attachment ids.
	 * @return array[] Each { hash: string, object_ids: int[] } with 2+ members.
	 */
	public function list_duplicate_groups( Attachment_Content_Hasher $hasher, array $attachment_ids ) {
		$buckets = array();
		foreach ( $attachment_ids as $attachment_id ) {
			$id = (int) $attachment_id;
			if ( $id <= 0 ) {
				continue;
			}
			$hash = $hasher->hash( $id );
			if ( ! is_string( $hash ) || '' === $hash ) {
				continue;
			}
			if ( ! isset( $buckets[ $hash ] ) ) {
				$buckets[ $hash ] = array();
			}
			$buckets[ $hash ][ $id ] = true;
		}

		$groups = array();
		foreach ( $buckets as $hash => $id_map ) {
			$ids = array_map( 'intval', array_keys( $id_map ) );
			sort( $ids );
			if ( count( $ids ) < 2 ) {
				continue;
			}
			$groups[] = array(
				'hash'       => (string) $hash,
				'object_ids' => $ids,
			);
		}

		usort(
			$groups,
			static function ( $a, $b ) {
				return strcmp( (string) $a['hash'], (string) $b['hash'] );
			}
		);

		return $groups;
	}
}
