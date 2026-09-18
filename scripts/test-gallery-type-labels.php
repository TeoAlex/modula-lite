<?php
/**
 * CLI seam: gallery type product names for the listing subtitle.
 *
 * php scripts/test-gallery-type-labels.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_gallery_type_labels_assert( $ok, $msg ) {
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

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text   English string.
	 * @param string $domain Text domain.
	 * @return string
	 */
	function __( $text, $domain = '' ) {
		unset( $domain );
		return $text;
	}
}

$root = dirname( __DIR__ );
require_once $root . '/includes/v2/settings/class-settings-schema-document.php';
require_once $root . '/includes/v2/settings/class-gallery-type-labels.php';

use Modula\V2\Settings\Gallery_Type_Labels;
use Modula\V2\Settings\Settings_Schema_Document;

modula_gallery_type_labels_assert(
	class_exists( Gallery_Type_Labels::class, false ),
	'Gallery_Type_Labels is loadable'
);

modula_gallery_type_labels_assert(
	'Masonry' === Gallery_Type_Labels::label_for( 'grid' ),
	'grid (masonry) lists as Masonry, not Grid'
);

modula_gallery_type_labels_assert(
	'Justified grid' === Gallery_Type_Labels::label_for( 'justified-grid' ),
	'justified-grid lists as Justified grid'
);

modula_gallery_type_labels_assert(
	'Parallax' === Gallery_Type_Labels::label_for( 'parallax-masonry' ),
	'parallax-masonry lists as Parallax'
);

modula_gallery_type_labels_assert(
	'Video gallery' === Gallery_Type_Labels::label_for( 'video' ),
	'video lists as Video gallery'
);

modula_gallery_type_labels_assert(
	'BnB (hero + grid)' === Gallery_Type_Labels::label_for( 'bnb' ),
	'bnb lists as BnB (hero + grid)'
);

modula_gallery_type_labels_assert(
	'Uniform grid' === Gallery_Type_Labels::label_for( 'uniform-grid' ),
	'uniform-grid lists as Uniform grid'
);

modula_gallery_type_labels_assert(
	'Fit grid' === Gallery_Type_Labels::label_for( 'fit-grid' ),
	'fit-grid lists as Fit grid'
);

modula_gallery_type_labels_assert(
	'Custom grid' === Gallery_Type_Labels::label_for( 'custom-grid' ),
	'custom-grid lists as Custom grid'
);

modula_gallery_type_labels_assert(
	'Creative' === Gallery_Type_Labels::label_for( 'creative-gallery' ),
	'creative-gallery lists as Creative'
);

modula_gallery_type_labels_assert(
	'Polaroid' === Gallery_Type_Labels::label_for( 'polaroid' ),
	'polaroid lists as Polaroid'
);

modula_gallery_type_labels_assert(
	'Template' === Gallery_Type_Labels::label_for( 'template' ),
	'template lists as Template'
);

modula_gallery_type_labels_assert(
	'Showcase' === Gallery_Type_Labels::label_for( 'showcase' ),
	'showcase lists as Showcase'
);

modula_gallery_type_labels_assert(
	'Story' === Gallery_Type_Labels::label_for( 'story' ),
	'story lists as Story'
);

modula_gallery_type_labels_assert(
	'Slider' === Gallery_Type_Labels::label_for( 'slider' ),
	'slider lists as Slider'
);

modula_gallery_type_labels_assert(
	'masonry' === Gallery_Type_Labels::label_for( 'masonry' ),
	'legacy masonry slug is not a schema key; lists as the raw slug'
);

modula_gallery_type_labels_assert(
	'not-a-type' === Gallery_Type_Labels::label_for( 'not-a-type' ),
	'unknown slug lists as the raw slug'
);

modula_gallery_type_labels_assert(
	'' === Gallery_Type_Labels::label_for( '' ),
	'empty type lists as empty'
);

$tree    = Settings_Schema_Document::get_settings_tree_raw();
$enum    = isset( $tree['general']['type']['enum'] ) && is_array( $tree['general']['type']['enum'] )
	? $tree['general']['type']['enum']
	: array();
$labels  = Settings_Schema_Document::get_enum_option_labels( 'general', 'type' );
$missing = array();
foreach ( $enum as $slug ) {
	if ( ! is_string( $slug ) || '' === $slug ) {
		continue;
	}
	if ( ! isset( $labels[ $slug ] ) || ! is_string( $labels[ $slug ] ) || '' === $labels[ $slug ] ) {
		$missing[] = $slug;
	}
}
modula_gallery_type_labels_assert(
	array() === $missing,
	'every general.type enum value has a schema option label' . ( empty( $missing ) ? '' : ' (missing: ' . implode( ', ', $missing ) . ')' )
);

if ( $failures > 0 ) {
	fwrite( STDERR, "{$failures} failure(s)\n" );
	exit( 1 );
}

echo "All gallery type label seam tests passed.\n";
exit( 0 );
