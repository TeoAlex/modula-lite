<?php
/**
 * CLI tests: on-demand crops are found, recorded and cleaned up at the path
 * the WordPress image editor saves them to (resize-image-extension-normalization
 * ticket 01).
 *
 * Seams: Modula_Image::crop_extension()/crop_file_paths()/add_crop_suffix(),
 * resize_image() against a fake editor whose save() renames the extension like
 * WP_Image_Editor::get_output_format(), Modula_Admin::delete_resized_image()
 * and the abilities Replacement crop collection. Real files in a temp dir.
 *
 * php tests/test-resize-image-crop-path.php
 *
 * @package Modula
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput.OutputNotEscaped, WordPress.PHP.DevelopmentFunctions, WordPress.NamingConventions.PrefixAllGlobals, Generic.Files.OneObjectStructurePerFile, Universal.Files.SeparateFunctionsFromOO, WordPress.Files.FileName, WordPress.WP.GlobalVariablesOverride -- CLI test: one self-contained file of WordPress core stubs (functions, WP_Error, a fake $wpdb) and output.

$modula_crop_failures = 0;

/**
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $msg      Label.
 * @return void
 */
function modula_crop_assert_same( $expected, $actual, $msg ) {
	global $modula_crop_failures;
	if ( $expected === $actual ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_crop_failures;
	echo "FAIL - {$msg}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
}

define( 'ABSPATH', sys_get_temp_dir() . '/' );
define( 'WP_CONTENT_DIR', ABSPATH . 'wp-content' );

$modula_crop_base    = sys_get_temp_dir() . '/modula-crop-' . getmypid();
$modula_crop_uploads = array(
	'basedir' => $modula_crop_base . '/uploads',
	'baseurl' => 'http://example.test/wp-content/uploads',
);
// Source mime → output mime, as `image_editor_output_format` returns it.
$modula_crop_output_format = array( 'image/heic' => 'image/jpeg' );
$modula_crop_supported     = array( 'image/jpeg', 'image/png', 'image/webp' );
$modula_crop_metadata      = array();
$modula_crop_saves         = array();
$modula_crop_meta_writes   = 0;
$modula_crop_deleted       = array();

// --- WordPress stubs ------------------------------------------------------

class WP_Error {
	public $code;
	public function __construct( $code = '' ) {
		$this->code = $code;
	}
}

function is_wp_error( $thing ) {
	return $thing instanceof WP_Error;
}

function esc_html__( $text ) {
	return $text;
}

function add_action() {}

function add_filter() {}

function apply_filters( $hook, $value ) {
	return $value;
}

function wp_parse_url( $url ) {
	return parse_url( $url );
}

function wp_basename( $path, $suffix = '' ) {
	return basename( $path, $suffix );
}

function wp_upload_dir() {
	global $modula_crop_uploads;
	return $modula_crop_uploads;
}

function is_multisite() {
	return false;
}

function get_bloginfo() {
	return 'http://example.test';
}

function modula_crop_mime_types() {
	return array(
		'jpg|jpeg|jpe' => 'image/jpeg',
		'png'          => 'image/png',
		'webp'         => 'image/webp',
		'avif'         => 'image/avif',
		'heic'         => 'image/heic',
	);
}

function wp_check_filetype( $filename ) {
	foreach ( modula_crop_mime_types() as $exts => $mime ) {
		if ( preg_match( '!\.(' . $exts . ')$!i', $filename ) ) {
			return array(
				'ext'  => strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) ),
				'type' => $mime,
			);
		}
	}
	return array(
		'ext'  => false,
		'type' => false,
	);
}

function wp_get_default_extension_for_mime_type( $mime ) {
	$exts = array_search( $mime, modula_crop_mime_types(), true );
	return $exts ? explode( '|', $exts )[0] : false;
}

function wp_get_image_editor_output_format() {
	global $modula_crop_output_format;
	return $modula_crop_output_format;
}

function wp_image_editor_supports( $args ) {
	global $modula_crop_supported;
	return in_array( $args['mime_type'], $modula_crop_supported, true );
}

function wp_get_attachment_metadata( $id ) {
	global $modula_crop_metadata;
	return isset( $modula_crop_metadata[ $id ] ) ? $modula_crop_metadata[ $id ] : false;
}

function wp_update_attachment_metadata( $id, $data ) {
	global $modula_crop_metadata, $modula_crop_meta_writes;
	++$modula_crop_meta_writes;
	$modula_crop_metadata[ $id ] = $data;
	return true;
}

function get_post() {
	return (object) array( 'post_type' => 'attachment' );
}

function get_attached_file( $id ) {
	global $modula_crop_uploads, $modula_crop_metadata;
	return $modula_crop_uploads['basedir'] . '/' . $modula_crop_metadata[ $id ]['file'];
}

function wp_delete_file_from_directory( $file, $directory ) {
	global $modula_crop_deleted;
	if ( 0 !== strpos( $file, $directory . '/' ) ) {
		return false;
	}
	$modula_crop_deleted[] = basename( $file );
	if ( is_file( $file ) ) {
		unlink( $file );
	}
	return true;
}

/** Saves like WP_Image_Editor: lowercased extension or the mapped type's. */
class Modula_Crop_Fake_Editor {
	private $source;
	public function __construct( $source ) {
		$this->source = $source;
	}
	public function set_quality() {}
	public function crop() {}
	public function resize() {}
	public function save( $filename ) {
		global $modula_crop_output_format, $modula_crop_saves;
		$ext  = strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) );
		$type = wp_check_filetype( $filename );
		if ( isset( $modula_crop_output_format[ $type['type'] ] ) ) {
			$ext = wp_get_default_extension_for_mime_type( $modula_crop_output_format[ $type['type'] ] );
		}
		$path = dirname( $filename ) . '/' . pathinfo( $filename, PATHINFO_FILENAME ) . '.' . $ext;
		copy( $this->source, $path );
		$modula_crop_saves[] = basename( $path );
		return array( 'path' => $path );
	}
}

function wp_get_image_editor( $file ) {
	return new Modula_Crop_Fake_Editor( $file );
}

/** Resolves `_wp_attached_file` lookups to attachment 7. */
class Modula_Crop_Fake_Wpdb {
	public $postmeta = 'wp_postmeta';
	public function prepare( $query ) {
		return $query;
	}
	public function get_var() {
		return '7';
	}
}
$GLOBALS['wpdb'] = new Modula_Crop_Fake_Wpdb();

require dirname( __DIR__ ) . '/includes/admin/media/class-modula-image.php';
require dirname( __DIR__ ) . '/includes/admin/class-modula-admin.php';
require dirname( __DIR__ ) . '/includes/v2/abilities/class-replacement.php';

// --- Fixtures -------------------------------------------------------------

$modula_crop_dir = $modula_crop_uploads['basedir'] . '/2026/11';
if ( ! is_dir( $modula_crop_dir ) ) {
	mkdir( $modula_crop_dir, 0777, true );
}

/**
 * Writes a 40x30 JPEG original and registers it as attachment 7.
 *
 * @param string $basename File name under 2026/11.
 * @return string Original's URL.
 */
function modula_crop_fixture( $basename ) {
	global $modula_crop_dir, $modula_crop_metadata, $modula_crop_saves, $modula_crop_meta_writes, $modula_crop_deleted;
	foreach ( glob( $modula_crop_dir . '/*' ) as $stale ) {
		unlink( $stale );
	}
	$image = imagecreatetruecolor( 40, 30 );
	imagejpeg( $image, $modula_crop_dir . '/' . $basename );
	imagedestroy( $image );

	$modula_crop_metadata[7] = array(
		'file'       => '2026/11/' . $basename,
		'image_meta' => array(),
	);
	$modula_crop_saves       = array();
	$modula_crop_meta_writes = 0;
	$modula_crop_deleted     = array();
	return 'http://example.test/wp-content/uploads/2026/11/' . $basename;
}

// --- Crop path rule -------------------------------------------------------

modula_crop_assert_same( 'jpg', Modula_Image::crop_extension( '/u/photo.JPG' ), 'photo.JPG crops save as .jpg' );
modula_crop_assert_same( 'jpg', Modula_Image::crop_extension( '/u/photo.jpg' ), 'photo.jpg keeps .jpg' );
modula_crop_assert_same( 'jpeg', Modula_Image::crop_extension( '/u/photo.jpeg' ), 'unmapped .jpeg keeps .jpeg' );
modula_crop_assert_same( 'jpg', Modula_Image::crop_extension( '/u/photo.heic' ), 'HEIC maps to JPEG by default' );
modula_crop_assert_same(
	array( '/u/photo-20x15_c.jpg', '/u/photo-20x15_c.JPG' ),
	Modula_Image::crop_file_paths( '/u/photo.JPG', '20x15_c' ),
	'cleanup candidates: editor path first, then the legacy original-extension path'
);
modula_crop_assert_same(
	array( '/u/photo-20x15_c.jpg' ),
	Modula_Image::crop_file_paths( '/u/photo.jpg', '20x15_c' ),
	'lowercase unmapped original has a single candidate, unchanged from before'
);

$modula_crop_output_format = array( 'image/jpeg' => 'image/webp' );
modula_crop_assert_same( 'webp', Modula_Image::crop_extension( '/u/photo.JPG' ), 'JPEG mapped to WebP saves as .webp' );
$modula_crop_output_format = array( 'image/png' => 'image/avif' );
modula_crop_assert_same( 'png', Modula_Image::crop_extension( '/u/photo.png' ), 'mapping to a type no editor writes keeps the source extension' );
$modula_crop_output_format = array( 'image/heic' => 'image/jpeg' );

// --- Suffix list ----------------------------------------------------------

modula_crop_assert_same( array( '20x15_c' ), Modula_Image::add_crop_suffix( null, '20x15_c' ), 'first suffix starts the list' );
modula_crop_assert_same( array( '20x15_c', '10x5' ), Modula_Image::add_crop_suffix( array( '20x15_c' ), '10x5' ), 'new suffix is appended' );
modula_crop_assert_same( array( '20x15_c' ), Modula_Image::add_crop_suffix( array( '20x15_c' ), '20x15_c' ), 'present suffix is not appended again' );
modula_crop_assert_same(
	array( '20x15_c', '10x5' ),
	Modula_Image::add_crop_suffix( array( '20x15_c', '20x15_c', '10x5', '20x15_c' ), '20x15_c' ),
	'a list bloated with duplicates collapses to unique entries'
);

// --- resize_image(): one save, then the existing crop ---------------------

$modula_crop_resizer = new Modula_Image();

foreach ( array(
	'photo.JPG'  => array( array(), 'jpg' ),
	'photo2.jpg' => array( array( 'image/jpeg' => 'image/webp' ), 'webp' ),
) as $modula_crop_name => list( $modula_crop_format, $modula_crop_ext ) ) {
	$modula_crop_output_format = $modula_crop_format;
	$modula_crop_url           = modula_crop_fixture( $modula_crop_name );
	$modula_crop_stem          = pathinfo( $modula_crop_name, PATHINFO_FILENAME );
	$modula_crop_expected      = "http://example.test/wp-content/uploads/2026/11/{$modula_crop_stem}-20x15_c.{$modula_crop_ext}";

	$modula_crop_first  = $modula_crop_resizer->resize_image( $modula_crop_url, 20, 15, true );
	$modula_crop_second = $modula_crop_resizer->resize_image( $modula_crop_url, 20, 15, true );

	modula_crop_assert_same( array( "{$modula_crop_stem}-20x15_c.{$modula_crop_ext}" ), $modula_crop_saves, "{$modula_crop_name}: two views perform one save" );
	modula_crop_assert_same( $modula_crop_expected, $modula_crop_first['resized_url'], "{$modula_crop_name}: fresh crop URL is the saved file" );
	modula_crop_assert_same( $modula_crop_expected, $modula_crop_second['resized_url'], "{$modula_crop_name}: existing crop URL is the file on disk" );
	modula_crop_assert_same( array( '20x15_c' ), $modula_crop_metadata[7]['image_meta']['resized_images'], "{$modula_crop_name}: suffix recorded once" );
	modula_crop_assert_same( 1, $modula_crop_meta_writes, "{$modula_crop_name}: metadata written once" );
}

// force_overwrite regenerates at the normalized path without duplicating the suffix.
$modula_crop_output_format = array();
$modula_crop_url           = modula_crop_fixture( 'photo.JPG' );
$modula_crop_resizer->resize_image( $modula_crop_url, 20, 15, true );
$modula_crop_forced = $modula_crop_resizer->resize_image( $modula_crop_url, 20, 15, true, 'c', 100, false, array(), true );
modula_crop_assert_same( array( 'photo-20x15_c.jpg', 'photo-20x15_c.jpg' ), $modula_crop_saves, 'force_overwrite saves again at the normalized path' );
modula_crop_assert_same( array( '20x15_c' ), $modula_crop_metadata[7]['image_meta']['resized_images'], 'force_overwrite keeps one suffix entry' );
modula_crop_assert_same( 'http://example.test/wp-content/uploads/2026/11/photo-20x15_c.jpg', $modula_crop_forced['resized_url'], 'force_overwrite returns the normalized URL' );

// Bloated metadata from before the fix heals on the next write.
$modula_crop_url = modula_crop_fixture( 'photo.JPG' );
$modula_crop_metadata[7]['image_meta']['resized_images'] = array( '20x15_c', '20x15_c', '20x15_c' );
$modula_crop_resizer->resize_image( $modula_crop_url, 20, 15, true );
modula_crop_assert_same( array( '20x15_c' ), $modula_crop_metadata[7]['image_meta']['resized_images'], 'duplicated resized_images collapse on the next write' );

// --- Cleanup consumers ----------------------------------------------------

/**
 * Registers shot.JPG as attachment 7 with a normalized (.jpg) and a legacy (.JPG) crop.
 *
 * @return void
 */
function modula_crop_two_crops() {
	global $modula_crop_dir, $modula_crop_metadata;
	modula_crop_fixture( 'shot.JPG' );
	touch( $modula_crop_dir . '/shot-20x15_c.jpg' );
	touch( $modula_crop_dir . '/shot-10x5.JPG' );
	$modula_crop_metadata[7]['image_meta']['resized_images'] = array( '20x15_c', '10x5' );
}

modula_crop_two_crops();
$modula_crop_replacement_crops = new ReflectionMethod( '\Modula\V2\Abilities\Replacement', 'crops' );
$modula_crop_replacement_crops->setAccessible( true );
$modula_crop_collected = array_map( 'basename', $modula_crop_replacement_crops->invoke( null, 7 ) );
// A case-insensitive disk (macOS, Windows) sees each crop under both spellings.
$modula_crop_collected = array_values( array_unique( array_map( 'strtolower', $modula_crop_collected ) ) );
modula_crop_assert_same( array( 'shot-20x15_c.jpg', 'shot-10x5.jpg' ), $modula_crop_collected, 'replacement collects normalized and legacy crops' );

modula_crop_two_crops();
$modula_crop_admin = ( new ReflectionClass( 'Modula_Admin' ) )->newInstanceWithoutConstructor();
$modula_crop_admin->delete_resized_image( 7 );
modula_crop_assert_same( array(), glob( $modula_crop_dir . '/shot-*' ), 'attachment delete removes normalized and legacy crops' );
modula_crop_assert_same(
	array( 'shot-20x15_c.jpg', 'shot-20x15_c.JPG', 'shot-10x5.jpg', 'shot-10x5.JPG' ),
	$modula_crop_deleted,
	'attachment delete tries both spellings for every suffix'
);

// --- Cleanup --------------------------------------------------------------

foreach ( glob( $modula_crop_dir . '/*' ) as $modula_crop_file ) {
	unlink( $modula_crop_file );
}
rmdir( $modula_crop_dir );
rmdir( dirname( $modula_crop_dir ) );
rmdir( $modula_crop_uploads['basedir'] );
rmdir( $modula_crop_base );

if ( $modula_crop_failures ) {
	echo "\n{$modula_crop_failures} failure(s)\n";
	exit( 1 );
}
echo "\nall passed\n";
