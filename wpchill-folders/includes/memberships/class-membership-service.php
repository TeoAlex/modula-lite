<?php
/**
 * Membership application service (REST façade).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Memberships;

use WPChill\Folders\Favorites\Favorite_Repository;
use WPChill\Folders\Folders\Folder_Repository;
use WPChill\Folders\Objects\Foldable_Object_Provider;

defined( 'ABSPATH' ) || exit;

/**
 * Class Membership_Service
 */
final class Membership_Service {

	/**
	 * @var Membership_Repository
	 */
	private $memberships;

	/**
	 * @var Folder_Repository
	 */
	private $folders;

	/**
	 * @var Foldable_Object_Provider
	 */
	private $objects;

	/**
	 * @var Favorite_Repository|null
	 */
	private $favorites = null;

	/**
	 * @param Membership_Repository    $memberships Membership store.
	 * @param Folder_Repository        $folders     Folder store.
	 * @param Foldable_Object_Provider $objects     Foldable object listing.
	 */
	public function __construct(
		Membership_Repository $memberships,
		Folder_Repository $folders,
		Foldable_Object_Provider $objects
	) {
		$this->memberships = $memberships;
		$this->folders     = $folders;
		$this->objects     = $objects;
	}

	/**
	 * Optional favorites store for Favorites view and is_favorite flags.
	 *
	 * @param Favorite_Repository $favorites Favorites store.
	 * @return void
	 */
	public function set_favorites( Favorite_Repository $favorites ) {
		$this->favorites = $favorites;
	}

	/** Current single media folder location, without scanning the organizer. */
	public function folder_for_object( $object_id, $object_type = 'attachment' ) {
		return $this->memberships->folder_for_object( $object_id, $object_type );
	}

	/**
	 * Assign or move an object into a media folder (single-folder UX).
	 *
	 * @param array $input folder_id, object_id, object_type (optional).
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function assign( array $input ) {
		$folder_id   = isset( $input['folder_id'] ) ? (int) $input['folder_id'] : 0;
		$object_id   = isset( $input['object_id'] ) ? (int) $input['object_id'] : 0;
		$object_type = isset( $input['object_type'] ) ? (string) $input['object_type'] : 'attachment';

		if ( $folder_id <= 0 || $object_id <= 0 ) {
			return $this->error( 'wpchill_folders_invalid_membership', 'folder_id and object_id are required.' );
		}

		if ( null === $this->folders->find( $folder_id ) ) {
			return $this->error( 'wpchill_folders_not_found', 'Media folder not found.', 404 );
		}

		$this->memberships->assign( $folder_id, $object_id, $object_type );

		return $this->present( $object_id, $object_type, $folder_id );
	}

	/**
	 * Clear membership for an object (Uncategorized / single-folder UX).
	 *
	 * @param array $input object_id (required), object_type (optional, default attachment).
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function unassign( array $input ) {
		$object_id   = isset( $input['object_id'] ) ? (int) $input['object_id'] : 0;
		$object_type = isset( $input['object_type'] ) ? (string) $input['object_type'] : 'attachment';

		if ( $object_id <= 0 ) {
			return $this->error( 'wpchill_folders_invalid_membership', 'object_id is required.' );
		}

		$this->memberships->clear_for_object( $object_id, $object_type );

		return $this->present( $object_id, $object_type, null );
	}

	/**
	 * List objects for All, Uncategorized, Favorites, or a folder id.
	 *
	 * @param string|int $folder      all|uncategorized|favorites|folder id.
	 * @param string     $object_type Object type.
	 * @return array[]
	 */
	public function list_objects( $folder, $object_type = 'attachment' ) {
		$folder = is_string( $folder ) ? strtolower( trim( $folder ) ) : $folder;

		if ( 'all' === $folder ) {
			return $this->list_all( $object_type );
		}

		if ( 'uncategorized' === $folder ) {
			return $this->list_uncategorized( $object_type );
		}

		if ( 'favorites' === $folder ) {
			return $this->list_favorites( $object_type );
		}

		$folder_id = (int) $folder;
		if ( $folder_id <= 0 ) {
			return array();
		}

		if ( null === $this->folders->find( $folder_id ) ) {
			return array();
		}

		$ids = $this->memberships->object_ids_in_folder( $folder_id, $object_type );
		$out = array();
		foreach ( $ids as $object_id ) {
			$out[] = $this->present( $object_id, $object_type, $folder_id );
		}
		return $out;
	}

	/**
	 * Build REST list payload with folder filter echo and optional pagination.
	 *
	 * @param string|int $folder      all|uncategorized|favorites|folder id.
	 * @param string     $object_type Object type.
	 * @param int        $page        1-based page (0 = return all, no paging meta).
	 * @param int        $per_page    Page size when page >= 1.
	 * @return array{folder:string|int,object_type:string,objects:array[],total?:int,page?:int,per_page?:int}
	 */
	public function list_payload( $folder, $object_type = 'attachment', $page = 0, $per_page = 40 ) {
		$normalized = $this->normalize_folder_param( $folder );
		$objects    = $this->list_objects( $normalized, $object_type );
		$total      = count( $objects );
		$page       = (int) $page;
		$per_page   = (int) $per_page;

		$payload = array(
			'folder'      => $normalized,
			'object_type' => (string) $object_type,
			'objects'     => $objects,
		);

		if ( $page >= 1 ) {
			if ( $per_page < 1 ) {
				$per_page = 40;
			}
			if ( $per_page > 200 ) {
				$per_page = 200;
			}
			$offset             = ( $page - 1 ) * $per_page;
			$payload['objects'] = array_slice( $objects, $offset, $per_page );
			$payload['total']   = $total;
			$payload['page']    = $page;
			$payload['per_page'] = $per_page;
		}

		return $payload;
	}

	/**
	 * Wrap a nested media folder tree with media folder counts.
	 *
	 * Direct membership only. Does not list foldable objects.
	 *
	 * @param array[] $tree        Nested media folder nodes.
	 * @param string  $object_type Object type.
	 * @return array{tree:array[],all_count:int,uncategorized_count:int}
	 */
	public function tree_payload( array $tree, $object_type = 'attachment' ) {
		$object_type = (string) $object_type;
		$by_folder   = $this->memberships->counts_by_folder( $object_type );
		$assigned    = array_map( 'intval', array_keys( $this->memberships->folder_map_for_type( $object_type ) ) );

		$payload = array(
			'tree'                => $this->with_object_counts( $tree, $by_folder ),
			'all_count'           => $this->objects->count_objects( $object_type ),
			'uncategorized_count' => $this->objects->count_objects_not_in( $assigned, $object_type ),
		);

		if ( null !== $this->favorites ) {
			$payload['favorites_count'] = $this->favorites->count( $object_type );
		}

		return $payload;
	}

	/**
	 * @param array[]          $nodes     Nested media folder nodes.
	 * @param array<int,int>   $by_folder folder_id => direct membership count.
	 * @return array[]
	 */
	private function with_object_counts( array $nodes, array $by_folder ) {
		$out = array();
		foreach ( $nodes as $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}
			$id                   = isset( $node['id'] ) ? (int) $node['id'] : 0;
			$node['object_count'] = ( $id > 0 && isset( $by_folder[ $id ] ) ) ? (int) $by_folder[ $id ] : 0;
			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				$node['children'] = $this->with_object_counts( $node['children'], $by_folder );
			}
			$out[] = $node;
		}
		return $out;
	}

	/**
	 * @param string $object_type Object type.
	 * @return array[]
	 */
	private function list_all( $object_type ) {
		$map = $this->memberships->folder_map_for_type( $object_type );
		$out = array();
		foreach ( $this->objects->list_objects( $object_type ) as $row ) {
			$object_id = (int) $row['object_id'];
			$folder_id = isset( $map[ $object_id ] ) ? (int) $map[ $object_id ] : null;
			$out[]       = $this->present( $object_id, $object_type, $folder_id );
		}
		return $out;
	}

	/**
	 * @param string $object_type Object type.
	 * @return array[]
	 */
	private function list_uncategorized( $object_type ) {
		$map = $this->memberships->folder_map_for_type( $object_type );
		$out = array();
		foreach ( $this->objects->list_objects( $object_type ) as $row ) {
			$object_id = (int) $row['object_id'];
			if ( isset( $map[ $object_id ] ) ) {
				continue;
			}
			$out[] = $this->present( $object_id, $object_type, null );
		}
		return $out;
	}

	/**
	 * @param string $object_type Object type.
	 * @return array[]
	 */
	private function list_favorites( $object_type ) {
		if ( null === $this->favorites ) {
			return array();
		}

		$map = $this->memberships->folder_map_for_type( $object_type );
		$out = array();
		foreach ( $this->favorites->object_ids( $object_type ) as $object_id ) {
			$folder_id = isset( $map[ $object_id ] ) ? (int) $map[ $object_id ] : null;
			$out[]     = $this->present( $object_id, $object_type, $folder_id );
		}
		return $out;
	}

	/**
	 * @param int         $object_id   Object id.
	 * @param string      $object_type Object type.
	 * @param int|null    $folder_id   Folder id or null.
	 * @return array
	 */
	private function present( $object_id, $object_type, $folder_id ) {
		$row = array(
			'object_id'   => (int) $object_id,
			'object_type' => (string) $object_type,
			'folder_id'   => null === $folder_id ? null : (int) $folder_id,
		);

		if ( null !== $this->favorites ) {
			$row['is_favorite'] = $this->favorites->is_favorite( $object_id, $object_type );
		}

		return $row;
	}

	/**
	 * @param string|int $folder Folder param.
	 * @return string|int
	 */
	private function normalize_folder_param( $folder ) {
		if ( is_string( $folder ) ) {
			$lower = strtolower( trim( $folder ) );
			if ( 'all' === $lower || 'uncategorized' === $lower || 'favorites' === $lower ) {
				return $lower;
			}
		}
		return (int) $folder;
	}

	/**
	 * @param string $code    Error code.
	 * @param string $message Message.
	 * @param int    $status  HTTP status.
	 * @return \WP_Error|array{code:string,message:string,data?:array}
	 */
	private function error( $code, $message, $status = 400 ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message, array( 'status' => $status ) );
		}
		return array(
			'code'    => $code,
			'message' => $message,
			'data'    => array( 'status' => $status ),
		);
	}
}
