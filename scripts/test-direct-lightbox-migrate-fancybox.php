<?php
/**
 * CLI seam test: retire Direct link; coerce stored `direct` → Fancybox.
 *
 * php scripts/test-direct-lightbox-migrate-fancybox.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_direct_lb_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function esc_html__( $text, $domain = '' ) {
		unset( $domain );
		return (string) $text;
	}
}

if ( ! function_exists( 'absint' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return int
	 */
	function absint( $value ) {
		return abs( (int) $value );
	}
}

if ( ! function_exists( 'wp_get_attachment_caption' ) ) {
	/**
	 * @param int $attachment_id Attachment id.
	 * @return string
	 */
	function wp_get_attachment_caption( $attachment_id ) {
		unset( $attachment_id );
		return '';
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook  Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		unset( $hook );
		return $value;
	}
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require_once dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';
require_once dirname( __DIR__ ) . '/includes/v2/settings/class-sanitizer.php';

modula_direct_lb_assert(
	function_exists( 'modula_coerce_lightbox_click_mode' ),
	'modula_coerce_lightbox_click_mode is available'
);

modula_direct_lb_assert(
	'fancybox' === modula_coerce_lightbox_click_mode( 'direct' ),
	'coerce maps direct → fancybox'
);
modula_direct_lb_assert(
	'no-link' === modula_coerce_lightbox_click_mode( 'no-link' ),
	'coerce leaves no-link alone'
);

$migrated = \Modula\V2\Settings\Sanitizer::migrate_lightbox_legacy_keys(
	array(
		'lightbox' => 'direct',
	)
);
modula_direct_lb_assert(
	isset( $migrated['lightbox'] ) && 'fancybox' === $migrated['lightbox'],
	'sanitizer lightbox migrate maps direct → fancybox'
);

/**
 * @param array<string, mixed> $item     Image row.
 * @param array<string, mixed> $settings Gallery settings.
 * @return array<string, mixed>
 */
function modula_direct_lb_item_data( $item, $settings ) {
	$item_data = array(
		'lightbox'        => $settings['lightbox'],
		'image_full'      => 'https://cdn.example.com/full.jpg',
		'link_classes'    => array( 'tile-inner', 'modula-item-link' ),
		'item_classes'    => array( 'modula-item' ),
		'link_attributes' => array(),
		'img_attributes'  => array(),
	);
	return modula_check_lightboxes_and_links( $item_data, $item, $settings );
}

$legacy_direct = modula_direct_lb_item_data(
	array(
		'id'    => 42,
		'link'  => '',
		'title' => 'Legacy direct',
	),
	array(
		'lightbox'   => 'direct',
		'gallery_id' => 'modula-9',
	)
);

modula_direct_lb_assert(
	in_array( 'modula-simple-link', $legacy_direct['link_classes'], true ) === false,
	'legacy direct does not use a simple file link'
);
modula_direct_lb_assert(
	isset( $legacy_direct['link_attributes']['role'] )
		&& 'button' === $legacy_direct['link_attributes']['role'],
	'legacy direct opens Fancybox (button role)'
);
modula_direct_lb_assert(
	isset( $legacy_direct['link_attributes']['aria-label'] )
		&& false !== stripos( (string) $legacy_direct['link_attributes']['aria-label'], 'lightbox' ),
	'legacy direct uses lightbox aria-label'
);

if ( $failed > 0 ) {
	echo "\n{$failed} failed\n";
	exit( 1 );
}

echo "\nAll passed\n";
exit( 0 );
