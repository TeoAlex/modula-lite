<?php
/**
 * CLI seam test: Custom URL Fancybox → hybrid Image click eligibility + transform.
 *
 * php scripts/test-custom-url-hybrid-migrate.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_cuh_assert( $ok, $message ) {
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
require_once dirname( __DIR__ ) . '/includes/public/helpers/modula-custom-url-hybrid-migrate.php';

modula_cuh_assert(
	function_exists( 'modula_custom_url_hybrid_gallery_is_eligible' ),
	'modula_custom_url_hybrid_gallery_is_eligible is available'
);
modula_cuh_assert(
	function_exists( 'modula_custom_url_hybrid_apply_flat_settings' ),
	'modula_custom_url_hybrid_apply_flat_settings is available'
);

$images_with_url = array(
	array(
		'id'   => 1,
		'link' => 'https://example.com/a',
	),
);

$images_empty_link = array(
	array(
		'id'   => 1,
		'link' => '',
	),
);

$images_whitespace_link = array(
	array(
		'id'   => 1,
		'link' => "  \t  ",
	),
);

modula_cuh_assert(
	modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'fancybox' ),
		$images_with_url
	),
	'Fancybox + Custom URL → eligible'
);

$transformed = modula_custom_url_hybrid_apply_flat_settings(
	array(
		'lightbox' => 'fancybox',
		'width'    => '100%',
	)
);
modula_cuh_assert(
	isset( $transformed['lightbox'] ) && 'lightbox-prefer-url' === $transformed['lightbox'],
	'transform sets lightbox to lightbox-prefer-url'
);
modula_cuh_assert(
	isset( $transformed['width'] ) && '100%' === $transformed['width'],
	'transform leaves other flat keys alone'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'fancybox' ),
		$images_empty_link
	),
	'Fancybox + no Custom URLs → not eligible'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'fancybox' ),
		$images_whitespace_link
	),
	'Fancybox + whitespace-only link → not eligible'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'lightbox-prefer-url' ),
		$images_with_url
	),
	'already hybrid → not eligible'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'external-url' ),
		$images_with_url
	),
	'External URL / Go to URL + Custom URL → not eligible'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'no-link' ),
		$images_with_url
	),
	'No link → not eligible'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'attachment-page' ),
		$images_with_url
	),
	'attachment-page → not eligible'
);

modula_cuh_assert(
	modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'direct' ),
		$images_with_url
	),
	'legacy direct coerces like Fancybox → eligible'
);

$from_direct = modula_custom_url_hybrid_apply_flat_settings(
	array( 'lightbox' => 'direct' )
);
modula_cuh_assert(
	isset( $from_direct['lightbox'] ) && 'lightbox-prefer-url' === $from_direct['lightbox'],
	'transform from legacy direct → lightbox-prefer-url'
);

modula_cuh_assert(
	! modula_custom_url_hybrid_gallery_is_eligible(
		array( 'lightbox' => 'fancybox' ),
		array()
	),
	'empty images list → not eligible'
);

if ( $failed > 0 ) {
	echo "\n{$failed} failed\n";
	exit( 1 );
}

echo "\nAll passed\n";
exit( 0 );
