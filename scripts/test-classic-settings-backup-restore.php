<?php
/**
 * CLI seam test: Convert writes classic settings backup; Restore classic editor
 * restores flat settings, clears Beta, deletes settings v2, keeps backup (ADR 0027).
 *
 * php scripts/test-classic-settings-backup-restore.php
 *
 * @package Modula
 */

$GLOBALS['modula_test_post_types'] = array();
$GLOBALS['modula_test_post_meta']  = array();

if ( ! class_exists( 'WP_Error', false ) ) {
	/**
	 * Minimal WP_Error stub.
	 */
	class WP_Error {
		/**
		 * @var string
		 */
		private $code;

		/**
		 * @var array<string, mixed>
		 */
		private $data;

		/**
		 * @param string               $code    Code.
		 * @param string               $message Message.
		 * @param array<string, mixed> $data    Data.
		 */
		public function __construct( $code = '', $message = '', $data = array() ) {
			unset( $message );
			$this->code = (string) $code;
			$this->data = is_array( $data ) ? $data : array();
		}

		/**
		 * @return string
		 */
		public function get_error_code() {
			return $this->code;
		}

		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_error_data( $key = '' ) {
			if ( '' === $key ) {
				return $this->data;
			}
			return $this->data[ $key ] ?? null;
		}
	}
}

if ( ! function_exists( 'is_wp_error' ) ) {
	/**
	 * @param mixed $thing Value.
	 * @return bool
	 */
	function is_wp_error( $thing ) {
		return $thing instanceof WP_Error;
	}
}

/**
 * @param int $post_id Post ID.
 * @return string|false
 */
function get_post_type( $post_id ) {
	$post_id = (int) $post_id;
	return $GLOBALS['modula_test_post_types'][ $post_id ] ?? false;
}

/**
 * @param int    $post_id Post ID.
 * @param string $key     Meta key.
 * @param bool   $single  Single.
 * @return mixed
 */
function get_post_meta( $post_id, $key, $single = false ) {
	$post_id = (int) $post_id;
	$value   = $GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] ?? '';
	return $single ? $value : array( $value );
}

/**
 * @param int    $post_id Post ID.
 * @param string $key     Meta key.
 * @param mixed  $value   Value.
 * @return bool
 */
function update_post_meta( $post_id, $key, $value ) {
	$post_id = (int) $post_id;
	if ( ! isset( $GLOBALS['modula_test_post_meta'][ $post_id ] ) ) {
		$GLOBALS['modula_test_post_meta'][ $post_id ] = array();
	}
	$GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] = $value;
	return true;
}

/**
 * @param int    $post_id Post ID.
 * @param string $key     Meta key.
 * @return bool
 */
function delete_post_meta( $post_id, $key ) {
	$post_id = (int) $post_id;
	unset( $GLOBALS['modula_test_post_meta'][ $post_id ][ $key ] );
	return true;
}

/**
 * @param mixed $value Value.
 * @return int
 */
function absint( $value ) {
	return abs( (int) $value );
}

/**
 * @param string $cap     Capability.
 * @param int    $post_id Post ID.
 * @return bool
 */
function current_user_can( $cap, $post_id = 0 ) {
	unset( $cap, $post_id );
	return true;
}

/**
 * @param string $text   Text.
 * @param string $domain Domain.
 * @return string
 */
function __( $text, $domain = '' ) {
	unset( $domain );
	return $text;
}

define( 'ABSPATH', true );
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );

if ( ! class_exists( '\Modula\V2\Meta_Sync', false ) ) {
	/**
	 * Minimal Meta_Sync stub for SETTINGS_V2_META_KEY + convert seeding hooks.
	 */
	class Modula_Test_Meta_Sync_Stub {
		const SETTINGS_V2_META_KEY = 'modula_settings_v2';

		/**
		 * @param int $post_id Post ID.
		 * @return void
		 */
		public static function ensure_settings_v2_from_flat( $post_id ) {
			unset( $post_id );
		}

		/**
		 * @param int $post_id Post ID.
		 * @return array
		 */
		public static function get_images_v2( $post_id ) {
			unset( $post_id );
			return array();
		}

		/**
		 * @param int   $post_id Post ID.
		 * @param array $images  Images.
		 * @return void
		 */
		public static function sync_modula_images_v2_from_list( $post_id, array $images ) {
			unset( $post_id, $images );
		}
	}
	class_alias( 'Modula_Test_Meta_Sync_Stub', 'Modula\\V2\\Meta_Sync' );
}

require dirname( __DIR__ ) . '/includes/v2/class-beta-settings.php';
require dirname( __DIR__ ) . '/includes/v2/admin/class-beta-gallery-admin.php';

use Modula\V2\Admin\Beta_Gallery_Admin;
use Modula\V2\Beta_Settings;

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_classic_backup_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "OK  $msg\n";
		return;
	}
	++$failures;
	echo "FAIL  $msg\n";
}

$gallery_id                                       = 42;
$GLOBALS['modula_test_post_types'][ $gallery_id ] = 'modula-gallery';
$classic_settings                                 = array(
	'type'   => 'creative-gallery',
	'width'  => '100%',
	'height' => '800',
);
update_post_meta( $gallery_id, 'modula-settings', $classic_settings );

$convert = Beta_Gallery_Admin::convert_to_beta_gallery( $gallery_id );
modula_classic_backup_assert( ! is_wp_error( $convert ) && (int) $convert === $gallery_id, 'convert succeeds' );
modula_classic_backup_assert( Beta_Settings::is_beta_gallery( $gallery_id ), 'convert marks Beta' );
modula_classic_backup_assert(
	Beta_Settings::has_classic_settings_backup( $gallery_id ),
	'convert stores classic settings backup'
);
modula_classic_backup_assert(
	get_post_meta( $gallery_id, Beta_Settings::CLASSIC_SETTINGS_BACKUP_META_KEY, true ) === $classic_settings,
	'backup equals pre-convert flat settings'
);

// Simulate Beta dual-write mutating flat settings + v2.
$beta_settings = array(
	'type'   => 'grid',
	'width'  => '80%',
	'height' => '600',
);
update_post_meta( $gallery_id, 'modula-settings', $beta_settings );
update_post_meta( $gallery_id, 'modula_settings_v2', '{"type":"grid"}' );

$restore = Beta_Gallery_Admin::restore_classic_editor_gallery( $gallery_id );
modula_classic_backup_assert( ! is_wp_error( $restore ) && (int) $restore === $gallery_id, 'restore succeeds' );
modula_classic_backup_assert( ! Beta_Settings::is_beta_gallery( $gallery_id ), 'restore clears Beta' );
modula_classic_backup_assert(
	get_post_meta( $gallery_id, 'modula-settings', true ) === $classic_settings,
	'restore writes backup into flat settings'
);
modula_classic_backup_assert(
	! array_key_exists( 'modula_settings_v2', $GLOBALS['modula_test_post_meta'][ $gallery_id ] ),
	'restore deletes settings v2'
);
modula_classic_backup_assert(
	Beta_Settings::has_classic_settings_backup( $gallery_id ),
	'restore keeps classic settings backup'
);

// Convert again after restore: replace backup with then-current classic flat settings.
$restored_then_edited = array(
	'type'   => 'custom-grid',
	'width'  => '90%',
	'height' => '700',
);
update_post_meta( $gallery_id, 'modula-settings', $restored_then_edited );
$convert_again = Beta_Gallery_Admin::convert_to_beta_gallery( $gallery_id );
modula_classic_backup_assert( ! is_wp_error( $convert_again ), 'second convert succeeds' );
modula_classic_backup_assert(
	get_post_meta( $gallery_id, Beta_Settings::CLASSIC_SETTINGS_BACKUP_META_KEY, true ) === $restored_then_edited,
	'second convert replaces backup with current classic flat settings'
);

$album_id                                       = 99;
$GLOBALS['modula_test_post_types'][ $album_id ] = 'modula-album';
update_post_meta( $album_id, 'modula-settings', array( 'type' => 'creative-gallery' ) );
$album_convert = Beta_Gallery_Admin::convert_to_beta_album( $album_id );
modula_classic_backup_assert( ! is_wp_error( $album_convert ), 'album convert succeeds' );
modula_classic_backup_assert(
	! Beta_Settings::has_classic_settings_backup( $album_id ),
	'album convert does not write classic settings backup'
);
$album_restore = Beta_Gallery_Admin::restore_classic_editor_gallery( $album_id );
modula_classic_backup_assert(
	is_wp_error( $album_restore ) && 'modula_restore_classic_forbidden' === $album_restore->get_error_code(),
	'album restore classic editor is rejected'
);

$no_backup_id                                       = 77;
$GLOBALS['modula_test_post_types'][ $no_backup_id ] = 'modula-gallery';
Beta_Settings::mark_as_beta_gallery( $no_backup_id );
$no_backup_restore = Beta_Gallery_Admin::restore_classic_editor_gallery( $no_backup_id );
modula_classic_backup_assert(
	is_wp_error( $no_backup_restore ) && 'modula_restore_classic_no_backup' === $no_backup_restore->get_error_code(),
	'Beta gallery without backup cannot restore'
);

if ( $failures > 0 ) {
	fwrite( STDERR, "\n$failures assertion(s) failed.\n" );
	exit( 1 );
}

echo "\nAll classic settings backup/restore assertions passed.\n";
exit( 0 );
