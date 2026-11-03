<?php
/**
 * CLI tests: the Lite extension catalog grouped by plan, with each
 * extension's state on this site.
 *
 * Seams: Modula_Extension_Catalog::groups() over the states
 * Modula_Extension_States::for_site() reports, as the extensions REST route
 * returns them; Abilities' plan map.
 *
 * php tests/test-extension-catalog.php
 *
 * @package Modula
 */

$modula_catalog_failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_catalog_test_assert( $ok, $msg ) {
	global $modula_catalog_failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$modula_catalog_failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}
define( 'MODULA_PATH', dirname( __DIR__ ) . '/' );
define( 'MODULA_PRO_STORE_UPGRADE_URL', 'https://wp-modula.com/pricing' );

$GLOBALS['modula_catalog_test_filters']    = array();
$GLOBALS['modula_catalog_test_compatible'] = false;

/**
 * Runs callbacks registered in the test filter table.
 *
 * @param string $hook  Filter name.
 * @param mixed  $value Filtered value.
 * @return mixed
 */
function apply_filters( $hook, $value ) {
	foreach ( $GLOBALS['modula_catalog_test_filters'][ $hook ] ?? array() as $callback ) {
		$value = $callback( $value );
	}
	return $value;
}

/**
 * @return bool
 */
function modula_is_compatible_pro() {
	return $GLOBALS['modula_catalog_test_compatible'];
}

/**
 * @param string $text Text.
 * @return string
 */
function __( $text ) {
	return $text;
}

/**
 * @param string $url URL.
 * @return string
 */
function esc_url_raw( $url ) {
	return 0 === strpos( $url, 'http' ) ? $url : '';
}

/**
 * Hooks Modula_Extensions_Base registers; the tests call its methods directly.
 *
 * @return void
 */
function add_action() {}

/**
 * @return void
 */
function add_filter() {}

/**
 * @param string $option   Option name.
 * @param mixed  $fallback Default.
 * @return mixed
 */
function get_option( $option, $fallback = false ) {
	return $fallback;
}

require MODULA_PATH . 'includes/admin/rest-api/class-modula-extension-catalog.php';
require MODULA_PATH . 'includes/admin/rest-api/class-modula-extension-states.php';
require MODULA_PATH . 'includes/admin/rest-api/class-modula-extensions-base.php';
require MODULA_PATH . 'includes/v2/abilities/class-catalog.php';

/**
 * The page's groups for the states this site reports.
 *
 * @param string $license_state License state (Modula_License_Card::STATES).
 * @return array
 */
function modula_catalog_test_groups( $license_state = 'none' ) {
	return Modula_Extension_Catalog::groups( Modula_Extension_States::for_site(), $license_state );
}

/**
 * One group by plan.
 *
 * @param array  $groups Groups.
 * @param string $plan   Plan slug.
 * @return array
 */
function modula_catalog_test_group( $groups, $plan ) {
	foreach ( $groups as $group ) {
		if ( $plan === $group['plan'] ) {
			return $group;
		}
	}
	return array();
}

/**
 * One extension row by slug.
 *
 * @param array  $groups Groups.
 * @param string $slug   Extension slug.
 * @return array
 */
function modula_catalog_test_row( $groups, $slug ) {
	foreach ( $groups as $group ) {
		foreach ( $group['extensions'] as $row ) {
			if ( $slug === $row['slug'] ) {
				return $row;
			}
		}
	}
	return array();
}

/**
 * Extension slugs of a group, in display order.
 *
 * @param array $group Group.
 * @return array
 */
function modula_catalog_test_slugs( $group ) {
	return array_column( $group['extensions'], 'slug' );
}

/**
 * Whether no extension of any group is available or active.
 *
 * @param array $groups Groups.
 * @return bool
 */
function modula_catalog_test_all_locked( $groups ) {
	foreach ( $groups as $group ) {
		if ( false !== $group['covered'] ) {
			return false;
		}
		foreach ( $group['extensions'] as $row ) {
			if ( false !== $row['available'] || false !== $row['active'] || null !== $row['settings'] ) {
				return false;
			}
		}
	}
	return true;
}

// The catalog: plans, membership, order, copy.
$modula_catalog_trio     = array(
	'modula-speedup',
	'modula-standalone',
	'modula-advanced-shortcodes',
	'modula-image-guardian',
	'modula-password-protect',
	'modula-albums',
	'modula-slider',
	'modula-fullscreen',
	'modula-image-licensing',
	'modula-instagram',
	'modula-content-galleries',
);
$modula_catalog_business = array(
	'modula-defaults',
	'modula-roles',
	'modula-zoom',
	'modula-exif',
	'modula-watermark',
	'modula-deeplink',
	'modula-pagination',
	'modula-whitelabel',
	'modula-image-proofing',
	'modula-comments',
	'modula-download',
);

$modula_catalog_lite = modula_catalog_test_groups();
modula_catalog_test_assert(
	array( 'starter', 'trio', 'business' ) === array_column( $modula_catalog_lite, 'plan' ),
	'groups: Starter, Trio, Business'
);
modula_catalog_test_assert(
	array( 'Starter', 'Trio', 'Business' ) === array_column( $modula_catalog_lite, 'label' ),
	'groups are labelled by plan'
);
modula_catalog_test_assert(
	array( 'modula-video', 'modula-slideshow' ) === modula_catalog_test_slugs( $modula_catalog_lite[0] ),
	'Starter: Video, Slideshow'
);
modula_catalog_test_assert(
	modula_catalog_test_slugs( $modula_catalog_lite[1] ) === $modula_catalog_trio,
	'Trio extensions in catalog order, Fullscreen once'
);
modula_catalog_test_assert(
	modula_catalog_test_slugs( $modula_catalog_lite[2] ) === $modula_catalog_business,
	'Business extensions in catalog order'
);

$modula_catalog_video = modula_catalog_test_row( $modula_catalog_lite, 'modula-video' );
modula_catalog_test_assert(
	'Video' === $modula_catalog_video['name']
		&& 0 === strpos( $modula_catalog_video['description'], 'Add video galleries' ),
	'each extension has its Lite name and description'
);
modula_catalog_test_assert(
	'Protect your galleries from right-click, hide image URLs, blur images when the tab loses focus, and optionally protect the whole site.'
		=== modula_catalog_test_row( $modula_catalog_lite, 'modula-image-guardian' )['description'],
	'Image Guardian has the current description'
);
modula_catalog_test_assert(
	'https://wp-modula.com/pricing?utm_source=modula-pro&utm_medium=extensions&utm_campaign=upgrade-to-trio'
		=== modula_catalog_test_group( $modula_catalog_lite, 'trio' )['upgrade_url'],
	'a group upgrades through the pricing page tagged with its plan'
);

$modula_catalog_plan_map = Modula_Extension_Catalog::plan_map();
modula_catalog_test_assert(
	array( 'modula-video', 'modula-slideshow' ) === $modula_catalog_plan_map['starter']
		&& array_merge( array( 'modula-video', 'modula-slideshow' ), $modula_catalog_trio ) === $modula_catalog_plan_map['trio']
		&& 24 === count( $modula_catalog_plan_map['business'] ),
	'plan map: each plan includes the cheaper plans\' extensions'
);
modula_catalog_test_assert(
	\Modula\V2\Abilities\Catalog::plan_map() === $modula_catalog_plan_map,
	'Abilities read plan membership from the catalog'
);

// The Lite paywall: plan names, each extension's plan, Pro core's plan, the guarantee; no prices.
$modula_catalog_paywall = Modula_Extension_Catalog::paywall();
modula_catalog_test_assert(
	array( 'plans', 'extensionPlans', 'extensionNames', 'corePlan', 'guarantee' ) === array_keys( $modula_catalog_paywall ),
	'paywall: plans, extension plans and names, core plan, guarantee'
);
modula_catalog_test_assert(
	array(
		'starter'  => 'Starter',
		'trio'     => 'Trio',
		'business' => 'Business',
	) === $modula_catalog_paywall['plans'],
	'paywall: plan names, from the cheapest'
);
modula_catalog_test_assert(
	'starter' === $modula_catalog_paywall['extensionPlans']['modula-video']
		&& 'trio' === $modula_catalog_paywall['extensionPlans']['modula-password-protect']
		&& 'business' === $modula_catalog_paywall['extensionPlans']['modula-watermark']
		&& 24 === count( $modula_catalog_paywall['extensionPlans'] ),
	'paywall: each extension\'s cheapest plan'
);
modula_catalog_test_assert(
	'Image Guardian' === $modula_catalog_paywall['extensionNames']['modula-image-guardian']
		&& 24 === count( $modula_catalog_paywall['extensionNames'] ),
	'paywall: extension names from the catalog copy'
);
modula_catalog_test_assert(
	'starter' === $modula_catalog_paywall['corePlan'] && 'starter' === Modula_Extension_Catalog::CORE_PLAN,
	'paywall: Pro features outside an extension come with Starter'
);
modula_catalog_test_assert(
	'14-day money-back guarantee' === $modula_catalog_paywall['guarantee'],
	'paywall: the money-back guarantee line'
);

// Lite alone: every extension unavailable and inactive, every group locked.
modula_catalog_test_assert(
	array() === Modula_Extension_States::for_site(),
	'Lite alone: no state'
);
modula_catalog_test_assert(
	modula_catalog_test_all_locked( $modula_catalog_lite ),
	'Lite alone: every extension unavailable and inactive, every group locked'
);

// Lite alone ignores a reported state.
$GLOBALS['modula_catalog_test_filters']['modula_extension_states'] = array(
	function () {
		return array(
			'modula-video' => array(
				'available' => true,
				'active'    => true,
				'settings'  => null,
			),
		);
	},
);
modula_catalog_test_assert(
	modula_catalog_test_all_locked( modula_catalog_test_groups() ),
	'Lite alone: a reported state is ignored'
);
$GLOBALS['modula_catalog_test_filters'] = array();

// Compatible Pro without the state seam and without its extensions list.
$GLOBALS['modula_catalog_test_compatible'] = true;
modula_catalog_test_assert(
	modula_catalog_test_all_locked( modula_catalog_test_groups() ),
	'Compatible Pro without an extensions list: every extension unavailable'
);

/**
 * Pro's current extensions list (Modula_Pro\Extensions\Extensions): its own
 * names and order, upgrade dividers, and a slug Lite does not know.
 */
class Modula_Catalog_Test_Pro_Extensions {
	/**
	 * @return self
	 */
	public static function get_instance() {
		return new self();
	}

	/**
	 * @return array
	 */
	public function get_extensions() {
		$settings = 'http://example.test/wp-admin/edit.php?post_type=modula-gallery&page=modula&tab=social_media';
		return array(
			'modula-slideshow'              => array(
				'slug'        => 'modula-slideshow',
				'name'        => 'Pro Slideshow',
				'description' => 'Pro copy',
				'available'   => true,
				'enabled'     => false,
				'settings'    => null,
			),
			'modula-video'                  => array(
				'slug'        => 'modula-video',
				'name'        => 'Pro Video',
				'description' => 'Pro copy',
				'available'   => true,
				'enabled'     => true,
				'settings'    => $settings,
			),
			'divider-before-modula-speedup' => array(
				'is_divider' => true,
				'slug'       => 'divider-before-modula-speedup',
				'plan'       => 'trio',
				'url'        => 'https://wp-modula.com/pricing',
			),
			'modula-speedup'                => array(
				'slug'        => 'modula-speedup',
				'name'        => 'Speed Up',
				'description' => 'Pro copy',
				'available'   => false,
				'enabled'     => true,
				'settings'    => $settings,
			),
			'modula-legacy'                 => array(
				'slug'        => 'modula-legacy',
				'name'        => 'Legacy',
				'description' => 'Not in the catalog',
				'available'   => true,
				'enabled'     => true,
				'settings'    => null,
			),
		);
	}
}
class_alias( 'Modula_Catalog_Test_Pro_Extensions', 'Modula_Pro\Extensions\Extensions' );

$modula_catalog_pro       = modula_catalog_test_groups();
$modula_catalog_pro_video = modula_catalog_test_row( $modula_catalog_pro, 'modula-video' );
modula_catalog_test_assert(
	array( 'modula-video', 'modula-slideshow' ) === modula_catalog_test_slugs( $modula_catalog_pro[0] )
		&& modula_catalog_test_slugs( $modula_catalog_pro[1] ) === $modula_catalog_trio,
	'Pro list: catalog order, no dividers, no unknown slugs'
);
modula_catalog_test_assert(
	'Video' === $modula_catalog_pro_video['name'] && 0 === strpos( $modula_catalog_pro_video['description'], 'Add video galleries' ),
	'Pro list: names and descriptions stay Lite\'s'
);
modula_catalog_test_assert(
	true === $modula_catalog_pro_video['available'] && true === $modula_catalog_pro_video['active']
		&& 'http://example.test/wp-admin/edit.php?post_type=modula-gallery&page=modula&tab=social_media' === $modula_catalog_pro_video['settings'],
	'Pro list: available, active and the settings address come from Pro'
);
modula_catalog_test_assert(
	false === modula_catalog_test_row( $modula_catalog_pro, 'modula-slideshow' )['active'],
	'Pro list: a turned-off extension is inactive'
);
modula_catalog_test_assert(
	false === modula_catalog_test_row( $modula_catalog_pro, 'modula-speedup' )['active'],
	'Pro list: an unavailable extension is never active'
);
modula_catalog_test_assert(
	false === modula_catalog_test_row( $modula_catalog_pro, 'modula-albums' )['available'],
	'Pro list: an extension Pro does not list is unavailable'
);
modula_catalog_test_assert(
	array( true, false, false ) === array_column( $modula_catalog_pro, 'covered' ),
	'Pro list: a plan is covered when its extensions are available'
);

// Upgrade offers: each plan the site does not cover links to its pricing
// page, until the license is expired past renewal grace.
$modula_catalog_all_upgrades = array(
	Modula_Extension_Catalog::upgrade_url( 'starter' ),
	Modula_Extension_Catalog::upgrade_url( 'trio' ),
	Modula_Extension_Catalog::upgrade_url( 'business' ),
);
modula_catalog_test_assert(
	array( null, $modula_catalog_all_upgrades[1], $modula_catalog_all_upgrades[2] )
		=== array_column( $modula_catalog_pro, 'upgrade_url' ),
	'active license: only the plans the site does not cover offer an upgrade'
);
modula_catalog_test_assert(
	array( null, $modula_catalog_all_upgrades[1], $modula_catalog_all_upgrades[2] )
		=== array_column( modula_catalog_test_groups( 'renewal_grace' ), 'upgrade_url' ),
	'renewal grace: the plan stays covered, higher plans offer an upgrade'
);
modula_catalog_test_assert(
	$modula_catalog_all_upgrades === array_column( Modula_Extension_Catalog::groups( array(), 'none' ), 'upgrade_url' ),
	'no license or Lite alone: every plan offers an upgrade'
);
modula_catalog_test_assert(
	array( null, null, null ) === array_column( Modula_Extension_Catalog::groups( array(), 'expired' ), 'upgrade_url' ),
	'expired past renewal grace: no plan offers an upgrade, the one bought included (Renew is on the license card)'
);

// The state seam wins over Pro's list.
$GLOBALS['modula_catalog_test_filters']['modula_extension_states'] = array(
	function () {
		return array(
			'modula-zoom'     => array(
				'available' => true,
				'active'    => true,
				'settings'  => 'http://example.test/wp-admin/edit.php?post_type=modula-gallery&page=modula&section=galleries',
			),
			'modula-exif'     => array(
				'available' => 1,
				'active'    => true,
				'settings'  => array(),
			),
			'modula-download' => 'on',
		);
	},
);
$modula_catalog_seam = modula_catalog_test_groups();
$modula_catalog_zoom = modula_catalog_test_row( $modula_catalog_seam, 'modula-zoom' );
modula_catalog_test_assert(
	true === $modula_catalog_zoom['available'] && true === $modula_catalog_zoom['active']
		&& 'http://example.test/wp-admin/edit.php?post_type=modula-gallery&page=modula&section=galleries' === $modula_catalog_zoom['settings'],
	'state seam: its state is used'
);
modula_catalog_test_assert(
	false === modula_catalog_test_row( $modula_catalog_seam, 'modula-video' )['available'],
	'state seam: Pro\'s list is not read'
);
modula_catalog_test_assert(
	array( false, false, true ) === array_column( $modula_catalog_seam, 'covered' ),
	'state seam: coverage follows the reported state'
);
$modula_catalog_exif = modula_catalog_test_row( $modula_catalog_seam, 'modula-exif' );
modula_catalog_test_assert(
	false === $modula_catalog_exif['available'] && false === $modula_catalog_exif['active'] && null === $modula_catalog_exif['settings'],
	'state seam: a non-boolean flag and a non-string address are rejected'
);
modula_catalog_test_assert(
	false === modula_catalog_test_row( $modula_catalog_seam, 'modula-download' )['available'],
	'state seam: a malformed entry is unavailable'
);

$GLOBALS['modula_catalog_test_filters']['modula_extension_states'] = array(
	function () {
		return 'business';
	},
);
modula_catalog_test_assert(
	modula_catalog_test_all_locked( modula_catalog_test_groups() ),
	'state seam: a malformed report locks every extension'
);
$GLOBALS['modula_catalog_test_filters'] = array();

// Legacy callers keep reading the catalog through Modula_Extensions_Base.
$modula_catalog_base = Modula_Extensions_Base::get_instance();
$modula_catalog_base->add_default_extensions();
modula_catalog_test_assert(
	array_merge( array( 'free' => array() ), $modula_catalog_plan_map ) === $modula_catalog_base->get_read_only_plan_map(),
	'Modula_Extensions_Base: plan map from the catalog'
);
modula_catalog_test_assert(
	24 === count( $modula_catalog_base->extensions )
		&& 'Video' === $modula_catalog_base->extensions['modula-video']['name'],
	'Modula_Extensions_Base: every catalog extension, with its Lite copy'
);

if ( $modula_catalog_failures > 0 ) {
	echo "{$modula_catalog_failures} failed\n";
	exit( 1 );
}

echo "all passed\n";
exit( 0 );
