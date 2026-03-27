<?php
/**
 * Temporary class: logs the full save payload (modula-settings + modula-images) to a file.
 * Can be removed once the settings adapter is in place.
 *
 * @package Modula
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Modula_Save_Payload_Logger
 */
class Modula_Save_Payload_Logger {

	/**
	 * Meta keys we care about.
	 *
	 * @var array
	 */
	private static $meta_keys = array( 'modula-settings', 'modula-images' );

	/**
	 * Init: hook into post meta updates.
	 */
	public static function init() {
		add_action( 'updated_post_meta', array( __CLASS__, 'on_updated_post_meta' ), 10, 4 );
	}

	/**
	 * Fires after a post meta is updated. Save the full gallery payload to a file when
	 * modula-settings or modula-images is updated for a modula-gallery post.
	 *
	 * @param int    $meta_id    ID of updated metadata entry.
	 * @param int    $post_id    Post ID.
	 * @param string $meta_key   Meta key.
	 * @param mixed  $meta_value Meta value.
	 */
	public static function on_updated_post_meta( $meta_id, $post_id, $meta_key, $meta_value ) {
		if ( ! in_array( $meta_key, self::$meta_keys, true ) ) {
			return;
		}

		if ( get_post_type( $post_id ) !== 'modula-gallery' ) {
			return;
		}

		$settings = get_post_meta( $post_id, 'modula-settings', true );
		$images   = get_post_meta( $post_id, 'modula-images', true );

		$payload = array(
			'gallery_id'      => (int) $post_id,
			'saved_at'        => current_time( 'c' ),
			'modula-settings' => is_array( $settings ) ? $settings : array(),
			'modula-images'   => is_array( $images ) ? $images : array(),
		);

		self::write_payload_file( $payload );
	}

	/**
	 * Write payload to JSON file in plugin directory.
	 *
	 * @param array $payload Payload array.
	 */
	private static function write_payload_file( array $payload ) {
		if ( ! defined( 'MODULA_PATH' ) ) {
			return;
		}

		$file = MODULA_PATH . 'modula-last-save-payload.json';
		$json = wp_json_encode( $payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );

		if ( $json === false ) {
			return;
		}

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
		file_put_contents( $file, $json );
	}
}

// Initialize when file is loaded (only in admin, via dependency loader).
Modula_Save_Payload_Logger::init();
