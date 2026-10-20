<?php
/**
 * CLI tests: Modula Settings tabs projected into settings groups, sections
 * and cards.
 *
 * Seam: Modula_Settings_Sections::project() over a get_tabs()-shaped array.
 *
 * php tests/test-settings-sections.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_sections_test_assert( $ok, $msg ) {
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

$GLOBALS['modula_sections_test_filters'] = array();

if ( ! function_exists( 'apply_filters' ) ) {
	/**
	 * Runs callbacks registered in the test filter table.
	 *
	 * @param string $hook  Filter name.
	 * @param mixed  $value Filtered value.
	 * @return mixed
	 */
	function apply_filters( $hook, $value ) {
		$args = array_slice( func_get_args(), 1 );
		foreach ( $GLOBALS['modula_sections_test_filters'][ $hook ] ?? array() as $callback ) {
			$args[0] = call_user_func_array( $callback, $args );
		}
		return $args[0];
	}
}

if ( ! function_exists( 'esc_html__' ) ) {
	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html__( $text ) {
		return $text;
	}
}

/**
 * Stands in for the license card route: available only with Compatible Pro.
 */
class Modula_License_Card {

	/**
	 * Whether the test site has Compatible Pro.
	 *
	 * @var bool
	 */
	public static $available = true;

	/**
	 * @return bool
	 */
	public static function is_available() {
		return self::$available;
	}
}

require dirname( __DIR__ ) . '/includes/admin/settings/class-modula-settings-sections.php';

/**
 * A subtab as get_tabs() builds it.
 *
 * @param string $label  Label.
 * @param bool   $locked Locked in Lite.
 * @param mixed  $badge  Plan badge.
 * @return array
 */
function modula_sections_test_subtab( $label, $locked = false, $badge = null ) {
	return array(
		'label'  => $label,
		'locked' => $locked,
		'badge'  => $badge,
		'config' => array(
			'option' => 'modula_' . strtolower( str_replace( ' ', '_', $label ) ),
			'fields' => array(
				array(
					'type' => 'toggle',
					'name' => 'enabled',
				),
			),
		),
	);
}

/**
 * Main tabs as Lite and Pro build them, plus extension cases.
 *
 * @return array
 */
function modula_sections_test_tabs() {
	return array(
		array(
			'label'   => 'Display',
			'slug'    => 'display',
			'subtabs' => array(
				'new_galleries'   => modula_sections_test_subtab( 'New galleries' ),
				'image_licensing' => modula_sections_test_subtab( 'Image Licensing' ),
				'standalone'      => modula_sections_test_subtab( 'Standalone', true, 'trio' ),
				'shortcodes'      => modula_sections_test_subtab( 'Advanced Shortcodes', true, 'trio' ),
				'gallery_extra'   => modula_sections_test_subtab( 'Gallery extra' ),
			),
		),
		array(
			'label'   => 'Optimization',
			'slug'    => 'optimization',
			'subtabs' => array(
				'compression' => modula_sections_test_subtab( 'Performance', true, '' ),
			),
		),
		array(
			'label'   => 'Protection',
			'slug'    => 'protection',
			'subtabs' => array(
				'image_guardian' => modula_sections_test_subtab( 'Image Guardian' ),
				'watermark'      => modula_sections_test_subtab( 'Watermark', true, 'business' ),
				'roles'          => modula_sections_test_subtab( 'Roles', true, 'business' ),
			),
		),
		array(
			'label'   => 'Social Media',
			'slug'    => 'social_media',
			'subtabs' => array(
				'social_media' => modula_sections_test_subtab( 'Social Media Accounts' ),
			),
		),
		array(
			'label'   => 'AI',
			'slug'    => 'ai',
			'subtabs' => array(
				'mcp_connections' => modula_sections_test_subtab( 'MCP connections' ),
				'imageseo'        => modula_sections_test_subtab( 'Modula AI' ),
			),
		),
		array(
			'label'   => 'Diagnostics',
			'slug'    => 'diagnostics',
			'subtabs' => array(
				'diagnostics' => modula_sections_test_subtab( 'Debug Log' ),
			),
		),
		array(
			'label'   => 'Migrate',
			'slug'    => 'migrate',
			'subtabs' => array(
				'migrate' => modula_sections_test_subtab( 'Migrate' ),
			),
			'save'    => false,
		),
		array(
			'label'   => 'Image Proofing',
			'slug'    => 'image_proofing',
			'subtabs' => array(
				'image_proofing' => modula_sections_test_subtab( 'Image Proofing' ),
			),
		),
		array(
			'label'   => 'Store',
			'slug'    => 'store',
			'subtabs' => array(
				'store_general' => modula_sections_test_subtab( 'Store general' ),
			),
		),
	);
}

/**
 * @param array  $groups Projection.
 * @param string $id     Section id.
 * @return array|null
 */
function modula_sections_test_section( $groups, $id ) {
	foreach ( $groups as $group ) {
		foreach ( $group['sections'] as $section ) {
			if ( $section['id'] === $id ) {
				return $section;
			}
		}
	}
	return null;
}

/**
 * @param array|null $section Section.
 * @return string[]
 */
function modula_sections_test_card_ids( $section ) {
	return null === $section ? array() : array_column( $section['cards'], 'id' );
}

/**
 * @param array  $groups  Projection.
 * @param string $card_id Card id.
 * @return array|null
 */
function modula_sections_test_card( $groups, $card_id ) {
	foreach ( $groups as $group ) {
		foreach ( $group['sections'] as $section ) {
			foreach ( $section['cards'] as $card ) {
				if ( $card['id'] === $card_id ) {
					return $card;
				}
			}
		}
	}
	return null;
}

$tabs   = modula_sections_test_tabs();
$groups = Modula_Settings_Sections::project( $tabs );

// Shape and order.
modula_sections_test_assert(
	1 === count( $groups ) && 'general' === $groups[0]['id'] && 'General' === $groups[0]['label'],
	'Lite emits one General group'
);
modula_sections_test_assert(
	array( 'galleries', 'performance', 'protection', 'ai', 'roles', 'connections', 'email', 'migrate', 'diagnostics', 'store' ) === array_column( $groups[0]['sections'], 'id' ),
	'sections follow the agreed order, an unknown main tab last'
);
modula_sections_test_assert(
	array( 'Galleries', 'Performance', 'Protection', 'AI', 'Roles', 'Connections', 'Email', 'Migrate', 'Debug', 'Store' ) === array_column( $groups[0]['sections'], 'label' ),
	'section labels, Diagnostics labelled Debug, an unknown main tab keeps its label'
);

// Mapping.
modula_sections_test_assert(
	array( 'standalone', 'shortcodes', 'image_licensing', 'new_galleries', 'gallery_extra' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'galleries' ) ),
	'Galleries orders standalone, shortcodes, licensing, new galleries, then unknown Display subtabs'
);
modula_sections_test_assert(
	array( 'watermark', 'image_guardian' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'protection' ) ),
	'Protection holds watermark then image guardian'
);
modula_sections_test_assert(
	array( 'roles' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'roles' ) ),
	'Roles moves out of the Protection main tab'
);
modula_sections_test_assert(
	array( 'imageseo', 'mcp_connections' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'ai' ) ),
	'AI holds Modula AI then MCP connections'
);
modula_sections_test_assert(
	array( 'compression' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'performance' ) )
		&& array( 'social_media' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'connections' ) )
		&& array( 'image_proofing' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'email' ) )
		&& array( 'migrate' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'migrate' ) )
		&& array( 'diagnostics' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'diagnostics' ) ),
	'Optimization, Social media, Image proofing, Migrate and Diagnostics map to their sections'
);

// Fallback: unknown subtab and unknown main tab.
modula_sections_test_assert(
	array( 'store_general' ) === modula_sections_test_card_ids( modula_sections_test_section( $groups, 'store' ) ),
	'a subtab of an unknown main tab gets a section of that main tab'
);

// Card data.
$standalone = modula_sections_test_card( $groups, 'standalone' );
modula_sections_test_assert(
	true === $standalone['locked'] && 'trio' === $standalone['badge'] && 'lite' === $standalone['owner'] && true === $standalone['saves'] && 'display' === $standalone['tab'],
	'a locked Lite card carries its lock, plan badge, owner, save flag and main tab'
);
$compression = modula_sections_test_card( $groups, 'compression' );
modula_sections_test_assert(
	null === $compression['badge'],
	'an empty badge becomes null'
);
$licensing = modula_sections_test_card( $groups, 'image_licensing' );
modula_sections_test_assert(
	false === $licensing['locked'] && null === $licensing['badge'],
	'an unlocked card has no lock and no badge'
);
modula_sections_test_assert(
	'pro' === modula_sections_test_card( $groups, 'image_guardian' )['owner']
		&& 'pro' === modula_sections_test_card( $groups, 'new_galleries' )['owner']
		&& 'pro' === modula_sections_test_card( $groups, 'store_general' )['owner'],
	'Pro and unknown subtabs are owned by Pro'
);
modula_sections_test_assert(
	false === modula_sections_test_card( $groups, 'migrate' )['saves'],
	'Migrate cards are marked as not saving'
);
modula_sections_test_assert(
	$tabs[0]['subtabs']['standalone']['config'] === $standalone['config']
		&& 'Standalone' === $standalone['label'],
	'a card carries its subtab label and config unchanged'
);

// Card kinds: Lite registers no license card; Pro adds one from its own main
// tab, as Pro 05 registers Settings › License.
$lite_cards = array_merge( ...array_column( $groups[0]['sections'], 'cards' ) );
modula_sections_test_assert(
	array( 'settings' ) === array_values( array_unique( array_column( $lite_cards, 'kind' ) ) )
		&& null === modula_sections_test_section( $groups, 'license' ),
	'Lite alone has only settings cards and no License section'
);
$with_license   = $tabs;
$with_license[] = array(
	'label'   => 'License',
	'slug'    => 'license',
	'subtabs' => array(
		'license' => array(
			'label' => 'License',
			'kind'  => 'license',
		),
	),
);
$licensed       = Modula_Settings_Sections::project( $with_license );
$license_card   = modula_sections_test_card( $licensed, 'license' );
$license_index  = array_search( 'license', array_column( $licensed[0]['sections'], 'id' ), true );
modula_sections_test_assert(
	count( $licensed[0]['sections'] ) - 1 === $license_index
		&& 'License' === $licensed[0]['sections'][ $license_index ]['label'],
	'a section from a Pro main tab lands last in General under its own id'
);
modula_sections_test_assert(
	'license' === $license_card['kind']
		&& false === $license_card['saves']
		&& 'pro' === $license_card['owner']
		&& 'License' === $license_card['label']
		&& array() === $license_card['config'],
	'a license subtab projects a license card that is not part of Save'
);
Modula_License_Card::$available = false;
modula_sections_test_assert(
	null === modula_sections_test_section( Modula_Settings_Sections::project( $with_license ), 'license' ),
	'without Compatible Pro a license card and its section are left out'
);
Modula_License_Card::$available = true;

$odd_kinds =Modula_Settings_Sections::project(
	array(
		array(
			'slug'    => 'display',
			'subtabs' => array(
				'standalone'    => array_merge( modula_sections_test_subtab( 'Standalone' ), array( 'kind' => 'LICENSE' ) ),
				'gallery_extra' => array_merge( modula_sections_test_subtab( 'Gallery extra' ), array( 'kind' => array( 'license' ) ) ),
			),
		),
	)
);
modula_sections_test_assert(
	'settings' === modula_sections_test_card( $odd_kinds, 'standalone' )['kind']
		&& 'settings' === modula_sections_test_card( $odd_kinds, 'gallery_extra' )['kind']
		&& true === modula_sections_test_card( $odd_kinds, 'standalone' )['saves'],
	'any other kind value is a settings card'
);

// Override filter.
$GLOBALS['modula_sections_test_filters']['modula_settings_section_for_subtab'] = array(
	function ( $section_id, $subtab_key, $main_tab_slug ) {
		if ( 'gallery_extra' === $subtab_key && 'display' === $main_tab_slug ) {
			return 'performance';
		}
		if ( 'image_licensing' === $subtab_key ) {
			return 'no_such_section';
		}
		if ( 'social_media' === $subtab_key ) {
			return 'store';
		}
		return $section_id;
	},
);
$filtered = Modula_Settings_Sections::project( $tabs );
modula_sections_test_assert(
	array( 'compression', 'gallery_extra' ) === modula_sections_test_card_ids( modula_sections_test_section( $filtered, 'performance' ) ),
	'modula_settings_section_for_subtab moves a subtab to another section'
);
modula_sections_test_assert(
	in_array( 'image_licensing', modula_sections_test_card_ids( modula_sections_test_section( $filtered, 'galleries' ) ), true ),
	'an override to an unknown section id is ignored'
);
modula_sections_test_assert(
	array( 'social_media', 'store_general' ) === modula_sections_test_card_ids( modula_sections_test_section( $filtered, 'store' ) )
		&& null === modula_sections_test_section( $filtered, 'connections' ),
	'a subtab can move into the section of a main tab that comes later'
);
$GLOBALS['modula_sections_test_filters'] = array();

// Empty sections are left out; Migrate only shows when the importer adds it.
$without_migrate = array_values(
	array_filter(
		$tabs,
		function ( $tab ) {
			return 'migrate' !== $tab['slug'];
		}
	)
);
modula_sections_test_assert(
	null === modula_sections_test_section( Modula_Settings_Sections::project( $without_migrate ), 'migrate' ),
	'a section without cards is left out'
);

// Groups filter.
$GLOBALS['modula_sections_test_filters']['modula_settings_groups'] = array(
	function ( $projected ) {
		$projected[] = array(
			'id'       => 'store',
			'label'    => 'Store',
			'sections' => array(),
		);
		return $projected;
	},
);
$with_store = Modula_Settings_Sections::project( $tabs );
modula_sections_test_assert(
	array( 'general', 'store' ) === array_column( $with_store, 'id' ),
	'modula_settings_groups can add a group'
);
$GLOBALS['modula_sections_test_filters'] = array();

// Malformed input is skipped, not fatal.
$malformed = Modula_Settings_Sections::project(
	array(
		'not a tab',
		array( 'label' => 'No slug' ),
		array(
			'slug'    => 'display',
			'subtabs' => array(
				'standalone'      => 'not a subtab',
				'mcp_connections' => array(),
			),
		),
	)
);
modula_sections_test_assert(
	array() === $malformed[0]['sections'],
	'tabs without a slug, non-array subtabs and empty subtabs are skipped'
);

if ( $failures > 0 ) {
	echo "{$failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
