<?php
/**
 * CLI seam tests: frontend adapter honors gallery lazy-load on visitor bootstrap.
 *
 * php scripts/test-frontend-adapter-lazy-load.php
 *
 * @package Modula
 */

$modula_adapter_lazy_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_adapter_lazy_assert( $ok, $msg ) {
	global $modula_adapter_lazy_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_adapter_lazy_failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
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

if ( ! function_exists( 'esc_attr' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_attr( $text ) {
		return (string) $text;
	}
}

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * @param string $hook Hook.
	 * @param mixed  $value Value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		unset( $hook );
		return $value;
	}
}

if ( ! function_exists( 'wp_get_original_image_url' ) ) {
	/**
	 * @param int $id Attachment ID.
	 * @return string|false
	 */
	function wp_get_original_image_url( $id ) {
		unset( $id );
		return false;
	}
}

if ( ! function_exists( 'wp_get_attachment_image_src' ) ) {
	/**
	 * @param int    $id   Attachment ID.
	 * @param string $size Size.
	 * @return false
	 */
	function wp_get_attachment_image_src( $id, $size = 'thumbnail' ) {
		unset( $id, $size );
		return false;
	}
}

if ( ! function_exists( 'wp_get_attachment_url' ) ) {
	/**
	 * @param int $id Attachment ID.
	 * @return false
	 */
	function wp_get_attachment_url( $id ) {
		unset( $id );
		return false;
	}
}

if ( ! function_exists( 'modula_run_lazy_load' ) ) {
	/**
	 * @param array $settings Gallery settings.
	 * @return bool
	 */
	function modula_run_lazy_load( $settings ) {
		return isset( $settings['lazy_load'] ) && 1 === (int) $settings['lazy_load'];
	}
}

if ( ! class_exists( 'Modula_Helper', false ) ) {
	/**
	 * Minimal helper stub for adapter tests.
	 */
	class Modula_Helper {
		/**
		 * @param mixed $value Flag.
		 * @return bool
		 */
		public static function is_truthy_flag( $value ) {
			return ! empty( $value ) && '0' !== (string) $value && false !== $value;
		}

		/**
		 * @param array  $image Image row.
		 * @param string $key   Key.
		 * @return string
		 */
		public static function get_title( $image, $key ) {
			unset( $key );
			return isset( $image['title'] ) ? (string) $image['title'] : '';
		}

		/**
		 * @param array  $image Image row.
		 * @param string $key   Key.
		 * @return string
		 */
		public static function get_description( $image, $key ) {
			unset( $key );
			return isset( $image['description'] ) ? (string) $image['description'] : '';
		}
	}
}

if ( ! class_exists( 'Modula_Shortcode', false ) ) {
	/**
	 * Minimal shortcode stub — convert_config only needs a thin js_config.
	 */
	class Modula_Shortcode {
		/**
		 * @param array  $settings Settings.
		 * @param string $type     Type.
		 * @param bool   $in_view  In view.
		 * @return array
		 */
		public static function get_jsconfig( $settings, $type, $in_view = false ) {
			unset( $type, $in_view );
			return array(
				'gutter'           => 10,
				'desktopGutter'    => 10,
				'tabletGutter'     => 10,
				'mobileGutter'     => 10,
				'enableResponsive' => 0,
				'tabletColumns'    => 2,
				'mobileColumns'    => 1,
				'height'           => 800,
				'lightbox'         => 'fancybox',
				'lightboxOpts'     => array(),
				'enableTwitter'    => false,
				'enableFacebook'   => false,
				'enableWhatsapp'   => false,
				'enablePinterest'  => false,
				'enableLinkedin'   => false,
				'enableEmail'      => false,
				'randomFactor'     => 0,
				'inView'           => false,
				'email_subject'    => '',
				'email_message'    => '',
				'lazyLoad'         => modula_run_lazy_load( $settings ) ? 1 : 0,
			);
		}
	}
}

require_once dirname( __DIR__ ) . '/includes/public/helpers/class-modula-frontend-adapter.php';

$config_off = Modula_Frontend_Adapter::convert_config(
	array(
		'lazy_load' => 0,
		'type'      => 'grid',
	),
	'grid',
	false
);
modula_adapter_lazy_assert(
	isset( $config_off['lazyLoad'] ) && 0 === (int) $config_off['lazyLoad'],
	'convert_config: lazy_load 0 → config.lazyLoad 0'
);

$config_on = Modula_Frontend_Adapter::convert_config(
	array(
		'lazy_load' => 1,
		'type'      => 'grid',
	),
	'grid',
	false
);
modula_adapter_lazy_assert(
	isset( $config_on['lazyLoad'] ) && 1 === (int) $config_on['lazyLoad'],
	'convert_config: lazy_load 1 → config.lazyLoad 1'
);

$config_bool_on = Modula_Frontend_Adapter::convert_config(
	array(
		'lazy_load' => true,
		'type'      => 'grid',
	),
	'grid',
	false
);
modula_adapter_lazy_assert(
	isset( $config_bool_on['lazyLoad'] ) && 1 === (int) $config_bool_on['lazyLoad'],
	'convert_config: lazy_load true (v2 bool) → config.lazyLoad 1'
);

$config_bool_off = Modula_Frontend_Adapter::convert_config(
	array(
		'lazy_load' => false,
		'type'      => 'grid',
	),
	'grid',
	false
);
modula_adapter_lazy_assert(
	isset( $config_bool_off['lazyLoad'] ) && 0 === (int) $config_bool_off['lazyLoad'],
	'convert_config: lazy_load false (v2 bool) → config.lazyLoad 0'
);

$item_data_off = array(
	'title'            => 't',
	'description'      => 'd',
	'lazyLoad'         => false,
	'hide_title'       => false,
	'hide_description' => false,
	'hide_socials'     => true,
	'item_classes'     => array( 'modula-item' ),
	'item_attributes'  => array(),
	'link_classes'     => array(),
	'link_attributes'  => array(),
	'img_classes'      => array( 'pic' ),
	'img_attributes'   => array(
		'src'       => 'https://example.test/a.jpg',
		'data-full' => 'https://example.test/a.jpg',
		'alt'       => '',
	),
	'image_full'       => 'https://example.test/a.jpg',
);

$converted_off = Modula_Frontend_Adapter::convert_item_from_item_data(
	$item_data_off,
	array( 'id' => 42 ),
	array(
		'lazy_load' => 0,
		'type'      => 'grid',
	)
);
modula_adapter_lazy_assert(
	is_array( $converted_off ) && 0 === (int) $converted_off['lazyLoad'],
	'convert_item_from_item_data: item lazyLoad false → 0'
);

$item_data_on               = $item_data_off;
$item_data_on['lazyLoad']   = true;
$converted_on               = Modula_Frontend_Adapter::convert_item_from_item_data(
	$item_data_on,
	array( 'id' => 42 ),
	array(
		'lazy_load' => 1,
		'type'      => 'grid',
	)
);
modula_adapter_lazy_assert(
	is_array( $converted_on ) && 1 === (int) $converted_on['lazyLoad'],
	'convert_item_from_item_data: item lazyLoad true → 1'
);

/*
 * Embedded-style intentional off must stay off even if gallery settings say on.
 */
$item_embedded             = $item_data_off;
$item_embedded['lazyLoad'] = 0;
$converted_embedded        = Modula_Frontend_Adapter::convert_item_from_item_data(
	$item_embedded,
	array( 'id' => 99 ),
	array(
		'lazy_load' => 1,
		'type'      => 'grid',
	)
);
modula_adapter_lazy_assert(
	is_array( $converted_embedded ) && 0 === (int) $converted_embedded['lazyLoad'],
	'item lazyLoad 0 wins over gallery lazy_load 1'
);

if ( $modula_adapter_lazy_failures > 0 ) {
	echo "\n{$modula_adapter_lazy_failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll frontend adapter lazy-load seam tests passed.\n";
exit( 0 );
