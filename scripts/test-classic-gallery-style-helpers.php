<?php
/**
 * CLI seam test: classic visitor CSS root, width, and item template.
 *
 * php scripts/test-classic-gallery-style-helpers.php
 *
 * @package Modula
 */

if ( ! function_exists( 'esc_attr' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_attr( $text ) {
		return htmlspecialchars( (string) $text, ENT_QUOTES, 'UTF-8' );
	}
}

if ( ! function_exists( 'wp_strip_all_tags' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function wp_strip_all_tags( $text ) {
		return strip_tags( $text );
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

if ( ! function_exists( 'sanitize_hex_color' ) ) {
	/**
	 * @param string $color Color.
	 * @return string|null
	 */
	function sanitize_hex_color( $color ) {
		if ( preg_match( '/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', (string) $color ) ) {
			return $color;
		}
		return null;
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

require_once dirname( __DIR__ ) . '/includes/core/helpers/class-modula-helper.php';

$failed = 0;

/**
 * @param bool   $ok      Assertion.
 * @param string $message Message.
 * @return void
 */
function modula_classic_style_assert( $ok, $message ) {
	global $failed;
	if ( $ok ) {
		echo "ok  {$message}\n";
		return;
	}
	++$failed;
	echo "FAIL  {$message}\n";
}

modula_classic_style_assert(
	'modula-1989' === Modula_Helper::classic_gallery_css_root_id( 'modula-1989' ),
	'prefixed gallery_id is not prefixed again'
);
modula_classic_style_assert(
	'jtg-1989' === Modula_Helper::classic_gallery_css_root_id( 'jtg-1989' ),
	'legacy jtg- gallery_id is unchanged'
);
modula_classic_style_assert(
	'modula-1989' === Modula_Helper::classic_gallery_css_root_id( '1989' ),
	'numeric id gets modula- prefix'
);

modula_classic_style_assert(
	123 === Modula_Helper::classic_gallery_post_id( 'modula-123' ),
	'modula- prefix resolves to numeric post id'
);
modula_classic_style_assert(
	123 === Modula_Helper::classic_gallery_post_id( 'jtg-123' ),
	'legacy jtg- prefix resolves to numeric post id'
);
modula_classic_style_assert(
	123 === Modula_Helper::classic_gallery_post_id( '123' ),
	'bare numeric gallery_id resolves to post id'
);
modula_classic_style_assert(
	123 === Modula_Helper::classic_gallery_post_id( 123 ),
	'integer gallery_id resolves to post id'
);

modula_classic_style_assert(
	'100%' === Modula_Helper::classic_gallery_css_width_value( '100%' ),
	'percent width is not given a px suffix'
);
modula_classic_style_assert(
	'50%' === Modula_Helper::classic_gallery_css_width_value( '50%' ),
	'50% width is not given a px suffix'
);
modula_classic_style_assert(
	'800px' === Modula_Helper::classic_gallery_css_width_value( '800' ),
	'unitless width gets px'
);
modula_classic_style_assert(
	'100%' === Modula_Helper::classic_gallery_css_width_value( 'Auto' ),
	'Auto width becomes 100%'
);
modula_classic_style_assert(
	'100%' === Modula_Helper::classic_gallery_css_width_value( '' ),
	'empty width becomes 100%'
);

modula_classic_style_assert(
	'pufrobo' === Modula_Helper::classic_item_template_name(
		array(
			'effect'        => 'pufrobo',
			'hover_builder' => array( 'cardTreatment' => 'zoom' ),
		)
	),
	'hover_builder does not force the empty overlay template'
);
modula_classic_style_assert(
	'none' === Modula_Helper::classic_item_template_name( array( 'effect' => 'none' ) ),
	'effect none uses the empty overlay template'
);
modula_classic_style_assert(
	'pufrobo' === Modula_Helper::classic_item_template_name( array() ),
	'missing effect defaults to pufrobo'
);
modula_classic_style_assert(
	! Modula_Helper::is_truthy_flag( '0' ),
	'string 0 is not a truthy flag'
);
modula_classic_style_assert(
	Modula_Helper::is_truthy_flag( '1' ),
	'string 1 is a truthy flag'
);

modula_classic_style_assert(
	'#modula-1989.modula-loaded-scale .modula-item:not(.modula-item--embedded) .modula-item-content'
		=== Modula_Helper::classic_inview_reveal_selector( '1989' ),
	'inView reveal selector does not nest the gallery root id'
);
modula_classic_style_assert(
	false === strpos(
		Modula_Helper::classic_inview_reveal_selector( 'modula-42' ),
		'#modula-42.modula-loaded-scale #modula-42'
	),
	'inView reveal selector never duplicates #modula-id'
);

modula_classic_style_assert(
	false !== strpos(
		Modula_Helper::classic_hover_overlay_css(
			'1989',
			array(
				'effect'       => 'pufrobo',
				'hoverColor'   => '#000000',
				'hoverOpacity' => 50,
			)
		),
		'#modula-1989 .modula-item .modula-item-overlay{background-color:#000000;}'
	),
	'classic hover overlay emits background-color'
);
modula_classic_style_assert(
	false !== strpos(
		Modula_Helper::classic_hover_overlay_css(
			'1989',
			array(
				'effect'       => 'pufrobo',
				'hoverColor'   => '#000000',
				'hoverOpacity' => 50,
			)
		),
		'#modula-1989 .modula-item:hover img{opacity:0.5;}'
	),
	'classic hover overlay emits image dim from hoverOpacity'
);
modula_classic_style_assert(
	'' === Modula_Helper::classic_hover_overlay_css( '1989', array( 'effect' => 'none' ) ),
	'effect none skips hover overlay CSS'
);

if ( $failed ) {
	echo "\n{$failed} failed\n";
	exit( 1 );
}

echo "\nall passed\n";
exit( 0 );
