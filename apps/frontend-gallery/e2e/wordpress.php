<?php
/**
 * Local-only fixture operations, invoked by WP-CLI from run.cjs.
 * No HTTP endpoint, existing user credentials, or production-site support.
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit( 1 );
}

$action = getenv( 'MODULA_E2E_ACTION' );
$run    = getenv( 'MODULA_E2E_RUN' );
$key    = 'modula_wordpress_e2e_lock';
$marker = '_modula_wordpress_e2e_run';

if ( ! preg_match( '/^modula-e2e-[a-f0-9]{16}$/', $run ) || 'http://localhost:10003' !== untrailingslashit( get_option( 'siteurl' ) ) || is_multisite() ) {
	WP_CLI::error( 'Only the designated single-site localhost:10003 dev installation is supported.' );
}

require_once ABSPATH . 'wp-admin/includes/plugin.php';
require_once ABSPATH . 'wp-admin/includes/image.php';
require_once ABSPATH . 'wp-admin/includes/user.php';

function modula_e2e_output( $value ) {
	WP_CLI::line( 'MODULA_E2E_JSON:' . wp_json_encode( $value, JSON_UNESCAPED_SLASHES ) );
}

function modula_e2e_insert( $data ) {
	$run = getenv( 'MODULA_E2E_RUN' );
	$marker = '_modula_wordpress_e2e_run';
	$data['post_title'] = $run . ' ' . $data['post_title'];
	$data['post_name']  = sanitize_title( $data['post_title'] );
	$data['meta_input'][ $marker ] = $run;
	$id = wp_insert_post( $data, true );
	if ( is_wp_error( $id ) ) {
		WP_CLI::error( $id );
	}
	return $id;
}

if ( 'begin' === $action ) {
	$plugins = get_plugins();
	$owned   = array();
	foreach ( $plugins as $file => $plugin ) {
		$directory = realpath( WP_PLUGIN_DIR . '/' . dirname( $file ) );
		if ( realpath( getenv( 'MODULA_E2E_LITE_ROOT' ) ) === $directory ) {
			$owned['lite'] = $file;
		}
		if ( realpath( getenv( 'MODULA_E2E_PRO_ROOT' ) ) === $directory ) {
			$owned['pro'] = $file;
		}
	}
	if ( count( $owned ) !== 2 || ! is_plugin_active( $owned['lite'] ) || version_compare( $plugins[ $owned['pro'] ]['Version'], '3.0.0', '<' ) ) {
		WP_CLI::error( 'Expected active workspace Lite and installed Compatible Pro symlinks.' );
	}
	$state = array( 'run' => $run, 'active_plugins' => get_option( 'active_plugins' ), 'plugins' => $owned );
	if ( ! add_option( $key, $state, '', false ) ) {
		WP_CLI::error( 'Another run owns the site lock. Recover that run before starting another.' );
	}
	modula_e2e_output( array_merge( $state, array( 'wordpress' => get_bloginfo( 'version' ), 'php' => PHP_VERSION, 'plugin_versions' => array_map( function ( $file ) use ( $plugins ) { return $plugins[ $file ]['Version']; }, $owned ) ) ) );
	return;
}

$state = get_option( $key );
if ( ! is_array( $state ) || $state['run'] !== $run ) {
	WP_CLI::error( 'This run does not own the site lock; refusing to mutate the site.' );
}

if ( 'mode' === $action ) {
	if ( 'lite' === getenv( 'MODULA_E2E_MODE' ) ) {
		deactivate_plugins( $state['plugins']['pro'], true );
	} elseif ( 'pro' === getenv( 'MODULA_E2E_MODE' ) ) {
		$result = activate_plugin( $state['plugins']['pro'], '', false, true );
		if ( is_wp_error( $result ) ) {
			WP_CLI::error( $result );
		}
	} else {
		WP_CLI::error( 'Unknown plugin mode.' );
	}
	modula_e2e_output( get_option( 'active_plugins' ) );
	return;
}

if ( 'restore' === $action || 'cleanup' === $action ) {
	// Preserve the exact original activation order as well as membership.
	update_option( 'active_plugins', $state['active_plugins'] );
	if ( 'cleanup' === $action ) {
		$ids = get_posts( array( 'post_type' => array( 'page', 'modula-gallery', 'attachment' ), 'post_status' => array_keys( get_post_stati() ), 'posts_per_page' => -1, 'fields' => 'ids', 'meta_key' => $marker, 'meta_value' => $run ) );
		foreach ( $ids as $id ) {
			if ( 'attachment' === get_post_type( $id ) ) {
				$deleted = wp_delete_attachment( $id, true );
			} else {
				$deleted = wp_delete_post( $id, true );
			}
			if ( ! $deleted ) {
				WP_CLI::error( 'Could not remove fixture ' . $id . '; keeping the recovery lock.' );
			}
		}
		$users = get_users( array( 'meta_key' => $marker, 'meta_value' => $run, 'fields' => 'ID' ) );
		foreach ( $users as $user_id ) {
			if ( ! wp_delete_user( $user_id ) ) {
				WP_CLI::error( 'Could not remove the temporary user; keeping the recovery lock.' );
			}
		}
		$upload = wp_upload_dir();
		$folder = $upload['basedir'] . '/' . $run;
		// Also remove files left if attachment creation failed mid-seed.
		foreach ( glob( $folder . '/*' ) ?: array() as $file ) {
			if ( is_file( $file ) && ! is_link( $file ) ) {
				wp_delete_file( $file );
			}
		}
		if ( is_dir( $folder ) && ! rmdir( $folder ) ) {
			WP_CLI::error( 'Could not remove the uploads folder; keeping the recovery lock.' );
		}
		delete_option( $key );
	}
	modula_e2e_output( array( 'active_plugins' => get_option( 'active_plugins' ), 'restored' => get_option( 'active_plugins' ) === $state['active_plugins'], 'cleaned' => 'cleanup' === $action, 'deleted_posts' => $ids ?? array(), 'deleted_users' => $users ?? array() ) );
	return;
}

if ( 'seed' !== $action ) {
	WP_CLI::error( 'Unknown fixture action.' );
}

$user_id = wp_insert_user( array( 'user_login' => $run, 'user_pass' => getenv( 'MODULA_E2E_PASSWORD' ), 'role' => 'administrator', 'user_email' => $run . '@example.invalid', 'meta_input' => array( $marker => $run ) ) );
if ( is_wp_error( $user_id ) ) {
	WP_CLI::error( $user_id );
}
wp_set_current_user( $user_id );

$uploads = wp_upload_dir();
$folder  = $uploads['basedir'] . '/' . $run;
wp_mkdir_p( $folder );
add_image_size( 'modula-e2e-small', 320, 240, true );
add_image_size( 'modula-e2e-medium', 640, 480, true );
add_image_size( 'modula-e2e-large', 1280, 960, true );
$images      = array();
$attachments = array();
for ( $i = 1; $i <= 6; $i++ ) {
	$file   = $folder . '/image-' . $i . '.jpg';
	$canvas = imagecreatetruecolor( 1600, 1200 );
	$color  = imagecolorallocate( $canvas, 30 + $i * 25, 50 + $i * 15, 180 - $i * 15 );
	imagefill( $canvas, 0, 0, $color );
	imagefilledrectangle( $canvas, 80, 80, 600 + $i * 80, 1000, imagecolorallocate( $canvas, 220, 220, 210 ) );
	imagestring( $canvas, 5, 100, 100, 'Modula E2E image ' . $i, imagecolorallocate( $canvas, 10, 10, 10 ) );
	imagejpeg( $canvas, $file, 85 );
	imagedestroy( $canvas );
	$id = wp_insert_attachment( array( 'post_title' => $run . ' image ' . $i, 'post_status' => 'inherit', 'post_mime_type' => 'image/jpeg', 'meta_input' => array( $marker => $run ) ), $file, 0, true );
	if ( is_wp_error( $id ) ) {
		WP_CLI::error( $id );
	}
	$metadata = wp_generate_attachment_metadata( $id, $file );
	wp_update_attachment_metadata( $id, $metadata );
	foreach ( array( 'small' => 320, 'medium' => 640, 'large' => 1280 ) as $size => $width ) {
		$derivative = $metadata['sizes'][ 'modula-e2e-' . $size ] ?? array();
		if ( ( $derivative['width'] ?? 0 ) !== $width || ( $derivative['height'] ?? 0 ) !== (int) ( $width * 3 / 4 ) || ! is_file( $folder . '/' . ( $derivative['file'] ?? '' ) ) ) {
			WP_CLI::error( 'WordPress did not generate the required ' . $size . ' fixture derivative.' );
		}
	}
	update_post_meta( $id, '_wp_attachment_image_alt', 'E2E image ' . $i );
	$attachments[] = array( 'id' => $id, 'metadata' => $metadata, 'url' => wp_get_attachment_url( $id ) );
	$images[] = array( 'id' => $id, 'title' => 'E2E image ' . $i, 'alt' => 'E2E image ' . $i, 'description' => 'Deterministic fixture ' . $i, 'width' => 4, 'height' => 3, 'link' => '', 'halign' => 'center', 'valign' => 'middle' );
}

$settings = array_merge( Modula_CPT_Fields_Helper::get_defaults(), array( 'type' => 'grid', 'grid_type' => '3', 'gutter' => 16, 'enable_responsive' => 1, 'tablet_columns' => 2, 'mobile_columns' => 1, 'lazy_load' => 1, 'shuffle' => 0, 'lightbox' => 'no-link', 'effect' => 'none' ) );
$galleries = array();
foreach ( array( 'visible', 'farOffscreen', 'hiddenTab', 'hiddenSlider', 'classic' ) as $name ) {
	$id = modula_e2e_insert( array( 'post_type' => 'modula-gallery', 'post_status' => 'publish', 'post_title' => $name ) );
	$flat = $settings;
	if ( 'hiddenSlider' === $name ) {
		$flat['type'] = 'slider';
	}
	update_post_meta( $id, 'modula-settings', $flat );
	update_post_meta( $id, 'modula-images', $images );
	wp_update_post( array( 'ID' => $id ) ); // Run the normal gallery save hooks.
	if ( 'classic' !== $name ) {
		update_post_meta( $id, '_modula_beta', 1 );
	}
	$galleries[ $name ] = array( 'id' => $id, 'editor' => admin_url( 'post.php?post=' . $id . '&action=edit' ), 'settings' => Modula\V2\Meta_Sync::get_settings_v2( $id ) );
}
$shortcode = function ( $name ) use ( $galleries ) { return '[modula id="' . $galleries[ $name ]['id'] . '"]'; };
$contents = array(
	'visible' => $shortcode( 'visible' ),
	'classic' => $shortcode( 'classic' ),
	'mixed' => $shortcode( 'classic' ) . $shortcode( 'hiddenTab' ),
	'catalog' => '<h2>Visible gallery</h2>' . $shortcode( 'visible' ) . '<button type="button" onclick="document.getElementById(\'e2e-hidden-tab\').hidden=false;window.dispatchEvent(new Event(\'resize\'))">Show gallery tab</button><section id="e2e-hidden-tab" hidden>' . $shortcode( 'hiddenTab' ) . '</section><button type="button" onclick="document.getElementById(\'e2e-hidden-slider\').hidden=false;window.dispatchEvent(new Event(\'resize\'))">Show Slider tab</button><section id="e2e-hidden-slider" hidden>' . $shortcode( 'hiddenSlider' ) . '</section><div style="height:6000px" aria-hidden="true"></div><h2>Far-offscreen gallery</h2>' . $shortcode( 'farOffscreen' ),
);
$pages = array();
$page_ids = array();
foreach ( $contents as $name => $content ) {
	$id = modula_e2e_insert( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $name, 'post_content' => $content ) );
	$pages[ $name ] = get_permalink( $id );
	$page_ids[ $name ] = $id;
}
modula_e2e_output( array( 'run' => $run, 'galleries' => $galleries, 'pages' => $pages, 'page_ids' => $page_ids, 'attachments' => $attachments ) );
