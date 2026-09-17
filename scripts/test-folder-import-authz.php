<?php
/**
 * CLI seam tests: Folder import path authorization (ADR 0031).
 *
 * php scripts/test-folder-import-authz.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_folder_import_authz_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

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
		 * @var string
		 */
		private $message;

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
			$this->code    = (string) $code;
			$this->message = (string) $message;
			$this->data    = is_array( $data ) ? $data : array();
		}

		/**
		 * @return string
		 */
		public function get_error_code() {
			return $this->code;
		}

		/**
		 * @return string
		 */
		public function get_error_message() {
			return $this->message;
		}

		/**
		 * @param string $key Key.
		 * @return mixed
		 */
		public function get_error_data( $key = '' ) {
			if ( '' === $key ) {
				return $this->data;
			}
			return isset( $this->data[ $key ] ) ? $this->data[ $key ] : null;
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

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function __( $text, $domain = '' ) {
		unset( $domain );
		return $text;
	}
}

require_once dirname( __DIR__ ) . '/includes/admin/helpers/class-modula-folder-import-path.php';

/**
 * @param array<int, array<string, bool>> $grants Per-id map of cap => granted.
 * @return callable
 */
function modula_folder_import_authz_can( array $grants ) {
	return function ( $cap, $id ) use ( $grants ) {
		$id = (int) $id;
		return ! empty( $grants[ $id ][ $cap ] );
	};
}

/**
 * @param array<int, bool> $caps_by_id edit_post granted per attachment id.
 * @return callable
 */
function modula_folder_import_authz_can_edit_only( array $caps_by_id ) {
	$grants = array();
	foreach ( $caps_by_id as $id => $granted ) {
		$grants[ (int) $id ] = array(
			'edit_post'   => (bool) $granted,
			'delete_post' => false,
		);
	}
	return modula_folder_import_authz_can( $grants );
}

$foreign_copy = Modula_Folder_Import_Path::authorize_import(
	88,
	false,
	modula_folder_import_authz_can_edit_only( array() )
);
modula_folder_import_authz_assert(
	is_wp_error( $foreign_copy )
		&& 'modula_cannot_import_file' === $foreign_copy->get_error_code()
		&& 403 === (int) $foreign_copy->get_error_data( 'status' ),
	'foreign attachment copy is denied with 403 modula_cannot_import_file'
);

$edit_not_delete = Modula_Folder_Import_Path::authorize_import(
	21,
	true,
	modula_folder_import_authz_can_edit_only( array( 21 => true ) )
);
modula_folder_import_authz_assert(
	is_wp_error( $edit_not_delete )
		&& 'modula_cannot_import_file' === $edit_not_delete->get_error_code()
		&& 403 === (int) $edit_not_delete->get_error_data( 'status' ),
	'Delete after import is refused when the user can edit but not delete the attachment'
);

$foreign_delete = Modula_Folder_Import_Path::authorize_import(
	88,
	true,
	modula_folder_import_authz_can_edit_only( array() )
);
modula_folder_import_authz_assert(
	is_wp_error( $foreign_delete )
		&& 'modula_cannot_import_file' === $foreign_delete->get_error_code(),
	'foreign attachment Delete after import is denied'
);

$orphan_delete = Modula_Folder_Import_Path::authorize_import(
	null,
	true,
	modula_folder_import_authz_can( array() )
);
modula_folder_import_authz_assert(
	true === $orphan_delete,
	'orphan Delete after import is allowed'
);

$owned_delete = Modula_Folder_Import_Path::authorize_import(
	21,
	true,
	modula_folder_import_authz_can(
		array(
			21 => array(
				'edit_post'   => true,
				'delete_post' => true,
			),
		)
	)
);
modula_folder_import_authz_assert(
	true === $owned_delete,
	'Delete after import is allowed when the user can delete the attachment'
);

$owned_copy = Modula_Folder_Import_Path::authorize_import(
	21,
	false,
	modula_folder_import_authz_can_edit_only( array( 21 => true ) )
);
modula_folder_import_authz_assert(
	true === $owned_copy,
	'copy import is allowed when the user can edit but not delete the attachment'
);

$catalog = array(
	10 => array(
		'2024/01/admin.jpg',
		'2024/01/admin-150x150.jpg',
		'2024/01/admin-scaled.jpg',
	),
	11 => array(
		'2024/01/photo-150x150.jpg',
	),
);

modula_folder_import_authz_assert(
	10 === Modula_Folder_Import_Path::resolve_attachment_id( '2024/01/admin.jpg', $catalog ),
	'primary attached file resolves to the parent attachment'
);
modula_folder_import_authz_assert(
	10 === Modula_Folder_Import_Path::resolve_attachment_id( '2024/01/admin-150x150.jpg', $catalog ),
	'intermediate size resolves to the parent attachment'
);
modula_folder_import_authz_assert(
	null === Modula_Folder_Import_Path::resolve_attachment_id( '2024/01/orphan.jpg', $catalog ),
	'unregistered uploads path is an orphan'
);

$ambiguous_catalog = array(
	10 => array(
		'2024/01/photo.jpg',
		'2024/01/photo-150x150.jpg',
	),
	11 => array(
		'2024/01/photo-150x150.jpg',
	),
);
modula_folder_import_authz_assert(
	'ambiguous' === Modula_Folder_Import_Path::resolve_attachment_id( '2024/01/photo-150x150.jpg', $ambiguous_catalog ),
	'path owned by two attachments is ambiguous'
);

$ambiguous_auth = Modula_Folder_Import_Path::authorize_import(
	'ambiguous',
	false,
	modula_folder_import_authz_can( array() )
);
modula_folder_import_authz_assert(
	is_wp_error( $ambiguous_auth )
		&& 'modula_cannot_import_file' === $ambiguous_auth->get_error_code(),
	'ambiguous path import is refused'
);

$uploads_basedir = '/var/www/wp-content/uploads';
$browse_root     = Modula_Folder_Import_Path::default_browse_root( $uploads_basedir );
modula_folder_import_authz_assert(
	$uploads_basedir !== $browse_root
		&& 0 === strpos( $browse_root, $uploads_basedir . '/' )
		&& 'modula_folder_import' === basename( $browse_root ),
	'folder import browse root defaults to a staging subdirectory under uploads'
);

$staging = $browse_root;
modula_folder_import_authz_assert(
	Modula_Folder_Import_Path::is_path_under_root( $staging, $staging ),
	'browse root itself is inside the browse root'
);
modula_folder_import_authz_assert(
	Modula_Folder_Import_Path::is_path_under_root( $staging . '/drop', $staging ),
	'staging children are inside the browse root'
);
modula_folder_import_authz_assert(
	! Modula_Folder_Import_Path::is_path_under_root( $uploads_basedir . '/2024/01', $staging ),
	'typical YYYY/MM media trees are outside the default browse root'
);
modula_folder_import_authz_assert(
	! Modula_Folder_Import_Path::is_path_under_root( $staging . '-evil', $staging ),
	'a sibling path that only shares a prefix is outside the browse root'
);

modula_folder_import_authz_assert(
	false === Modula_Folder_Import_Path::is_browse_file_visible( 88, modula_folder_import_authz_can_edit_only( array() ) ),
	'browse omits attachment-backed paths the user cannot edit'
);
modula_folder_import_authz_assert(
	true === Modula_Folder_Import_Path::is_browse_file_visible( 21, modula_folder_import_authz_can_edit_only( array( 21 => true ) ) ),
	'browse keeps attachment-backed paths the user can edit'
);
modula_folder_import_authz_assert(
	true === Modula_Folder_Import_Path::is_browse_file_visible( null, modula_folder_import_authz_can( array() ) ),
	'browse keeps orphan paths'
);
modula_folder_import_authz_assert(
	false === Modula_Folder_Import_Path::is_browse_file_visible( 'ambiguous', modula_folder_import_authz_can( array() ) ),
	'browse omits ambiguous attachment-backed paths'
);

$deny = Modula_Folder_Import_Path::cannot_import_file_error();
modula_folder_import_authz_assert(
	false === stripos( $deny->get_error_message(), 'user' )
		&& false === stripos( $deny->get_error_message(), 'owner' )
		&& false === stripos( $deny->get_error_message(), 'admin' ),
	'deny message does not leak file ownership'
);

$owned = Modula_Folder_Import_Path::owned_uploads_relatives(
	'2024/01/admin-scaled.jpg',
	array(
		'file'           => '2024/01/admin-scaled.jpg',
		'original_image' => 'admin.jpg',
		'sizes'          => array(
			'thumbnail' => array( 'file' => 'admin-150x150.jpg' ),
		),
	)
);
sort( $owned );
modula_folder_import_authz_assert(
	array( '2024/01/admin-150x150.jpg', '2024/01/admin-scaled.jpg', '2024/01/admin.jpg' ) === $owned,
	'owned relatives include primary, original_image, and intermediate sizes'
);

modula_folder_import_authz_assert(
	'2024/01/admin.jpg' === Modula_Folder_Import_Path::uploads_relative_from_real(
		'/var/www/wp-content/uploads/2024/01/admin.jpg',
		'/var/www/wp-content/uploads'
	),
	'uploads-relative path is derived from a realpath under basedir'
);
modula_folder_import_authz_assert(
	'' === Modula_Folder_Import_Path::uploads_relative_from_real(
		'/etc/passwd',
		'/var/www/wp-content/uploads'
	),
	'paths outside uploads have no uploads-relative form'
);

echo "\n{$failures} failure(s)\n";
exit( $failures > 0 ? 1 : 0 );
