<?php
/**
 * Persisted active folder transfer (one site-wide).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Folder_Transfer_State
 */
final class Folder_Transfer_State {

	const OPTION_KEY = 'wpchill_folders_folder_transfer';

	/**
	 * @return array|null Active transfer row, or null.
	 */
	public function get() {
		if ( ! function_exists( 'get_option' ) ) {
			return null;
		}
		global $wpdb;
		$row = isset( $wpdb ) ? maybe_unserialize( $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", self::OPTION_KEY ) ) ) : get_option( self::OPTION_KEY, null );
		return is_array( $row ) ? $row : null;
	}

	/**
	 * @param array $row Transfer row.
	 * @return void
	 */
	public function save( array $row ) {
		if ( function_exists( 'update_option' ) ) {
			update_option( self::OPTION_KEY, $row, false );
			if ( $this->get() !== $row ) { throw new \RuntimeException( 'Transfer checkpoint unconfirmed.' ); }
		}
	}

	/**
	 * @return void
	 */
	public function clear() {
		if ( function_exists( 'delete_option' ) ) {
			delete_option( self::OPTION_KEY );
			return;
		}
		if ( function_exists( 'update_option' ) ) {
			update_option( self::OPTION_KEY, null, false );
		}
	}

	/** Retain terminal details independently of the next active transfer. */
	public function complete( array $row ) {
		$row['expires_at'] = time() + 30 * 86400;
		$key = 'wpchill_folders_transfer_result_' . $row['id'];
		update_option( $key, $row, false );
		if ( get_option( $key ) !== $row ) { throw new \RuntimeException( 'Transfer result unconfirmed.' ); }
		$this->clear();
		if ( function_exists( 'wp_schedule_single_event' ) ) {
			wp_schedule_single_event( $row['expires_at'], 'wpchill_folders_expire_transfer', array( $row['id'] ) );
		}
		return $row;
	}

	/** Expiry preserves a small tombstone, never an executable job. */
	public static function expire( $id ) {
		$key = 'wpchill_folders_transfer_result_' . $id;
		$row = get_option( $key );
		if ( is_array( $row ) && isset( $row['expires_at'] ) && time() >= $row['expires_at'] ) {
			update_option( $key, array( 'id' => $id, 'status' => 'expired', 'actor_id' => $row['actor_id'] ?? 0, 'expires_at' => $row['expires_at'] ), false );
		}
	}

	public function retained( $id ) {
		$row = $this->get();
		if ( is_array( $row ) && $row['id'] === $id ) { return $row; }
		self::expire( $id );
		$row = get_option( 'wpchill_folders_transfer_result_' . $id, null );
		return is_array( $row ) ? $row : null;
	}

	/**
	 * @return bool
	 */
	public function has_active() {
		$row = $this->get();
		return is_array( $row ) && isset( $row['status'] ) && in_array( $row['status'], array( 'running', 'initializing' ), true );
	}

	/**
	 * @param int $folder_id Media folder id.
	 * @return bool
	 */
	public function is_folder_locked( $folder_id ) {
		$folder_id = (int) $folder_id;
		if ( $folder_id <= 0 || ! $this->has_active() ) {
			return false;
		}
		$row = $this->get();
		$ids = isset( $row['locked_folder_ids'] ) && is_array( $row['locked_folder_ids'] )
			? $row['locked_folder_ids']
			: array();
		foreach ( $ids as $id ) {
			if ( $folder_id === (int) $id ) {
				return true;
			}
		}
		return false;
	}
}
