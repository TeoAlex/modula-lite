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
		$row = get_option( self::OPTION_KEY, null );
		return is_array( $row ) ? $row : null;
	}

	/**
	 * @param array $row Transfer row.
	 * @return void
	 */
	public function save( array $row ) {
		if ( function_exists( 'update_option' ) ) {
			update_option( self::OPTION_KEY, $row, false );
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

	/**
	 * @return bool
	 */
	public function has_active() {
		$row = $this->get();
		return is_array( $row ) && isset( $row['status'] ) && 'running' === $row['status'];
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
