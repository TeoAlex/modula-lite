<?php
/**
 * CLI seam test: per-item Redirect URL skips Fancybox (classic link assembly).
 *
 * php scripts/test-per-item-redirect-link.php
 *
 * @package Modula
 */

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_redirect_link_assert( $ok, $message ) {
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

require_once dirname( __DIR__ ) . '/includes/public/helpers/modula-helper-functions.php';

/**
 * @param array<string, mixed> $item     Image row.
 * @param array<string, mixed> $settings Gallery settings.
 * @return array<string, mixed>
 */
function modula_redirect_link_item_data( $item, $settings ) {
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

$redirect_item = array(
	'id'     => 42,
	'link'   => 'https://example.com/out',
	'target' => '1',
	'title'  => 'Redirect tile',
);

$fancybox_redirect = modula_redirect_link_item_data(
	$redirect_item,
	array(
		'lightbox'   => 'fancybox',
		'gallery_id' => 'modula-9',
	)
);

modula_redirect_link_assert(
	isset( $fancybox_redirect['link_attributes']['href'] )
		&& 'https://example.com/out' === $fancybox_redirect['link_attributes']['href'],
	'fancybox + Redirect URL uses the custom href'
);
modula_redirect_link_assert(
	in_array( 'modula-simple-link', $fancybox_redirect['link_classes'], true ),
	'fancybox + Redirect URL marks the tile link as a simple link'
);
modula_redirect_link_assert(
	! isset( $fancybox_redirect['link_attributes']['role'] )
		|| 'button' !== $fancybox_redirect['link_attributes']['role'],
	'fancybox + Redirect URL is not a lightbox button'
);
modula_redirect_link_assert(
	isset( $fancybox_redirect['link_attributes']['target'] )
		&& '_blank' === $fancybox_redirect['link_attributes']['target'],
	'fancybox + Redirect URL honors open-in-new-tab'
);

$follow_gallery = modula_redirect_link_item_data(
	array(
		'id'    => 43,
		'link'  => '   ',
		'title' => 'Follow gallery',
	),
	array(
		'lightbox'   => 'fancybox',
		'gallery_id' => 'modula-9',
	)
);

modula_redirect_link_assert(
	in_array( 'modula-simple-link', $follow_gallery['link_classes'], true ) === false,
	'fancybox + empty URL does not use a simple link'
);
modula_redirect_link_assert(
	isset( $follow_gallery['link_attributes']['role'] )
		&& 'button' === $follow_gallery['link_attributes']['role'],
	'fancybox + empty URL still opens the lightbox'
);

$hybrid = modula_redirect_link_item_data(
	$redirect_item,
	array(
		'lightbox'   => 'lightbox-prefer-url',
		'gallery_id' => 'modula-9',
	)
);

modula_redirect_link_assert(
	isset( $hybrid['link_attributes']['href'] )
		&& 'https://example.com/out' === $hybrid['link_attributes']['href'],
	'hybrid + custom URL still navigates'
);
modula_redirect_link_assert(
	in_array( 'modula-simple-link', $hybrid['link_classes'], true ),
	'hybrid + custom URL still uses a simple link'
);

if ( $failed > 0 ) {
	echo "\n{$failed} failed\n";
	exit( 1 );
}

echo "\nAll passed\n";
exit( 0 );
