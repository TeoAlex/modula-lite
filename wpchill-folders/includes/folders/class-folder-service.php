<?php
/**
 * Media folder application service (REST façade).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Folders;

use WPChill\Folders\Memberships\Membership_Repository;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folder_Service
 */
final class Folder_Service {

	/**
	 * @var Folder_Repository
	 */
	private $repository;

	/**
	 * @var Membership_Repository|null
	 */
	private $memberships;

	/**
	 * @param Folder_Repository              $repository  Repository.
	 * @param Membership_Repository|null $memberships Optional membership store.
	 */
	public function __construct( Folder_Repository $repository, ?Membership_Repository $memberships = null ) {
		$this->repository  = $repository;
		$this->memberships = $memberships;
	}

	/**
	 * @param array $input Input with name and optional parent_id, menu_order.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function create( array $input ) {
		$name = isset( $input['name'] ) ? trim( (string) $input['name'] ) : '';
		if ( '' === $name ) {
			return $this->error( 'wpchill_folders_invalid_name', 'Media folder name is required.' );
		}

		$parent_id = $this->normalize_parent_id(
			array_key_exists( 'parent_id', $input ) ? $input['parent_id'] : null
		);
		if ( is_array( $parent_id ) || ( is_object( $parent_id ) && is_a( $parent_id, 'WP_Error' ) ) ) {
			return $parent_id;
		}

		$slug = function_exists( 'sanitize_title' ) ? sanitize_title( $name ) : strtolower( $name );
		if ( '' === $slug ) {
			$slug = 'folder';
		}

		$row = $this->repository->insert(
			array(
				'name'          => $name,
				'slug'          => $slug,
				'parent_id'     => $parent_id,
				'menu_order'    => isset( $input['menu_order'] ) ? (int) $input['menu_order'] : 0,
				'owner_user_id' => null,
			)
		);

		return $this->present( $row );
	}

	/**
	 * @return array[]
	 */
	public function list_flat() {
		$out = array();
		foreach ( $this->repository->all_flat() as $row ) {
			$out[] = $this->present( $row );
		}
		return $out;
	}

	/**
	 * @return array[]
	 */
	public function list_tree() {
		$by_parent = array();
		foreach ( $this->repository->all_flat() as $row ) {
			$presented = $this->present( $row );
			$key       = null === $presented['parent_id'] ? 0 : (int) $presented['parent_id'];
			if ( ! isset( $by_parent[ $key ] ) ) {
				$by_parent[ $key ] = array();
			}
			$by_parent[ $key ][] = $presented;
		}

		return $this->build_tree_nodes( $by_parent, 0 );
	}

	/**
	 * @param int    $id   Folder id.
	 * @param string $name New name.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function rename( $id, $name ) {
		return $this->update( $id, array( 'name' => $name ) );
	}

	/**
	 * @param int   $id    Folder id.
	 * @param array $input Fields to update: name, parent_id, menu_order.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function update( $id, array $input ) {
		$id = (int) $id;

		$existing = $this->repository->find( $id );
		if ( null === $existing ) {
			return $this->error( 'wpchill_folders_not_found', 'Media folder not found.', 404 );
		}

		$data = array();

		if ( array_key_exists( 'name', $input ) ) {
			$name = trim( (string) $input['name'] );
			if ( '' === $name ) {
				return $this->error( 'wpchill_folders_invalid_name', 'Media folder name is required.' );
			}
			$data['name'] = $name;
			$slug         = function_exists( 'sanitize_title' ) ? sanitize_title( $name ) : strtolower( $name );
			if ( '' === $slug ) {
				$slug = 'folder';
			}
			$data['slug'] = $slug;
		}

		if ( array_key_exists( 'parent_id', $input ) ) {
			$parent_id = $this->normalize_parent_id( $input['parent_id'] );
			if ( is_array( $parent_id ) || ( is_object( $parent_id ) && is_a( $parent_id, 'WP_Error' ) ) ) {
				return $parent_id;
			}
			if ( (int) $id === (int) $parent_id ) {
				return $this->error( 'wpchill_folders_invalid_parent', 'A media folder cannot be its own parent.' );
			}
			if ( null !== $parent_id && $this->is_descendant( (int) $parent_id, $id ) ) {
				return $this->error( 'wpchill_folders_cycle', 'Cannot move a media folder into one of its descendants.' );
			}
			$data['parent_id'] = $parent_id;
		}

		if ( array_key_exists( 'menu_order', $input ) ) {
			$data['menu_order'] = (int) $input['menu_order'];
		}

		if ( empty( $data ) ) {
			return $this->present( $existing );
		}

		$updated = $this->repository->update( $id, $data );
		if ( null === $updated ) {
			return $this->error( 'wpchill_folders_not_found', 'Media folder not found.', 404 );
		}

		return $this->present( $updated );
	}

	/**
	 * @param int $id Folder id.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public function delete( $id ) {
		$id = (int) $id;
		if ( null === $this->repository->find( $id ) ) {
			return $this->error( 'wpchill_folders_not_found', 'Media folder not found.', 404 );
		}

		$ids = $this->collect_descendant_ids( $id );
		$ids[] = $id;

		foreach ( $ids as $folder_id ) {
			if ( null !== $this->memberships ) {
				$this->memberships->clear_for_folder( (int) $folder_id );
			}
			$this->repository->delete( (int) $folder_id );
		}

		return true;
	}

	/**
	 * Depth-first list of descendant folder ids (not including $id).
	 *
	 * @param int $id Folder id.
	 * @return int[]
	 */
	private function collect_descendant_ids( $id ) {
		$id      = (int) $id;
		$by_parent = array();
		foreach ( $this->repository->all_flat() as $row ) {
			$parent_key = null === $row['parent_id'] || '' === $row['parent_id'] ? 0 : (int) $row['parent_id'];
			if ( ! isset( $by_parent[ $parent_key ] ) ) {
				$by_parent[ $parent_key ] = array();
			}
			$by_parent[ $parent_key ][] = (int) $row['id'];
		}

		$out   = array();
		$stack = isset( $by_parent[ $id ] ) ? $by_parent[ $id ] : array();
		while ( ! empty( $stack ) ) {
			$current = (int) array_pop( $stack );
			$out[]   = $current;
			if ( isset( $by_parent[ $current ] ) ) {
				foreach ( $by_parent[ $current ] as $child_id ) {
					$stack[] = (int) $child_id;
				}
			}
		}

		return $out;
	}

	/**
	 * @param array $row Raw row.
	 * @return array
	 */
	private function present( array $row ) {
		return array(
			'id'            => (int) $row['id'],
			'name'          => (string) $row['name'],
			'slug'          => (string) $row['slug'],
			'parent_id'     => null === $row['parent_id'] || '' === $row['parent_id'] ? null : (int) $row['parent_id'],
			'menu_order'    => (int) $row['menu_order'],
			'owner_user_id' => null === $row['owner_user_id'] || '' === $row['owner_user_id'] ? null : (int) $row['owner_user_id'],
		);
	}

	/**
	 * @param array<int, array[]> $by_parent Children grouped by parent id (0 = root).
	 * @param int                 $parent_id Parent id for this level (0 = root).
	 * @return array[]
	 */
	private function build_tree_nodes( array $by_parent, $parent_id ) {
		if ( ! isset( $by_parent[ $parent_id ] ) ) {
			return array();
		}

		$nodes = $by_parent[ $parent_id ];
		usort(
			$nodes,
			static function ( $a, $b ) {
				$order = ( (int) $a['menu_order'] ) <=> ( (int) $b['menu_order'] );
				if ( 0 !== $order ) {
					return $order;
				}
				return ( (int) $a['id'] ) <=> ( (int) $b['id'] );
			}
		);

		$tree = array();
		foreach ( $nodes as $node ) {
			$node['children'] = $this->build_tree_nodes( $by_parent, (int) $node['id'] );
			$tree[]           = $node;
		}

		return $tree;
	}

	/**
	 * @param mixed $parent_id Raw parent id.
	 * @return int|null|\WP_Error|array{code:string,message:string}
	 */
	private function normalize_parent_id( $parent_id ) {
		if ( null === $parent_id || '' === $parent_id || 0 === (int) $parent_id ) {
			return null;
		}

		$parent_id = (int) $parent_id;
		if ( null === $this->repository->find( $parent_id ) ) {
			return $this->error( 'wpchill_folders_invalid_parent', 'Parent media folder not found.', 404 );
		}

		return $parent_id;
	}

	/**
	 * Whether $candidate_id is a descendant of $ancestor_id.
	 *
	 * @param int $candidate_id Possible descendant.
	 * @param int $ancestor_id  Possible ancestor.
	 * @return bool
	 */
	private function is_descendant( $candidate_id, $ancestor_id ) {
		$by_id = array();
		foreach ( $this->repository->all_flat() as $row ) {
			$by_id[ (int) $row['id'] ] = null === $row['parent_id'] || '' === $row['parent_id'] ? null : (int) $row['parent_id'];
		}

		$current = $candidate_id;
		while ( null !== $current && array_key_exists( $current, $by_id ) ) {
			if ( (int) $ancestor_id === (int) $current ) {
				return true;
			}
			$current = $by_id[ $current ];
		}

		return false;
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
