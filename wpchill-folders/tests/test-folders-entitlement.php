<?php
/**
 * CLI tests: Folders entitlement unlocks collections, colors, tree copy, and discovery.
 *
 * php wpchill-folders/tests/test-folders-entitlement.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_entitlement_assert( $ok, $msg ) {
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

$GLOBALS['wpchill_folders_test_actions'] = array();

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @return true
	 */
	function add_action( $hook, $callback ) {
		$GLOBALS['wpchill_folders_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
		);
		return true;
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

$booted = wpchill_folders_init(
	array(
		'text_domain'        => 'wpchill-folders-test',
		'capability'         => 'upload_files',
		'folders'            => true,
		'folders_upsell_url' => 'https://example.test/pricing',
	)
);

wpchill_folders_entitlement_assert( true === $booted, 'init with Folders entitlement succeeds' );
wpchill_folders_entitlement_assert(
	true === \WPChill\Folders\Plugin::instance()->config()->folders(),
	'config folders entitlement is true'
);
wpchill_folders_entitlement_assert(
	'https://example.test/pricing' === \WPChill\Folders\Plugin::instance()->config()->folders_upsell_url(),
	'config keeps the host upsell URL'
);

$status = \WPChill\Folders\Rest\Status_Controller::get_status_payload();
wpchill_folders_entitlement_assert(
	isset( $status['folders'] ) && true === $status['folders'],
	'status payload folders is true when entitlement is on'
);

$hooked = array();
foreach ( $GLOBALS['wpchill_folders_test_actions'] as $action ) {
	if ( 'rest_api_init' !== $action['hook'] || ! is_array( $action['callback'] ) ) {
		continue;
	}
	$hooked[] = ltrim( (string) $action['callback'][0], '\\' );
}

wpchill_folders_entitlement_assert(
	in_array( 'WPChill\Folders\Rest\Collections_Controller', $hooked, true ),
	'collections REST is registered when entitlement is on'
);
wpchill_folders_entitlement_assert(
	in_array( 'WPChill\Folders\Rest\Folder_Parity_Controller', $hooked, true ),
	'folder color and duplicate REST is registered when entitlement is on'
);
wpchill_folders_entitlement_assert(
	in_array( 'WPChill\Folders\Rest\Discovery_Controller', $hooked, true ),
	'discovery REST is registered when entitlement is on'
);

$boot = \WPChill\Folders\Admin\Media_Library::boot_data();
wpchill_folders_entitlement_assert( isset( $boot['folders'] ) && true === $boot['folders'], 'media library boot folders is true' );
wpchill_folders_entitlement_assert(
	isset( $boot['foldersUpsellUrl'] ) && 'https://example.test/pricing' === $boot['foldersUpsellUrl'],
	'media library boot exposes the upsell URL'
);

$workspace = \WPChill\Folders\Admin\Folders_Workspace::boot_data();
wpchill_folders_entitlement_assert( isset( $workspace['folders'] ) && true === $workspace['folders'], 'workspace boot folders is true' );
wpchill_folders_entitlement_assert(
	isset( $workspace['foldersUpsellUrl'] ) && 'https://example.test/pricing' === $workspace['foldersUpsellUrl'],
	'workspace boot exposes the upsell URL'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
