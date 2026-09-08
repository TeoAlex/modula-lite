<?php
/**
 * In-memory provider map repository (CLI tests).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class In_Memory_Provider_Map_Repository
 */
final class In_Memory_Provider_Map_Repository implements Provider_Map_Repository {

	/**
	 * @var array<int, array>
	 */
	private $by_attachment = array();

	/**
	 * @var array<string, int>
	 */
	private $by_key = array();

	/**
	 * {@inheritdoc}
	 */
	public function save( $attachment_id, array $map ) {
		$attachment_id = (int) $attachment_id;
		$connection_id = isset( $map['connection_id'] ) ? (string) $map['connection_id'] : '';
		$key           = isset( $map['key'] ) ? (string) $map['key'] : '';
		$bucket        = isset( $map['bucket'] ) ? (string) $map['bucket'] : '';
		$provider      = isset( $map['provider'] ) ? (string) $map['provider'] : 's3';

		$row = array(
			'attachment_id' => $attachment_id,
			'connection_id' => $connection_id,
			'bucket'        => $bucket,
			'key'           => $key,
			'provider'      => $provider,
		);

		$this->by_attachment[ $attachment_id ]         = $row;
		$this->by_key[ $connection_id . "\0" . $key ] = $attachment_id;

		if ( function_exists( 'update_post_meta' ) ) {
			update_post_meta(
				$attachment_id,
				'_wpchill_storage',
				array(
					'connection_id' => $connection_id,
					'bucket'        => $bucket,
					'key'           => $key,
					'provider'      => $provider,
				)
			);
		}

		return $row;
	}

	/**
	 * {@inheritdoc}
	 */
	public function find_by_attachment( $attachment_id ) {
		$attachment_id = (int) $attachment_id;
		return isset( $this->by_attachment[ $attachment_id ] ) ? $this->by_attachment[ $attachment_id ] : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function find_attachment_id( $connection_id, $key ) {
		$lookup = (string) $connection_id . "\0" . (string) $key;
		return isset( $this->by_key[ $lookup ] ) ? (int) $this->by_key[ $lookup ] : null;
	}

	/**
	 * {@inheritdoc}
	 */
	public function ingested_keys( $connection_id, array $keys ) {
		$out = array();
		foreach ( $keys as $key ) {
			$key = (string) $key;
			if ( null !== $this->find_attachment_id( $connection_id, $key ) ) {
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

		unset( $this->by_attachment[ $attachment_id ] );
		unset( $this->by_key[ (string) $row['connection_id'] . "\0" . (string) $row['key'] ] );

		if ( function_exists( 'delete_post_meta' ) ) {
			delete_post_meta( $attachment_id, '_wpchill_storage' );
		}

		return true;
	}
}
