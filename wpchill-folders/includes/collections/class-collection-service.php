<?php
/**
 * Collection application service (coloured labels, not media folders).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Collections;

use WPChill\Folders\Folders\Folder_Color;

defined( 'ABSPATH' ) || exit;

/**
 * Class Collection_Service
 */
final class Collection_Service {

	/**
	 * @var Collection_Repository
	 */
	private $repository;

	/**
	 * @param Collection_Repository $repository Collection store.
	 */
	public function __construct( Collection_Repository $repository ) {
		$this->repository = $repository;
	}

	/**
	 * @param int $id Collection id.
	 * @return array|null
	 */
	public function find( $id ) {
		$row = $this->repository->find( (int) $id );
		return null === $row ? null : $this->present( $row );
	}

	/**
	 * @return array[]
	 */
	public function list_all() {
		$out = array();
		foreach ( $this->repository->all() as $row ) {
			$out[] = $this->present( $row );
		}
		return $out;
	}

	/**
	 * @param array $input name, optional color. parent_id and residence are rejected.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function create( array $input ) {
		$rejected = $this->reject_folder_shape( $input );
		if ( null !== $rejected ) {
			return $rejected;
		}

		$name = isset( $input['name'] ) ? trim( (string) $input['name'] ) : '';
		if ( '' === $name ) {
			return $this->error( 'wpchill_folders_invalid_name', 'Collection name is required.' );
		}

		if ( array_key_exists( 'color', $input ) && '' !== trim( (string) $input['color'] ) ) {
			$color = Folder_Color::sanitize( $input['color'], false );
		} else {
			$palette = Folder_Color::palette();
			$color   = $palette[0];
		}
		if ( is_array( $color ) || ( is_object( $color ) && is_a( $color, 'WP_Error' ) ) ) {
			return $color;
		}

		$slug = function_exists( 'sanitize_title' ) ? sanitize_title( $name ) : strtolower( $name );
		if ( '' === $slug ) {
			$slug = 'collection';
		}

		$row = $this->repository->insert(
			array(
				'name'       => $name,
				'slug'       => $slug,
				'color'      => (string) $color,
				'menu_order' => isset( $input['menu_order'] ) ? (int) $input['menu_order'] : 0,
			)
		);

		return $this->present( $row );
	}

	/**
	 * @param int   $id    Collection id.
	 * @param array $input name and/or color.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function update( $id, array $input ) {
		$rejected = $this->reject_folder_shape( $input );
		if ( null !== $rejected ) {
			return $rejected;
		}

		$id = (int) $id;
		if ( null === $this->repository->find( $id ) ) {
			return $this->error( 'wpchill_folders_not_found', 'Collection not found.', 404 );
		}

		$data = array();
		if ( array_key_exists( 'name', $input ) ) {
			$name = trim( (string) $input['name'] );
			if ( '' === $name ) {
				return $this->error( 'wpchill_folders_invalid_name', 'Collection name is required.' );
			}
			$data['name'] = $name;
			$slug         = function_exists( 'sanitize_title' ) ? sanitize_title( $name ) : strtolower( $name );
			$data['slug'] = '' === $slug ? 'collection' : $slug;
		}
		if ( array_key_exists( 'color', $input ) ) {
			$color = Folder_Color::sanitize( $input['color'], false );
			if ( is_array( $color ) || ( is_object( $color ) && is_a( $color, 'WP_Error' ) ) ) {
				return $color;
			}
			$data['color'] = (string) $color;
		}

		if ( empty( $data ) ) {
			return $this->find( $id );
		}

		$updated = $this->repository->update( $id, $data );
		if ( null === $updated ) {
			return $this->error( 'wpchill_folders_not_found', 'Collection not found.', 404 );
		}
		return $this->present( $updated );
	}

	/**
	 * Delete the collection and its labels. Foldable objects and media folders stay.
	 *
	 * @param int $id Collection id.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public function delete( $id ) {
		$id = (int) $id;
		if ( null === $this->repository->find( $id ) ) {
			return $this->error( 'wpchill_folders_not_found', 'Collection not found.', 404 );
		}
		$this->repository->clear_labels( $id );
		$this->repository->delete( $id );
		return true;
	}

	/**
	 * @param array $input collection_id, object_id, optional object_type.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function label( array $input ) {
		$parsed = $this->label_input( $input );
		if ( is_array( $parsed ) && isset( $parsed['code'] ) ) {
			return $parsed;
		}
		if ( is_object( $parsed ) && is_a( $parsed, 'WP_Error' ) ) {
			return $parsed;
		}

		$this->repository->add_label( $parsed['collection_id'], $parsed['object_id'], $parsed['object_type'] );
		return $this->present_label( $parsed['collection_id'], $parsed['object_id'], $parsed['object_type'], true );
	}

	/**
	 * @param array $input collection_id, object_id, optional object_type.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function unlabel( array $input ) {
		$parsed = $this->label_input( $input );
		if ( is_array( $parsed ) && isset( $parsed['code'] ) ) {
			return $parsed;
		}
		if ( is_object( $parsed ) && is_a( $parsed, 'WP_Error' ) ) {
			return $parsed;
		}

		$this->repository->remove_label( $parsed['collection_id'], $parsed['object_id'], $parsed['object_type'] );
		return $this->present_label( $parsed['collection_id'], $parsed['object_id'], $parsed['object_type'], false );
	}

	/**
	 * @param int    $collection_id Collection id.
	 * @param string $object_type   Object type.
	 * @return int[]
	 */
	public function object_ids( $collection_id, $object_type = 'attachment' ) {
		return $this->repository->object_ids( (int) $collection_id, (string) $object_type );
	}

	/**
	 * @param int    $object_id   Object id.
	 * @param string $object_type Object type.
	 * @return int[]
	 */
	public function collection_ids_for_object( $object_id, $object_type = 'attachment' ) {
		return $this->repository->collection_ids_for_object( (int) $object_id, (string) $object_type );
	}

	/**
	 * @param array $input Create or update input.
	 * @return null|\WP_Error|array{code:string,message:string}
	 */
	private function reject_folder_shape( array $input ) {
		if ( array_key_exists( 'parent_id', $input ) && null !== $input['parent_id'] && '' !== (string) $input['parent_id'] && 0 !== (int) $input['parent_id'] ) {
			return $this->error( 'wpchill_folders_collection_not_a_folder', 'A collection cannot be nested.' );
		}
		$connection_id = isset( $input['connection_id'] ) ? trim( (string) $input['connection_id'] ) : '';
		$remote_prefix = isset( $input['remote_prefix'] ) ? trim( (string) $input['remote_prefix'] ) : '';
		if ( '' !== $connection_id || '' !== $remote_prefix ) {
			return $this->error( 'wpchill_folders_collection_not_a_folder', 'A collection has no folder residence.' );
		}
		return null;
	}

	/**
	 * @param array $input Label input.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	private function label_input( array $input ) {
		$collection_id = isset( $input['collection_id'] ) ? (int) $input['collection_id'] : 0;
		$object_id     = isset( $input['object_id'] ) ? (int) $input['object_id'] : 0;
		$object_type   = isset( $input['object_type'] ) ? (string) $input['object_type'] : 'attachment';
		if ( $collection_id <= 0 || $object_id <= 0 ) {
			return $this->error( 'wpchill_folders_invalid_collection', 'collection_id and object_id are required.' );
		}
		if ( null === $this->repository->find( $collection_id ) ) {
			return $this->error( 'wpchill_folders_not_found', 'Collection not found.', 404 );
		}
		return array(
			'collection_id' => $collection_id,
			'object_id'     => $object_id,
			'object_type'   => $object_type,
		);
	}

	/**
	 * @param array $row Stored row.
	 * @return array
	 */
	private function present( array $row ) {
		$id = (int) $row['id'];
		return array(
			'id'           => $id,
			'name'         => (string) $row['name'],
			'slug'         => (string) $row['slug'],
			'color'        => (string) $row['color'],
			'menu_order'   => (int) $row['menu_order'],
			'object_count' => count( $this->repository->object_ids( $id, 'attachment' ) ),
		);
	}

	/**
	 * @param int    $collection_id Collection id.
	 * @param int    $object_id     Object id.
	 * @param string $object_type   Object type.
	 * @param bool   $labeled       Whether the label is present.
	 * @return array
	 */
	private function present_label( $collection_id, $object_id, $object_type, $labeled ) {
		return array(
			'collection_id' => (int) $collection_id,
			'object_id'     => (int) $object_id,
			'object_type'   => (string) $object_type,
			'labeled'       => (bool) $labeled,
		);
	}

	/**
	 * @param string $code    Error code.
	 * @param string $message Message.
	 * @param int    $status  HTTP status.
	 * @return \WP_Error|array{code:string,message:string,data:array}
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
