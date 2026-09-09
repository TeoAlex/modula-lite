<?php
/**
 * Map REST folder views onto WP attachment query args.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Admin;

use WPChill\Folders\Folders\Folder_Repository;
use WPChill\Folders\Memberships\Membership_Repository;
use WPChill\Folders\Plugin;
use WPChill\Folders\Rest\Source_Groups_Controller;

defined( 'ABSPATH' ) || exit;

/**
 * Class Attachment_Query_Filter
 */
final class Attachment_Query_Filter {

	/**
	 * @var Membership_Repository
	 */
	private $memberships;

	/**
	 * @var Folder_Repository
	 */
	private $folders;

	/**
	 * @param Membership_Repository $memberships Membership store.
	 * @param Folder_Repository     $folders     Folder store.
	 */
	public function __construct( Membership_Repository $memberships, Folder_Repository $folders ) {
		$this->memberships = $memberships;
		$this->folders     = $folders;
	}

	/**
	 * Apply All / Uncategorized / media folder id to attachment query args.
	 *
	 * Semantics match REST GET /objects?folder=.
	 *
	 * @param array      $query_args WP_Query-style args.
	 * @param string|int $folder     all|uncategorized|folder id.
	 * @return array
	 */
	public function apply( array $query_args, $folder ) {
		if ( $this->is_storage_organizer_view( $folder ) ) {
			$query_args['post__in'] = array( 0 );
			return $query_args;
		}

		$folder = $this->normalize_folder( $folder );

		if ( 'all' === $folder ) {
			return $query_args;
		}

		if ( 'uncategorized' === $folder ) {
			return $this->apply_uncategorized( $query_args );
		}

		return $this->apply_folder( $query_args, (int) $folder );
	}

	/**
	 * Drop the library query flag so WP_Query does not see it.
	 *
	 * @param array $query_args Query args that may include wpchill_folder.
	 * @return array
	 */
	public function strip_folder_arg( array $query_args ) {
		unset( $query_args['wpchill_folder'] );
		return $query_args;
	}

	/**
	 * @param array $query_args Query args.
	 * @param int   $folder_id  Media folder id.
	 * @return array
	 */
	private function apply_folder( array $query_args, $folder_id ) {
		$ids = array();
		if ( $folder_id > 0 && null !== $this->folders->find( $folder_id ) ) {
			$ids = array_map( 'intval', $this->memberships->object_ids_in_folder( $folder_id, 'attachment' ) );
		}

		if ( ! empty( $query_args['post__in'] ) ) {
			$existing = array_map( 'intval', (array) $query_args['post__in'] );
			$ids      = array_values( array_intersect( $existing, $ids ) );
		}

		$query_args['post__in'] = empty( $ids ) ? array( 0 ) : $ids;
		return $query_args;
	}

	/**
	 * @param array $query_args Query args.
	 * @return array
	 */
	private function apply_uncategorized( array $query_args ) {
		$assigned = array_map( 'intval', array_keys( $this->memberships->folder_map_for_type( 'attachment' ) ) );
		if ( empty( $assigned ) ) {
			return $query_args;
		}

		if ( ! empty( $query_args['post__in'] ) ) {
			$kept                   = array_values( array_diff( array_map( 'intval', (array) $query_args['post__in'] ), $assigned ) );
			$query_args['post__in'] = empty( $kept ) ? array( 0 ) : $kept;
			return $query_args;
		}

		$existing                   = isset( $query_args['post__not_in'] ) ? array_map( 'intval', (array) $query_args['post__not_in'] ) : array();
		$query_args['post__not_in'] = array_values( array_unique( array_merge( $existing, $assigned ) ) );
		return $query_args;
	}

	/**
	 * @param mixed $folder Raw folder view.
	 * @return string|int
	 */
	public function normalize_folder( $folder ) {
		if ( is_int( $folder ) ) {
			return $folder > 0 ? $folder : 'all';
		}

		if ( is_string( $folder ) ) {
			$trimmed = strtolower( trim( $folder ) );
			if ( 'all' === $trimmed || 'uncategorized' === $trimmed ) {
				return $trimmed;
			}
			if ( ctype_digit( $trimmed ) ) {
				$id = (int) $trimmed;
				return $id > 0 ? $id : 'all';
			}
		}

		return 'all';
	}

	/**
	 * Source group / remote prefix views are not media folders. Until ingest,
	 * browsing them must not show the previous media-folder attachment query.
	 *
	 * @param mixed $folder Raw view.
	 * @return bool
	 */
	private function is_storage_organizer_view( $folder ) {
		if ( ! is_string( $folder ) || '' === $folder ) {
			return false;
		}
		if ( ! class_exists( '\WPChill\Folders\Plugin', false ) || ! Plugin::is_loaded() ) {
			return false;
		}
		if ( ! Plugin::instance()->config()->storage() ) {
			return false;
		}

		$payload = Source_Groups_Controller::get_source_groups_payload();
		$groups  = isset( $payload['groups'] ) && is_array( $payload['groups'] ) ? $payload['groups'] : array();
		foreach ( $groups as $group ) {
			$id = isset( $group['id'] ) ? (string) $group['id'] : '';
			if ( '' === $id ) {
				continue;
			}
			if ( $folder === $id || 0 === strpos( $folder, $id . '::' ) ) {
				return true;
			}
		}

		return false;
	}
}
