<?php
/**
 * Option + post-meta backed provider map repository.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Option_Provider_Map_Repository
 */
final class Option_Provider_Map_Repository implements Provider_Map_Repository {

	const OPTION_KEY = 'wpchill_folders_storage_maps';

	const META_KEY = '_wpchill_storage';

	/**
	 * {@inheritdoc}
	 */
	public function save( $attachment_id, array $map ) {
		$attachment_id = (int) $attachment_id;
		$connection_id = isset( $map['connection_id'] ) ? (string) $map['connection_id'] : '';
		$key           = isset( $map['key'] ) ? (string) $map['key'] : '';
		$bucket        = isset( $map['bucket'] ) ? (string) $map['bucket'] : '';
		$provider      = isset( $map['provider'] ) ? (string) $map['provider'] : 's3';

		$meta = array(
			'connection_id' => $connection_id,
			'bucket'        => $bucket,
			'key'           => $key,
			'provider'      => $provider,
		);

		if ( function_exists( 'update_post_meta' ) ) {
			update_post_meta( $attachment_id, self::META_KEY, $meta );
		}

		$index = $this->load_index();
		if ( ! isset( $index[ $connection_id ] ) || ! is_array( $index[ $connection_id ] ) ) {
			$index[ $connection_id ] = array();
		}
		$index[ $connection_id ][ $key ] = $attachment_id;
		$this->save_index( $index );

		return array_merge(
			array( 'attachment_id' => $attachment_id ),
			$meta
		);
	}

	/**
	 * {@inheritdoc}
	 */
	public function find_by_attachment( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		if ( ! function_exists( 'get_post_meta' ) ) {
			return null;
		}
		$meta = get_post_meta( $attachment_id, self::META_KEY, true );
		if ( ! is_array( $meta ) || empty( $meta['connection_id'] ) || empty( $meta['key'] ) ) {
			return null;
		}
		return array(
			'attachment_id' => $attachment_id,
			'connection_id' => (string) $meta['connection_id'],
			'bucket'        => isset( $meta['bucket'] ) ? (string) $meta['bucket'] : '',
			'key'           => (string) $meta['key'],
			'provider'      => isset( $meta['provider'] ) ? (string) $meta['provider'] : 's3',
		);
	}

	/**
	 * {@inheritdoc}
	 */
	public function find_attachment_id( $connection_id, $key ) {
		$connection_id = (string) $connection_id;
		$key           = (string) $key;
		$index         = $this->load_index();
		if ( ! isset( $index[ $connection_id ][ $key ] ) ) {
			return null;
		}
		$id = (int) $index[ $connection_id ][ $key ];
		return $id > 0 ? $id : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function ingested_keys( $connection_id, array $keys ) {
		$connection_id = (string) $connection_id;
		$index         = $this->load_index();
		$bucket        = isset( $index[ $connection_id ] ) && is_array( $index[ $connection_id ] )
			? $index[ $connection_id ]
			: array();
		$out           = array();
		foreach ( $keys as $key ) {
			$key = (string) $key;
			if ( isset( $bucket[ $key ] ) && (int) $bucket[ $key ] > 0 ) {
				$out[ $key ] = true;
			}
		}
		return $out;
	}

	/**
	 * {@inheritdoc}
	 */
	public function delete( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		$row           = $this->find_by_attachment( $attachment_id );
		if ( null === $row ) {
			return false;
		}

		if ( function_exists( 'delete_post_meta' ) ) {
			delete_post_meta( $attachment_id, self::META_KEY );
		}

		$connection_id = (string) $row['connection_id'];
		$key           = (string) $row['key'];
		$index         = $this->load_index();
		if ( isset( $index[ $connection_id ][ $key ] ) ) {
			unset( $index[ $connection_id ][ $key ] );
			if ( array() === $index[ $connection_id ] ) {
				unset( $index[ $connection_id ] );
			}
			$this->save_index( $index );
		}

		return true;
	}

	/**
	 * @return array<string, array<string, int>>
	 */
	private function load_index() {
		if ( ! function_exists( 'get_option' ) ) {
			return array();
		}
		$stored = get_option( self::OPTION_KEY, array() );
		return is_array( $stored ) ? $stored : array();
	}

	/**
	 * @param array<string, array<string, int>> $index Index.
	 * @return void
	 */
	private function save_index( array $index ) {
		if ( ! function_exists( 'update_option' ) ) {
			return;
		}
		update_option( self::OPTION_KEY, $index, false );
	}
}
