<?php
/**
 * One-off utility: generates modula-settings and modula-images key inventory with types.
 * Run from WordPress root: php path/to/modula-lite/scripts/generate-settings-inventory.php [wp_root]
 * Or from plugin dir: php scripts/generate-settings-inventory.php
 *
 * Output: modula-settings-schema.json in plugin root (and prints path to stdout).
 *
 * @package Modula
 */

// Optional: path to WordPress root (where wp-load.php lives).
$wp_root = isset( $argv[1] ) ? rtrim( $argv[1], '/' ) : null;

if ( ! $wp_root ) {
	// Assume run from WordPress root, or from modula-lite/scripts/ (go up to WP root).
	$cwd = getcwd();
	$script_dir = __DIR__;
	// Try: same dir as script's parent's parent's parent's parent = wp-content; one more = root.
	$guessed = realpath( $script_dir . '/../../../../' );
	if ( $guessed && file_exists( $guessed . '/wp-load.php' ) ) {
		$wp_root = $guessed;
	} else {
		$wp_root = $cwd;
	}
}

$wp_load = $wp_root . '/wp-load.php';
if ( ! file_exists( $wp_load ) ) {
	fwrite( STDERR, "wp-load.php not found at: {$wp_load}\n" );
	fwrite( STDERR, "Usage: php generate-settings-inventory.php [path_to_wordpress_root]\n" );
	exit( 1 );
}

require_once $wp_load;

if ( ! class_exists( 'Modula_CPT_Fields_Helper' ) ) {
	fwrite( STDERR, "Modula plugin not active or Modula_CPT_Fields_Helper not loaded.\n" );
	exit( 1 );
}

$fields_all = Modula_CPT_Fields_Helper::get_fields( 'all' );
$defaults   = Modula_CPT_Fields_Helper::get_defaults();

// Build modula-settings inventory: every key with type and optional tab/default.
$settings_inventory = array();

foreach ( $fields_all as $tab => $fields ) {
	foreach ( $fields as $field_id => $field ) {
		$type = isset( $field['data_type'] ) ? $field['data_type'] : 'string';
		$settings_inventory[ $field_id ] = array(
			'key'     => $field_id,
			'type'    => $type,
			'tab'     => $tab,
			'ui_type' => isset( $field['type'] ) ? $field['type'] : null,
			'default' => array_key_exists( $field_id, $defaults ) ? $defaults[ $field_id ] : ( isset( $field['default'] ) ? $field['default'] : null ),
		);
	}
}

// Add keys from defaults that are not in fields (e.g. upload_position, filterClick, script, columns).
foreach ( $defaults as $key => $default_value ) {
	if ( isset( $settings_inventory[ $key ] ) ) {
		continue;
	}
	$settings_inventory[ $key ] = array(
		'key'     => $key,
		'type'    => gettype( $default_value ) === 'integer' ? 'number' : ( gettype( $default_value ) === 'boolean' ? 'bool' : 'text' ),
		'tab'     => null,
		'ui_type' => null,
		'default' => $default_value,
	);
}

// upload_position is set in sanitize_settings, not in fields.
if ( ! isset( $settings_inventory['upload_position'] ) ) {
	$settings_inventory['upload_position'] = array(
		'key'     => 'upload_position',
		'type'    => 'text',
		'tab'     => null,
		'ui_type' => null,
		'default' => 'end',
	);
}

// Sort by key for readable output.
ksort( $settings_inventory );
$settings_inventory = array_values( $settings_inventory );

// Build modula-images (per-item) attribute inventory.
$image_attributes = apply_filters( 'modula_gallery_image_attributes', array( 'id', 'alt', 'title', 'description', 'halign', 'valign', 'link', 'target', 'width', 'height', 'togglelightbox', 'hide_title' ) );

$image_type_map = array(
	'id'             => 'number',
	'alt'            => 'text',
	'title'          => 'text',
	'description'    => 'text',
	'halign'         => 'text',
	'valign'         => 'text',
	'link'           => 'url',
	'target'         => 'number',
	'width'          => 'number',
	'height'         => 'number',
	'togglelightbox' => 'number',
	'hide_title'     => 'number',
);

$images_inventory = array();
foreach ( $image_attributes as $attr ) {
	$images_inventory[] = array(
		'key'  => $attr,
		'type' => isset( $image_type_map[ $attr ] ) ? $image_type_map[ $attr ] : 'text',
	);
}

$schema = array(
	'generated_at'       => date( 'c' ),
	'modula-settings'   => $settings_inventory,
	'modula-images'     => $images_inventory,
);

$json = wp_json_encode( $schema, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE );

// Plugin path: find Modula main file to get plugin dir.
$plugin_path = null;
if ( defined( 'MODULA_PATH' ) ) {
	$plugin_path = MODULA_PATH;
} else {
	$plugins_dir = WP_PLUGIN_DIR;
	foreach ( array( 'modula-best-grid-gallery', 'modula-lite' ) as $dir ) {
		$search = $plugins_dir . '/' . $dir;
		if ( is_dir( $search ) && file_exists( $search . '/modula.php' ) ) {
			$plugin_path = $search . '/';
			break;
		}
	}
}

if ( ! $plugin_path ) {
	echo $json;
	exit( 0 );
}

$out_file = $plugin_path . 'modula-settings-schema.json';
// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
file_put_contents( $out_file, $json );

echo "Schema written to: " . $out_file . "\n";
echo "Keys: modula-settings " . count( $settings_inventory ) . ", modula-images " . count( $images_inventory ) . "\n";
