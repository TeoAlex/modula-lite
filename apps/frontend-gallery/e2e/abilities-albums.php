<?php
/** Album abilities through the real native API and owned fixture lifecycle. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || ! isset( $state['run'] ) || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) { exit( 1 ); }
$users = get_users( array( 'meta_key' => $marker, 'meta_value' => $run, 'fields' => 'ID' ) );
wp_set_current_user( $users[0] );
function modula_album_assert( $ok, $message ) { if ( ! $ok ) { WP_CLI::error( $message ); } }
$abilities = wp_get_abilities();
modula_album_assert( isset( $abilities['modula/create-album'] ), 'Native create-album must be registered.' );
$prefix = $run . '-' . getenv( 'MODULA_E2E_MODE' ) . '-' . $action;
$input = array( 'request_id' => $prefix . '-create', 'title' => 'Native album', 'status' => 'draft' );
$out = $abilities['modula/create-album']->execute( $input );
if ( 'lite' === getenv( 'MODULA_E2E_MODE' ) ) {
 modula_album_assert( 'forbidden' === $out['status'] && ! isset( $out['album'] ), 'Lite refuses unavailable Albums without a partial object.' );
 modula_e2e_output( array( 'unavailable' => $out, 'adapter_loaded' => class_exists( '\WP\MCP\Core\McpAdapter' ) ) ); return;
}
modula_album_assert( 'succeeded' === ( $out['status'] ?? '' ), 'Create Beta album: ' . wp_json_encode( $out ) );
$id = $out['album']['id']; update_post_meta( $id, $marker, $run );
modula_album_assert( $out === $abilities['modula/create-album']->execute( $input ), 'Creation replay returns original object.' );
$read = $abilities['modula/read-album']->execute( array( 'id' => $id ) );
modula_album_assert( 'draft' === $read['album']['status'] && ! empty( $read['album']['settings'] ), 'Creation defaults and explicit draft survive read.' );
$missing = $input; $missing['request_id'] .= '-missing'; unset( $missing['status'] );
modula_album_assert( 'rejected' === $abilities['modula/create-album']->execute( $missing )['status'], 'Publication intent is mandatory.' );
$changed = $input; $changed['title'] = 'Changed identity';
modula_album_assert( 'request_payload_mismatch' === $abilities['modula/create-album']->execute( $changed )['code'], 'Changed input cannot reuse creation identity.' );
// Seed server-owned sparse configuration; a public PATCH must preserve it.
rest_get_server();
$stored = \Modula_Pro\Extensions\Albums\V2\Meta_Sync::get_settings_v2( $id );
$stored['integrationOwned'] = array( 'retained' => 'keep-this' );
update_post_meta( $id, 'modula_album_settings_v2', wp_slash( wp_json_encode( $stored ) ) );
$read = $abilities['modula/read-album']->execute( array( 'id' => $id ) );
$patch = array( 'request_id' => $prefix . '-patch', 'id' => $id, 'revision' => $read['album']['revision'], 'metadata' => array( 'title' => 'Updated native album', 'status' => 'publish' ), 'settings' => array( 'layout' => array( 'gutter' => 29 ) ) );
$patched = $abilities['modula/update-album']->execute( $patch );
modula_album_assert( 'succeeded' === $patched['status'], 'Album patch succeeds: ' . wp_json_encode( $patched ) );
modula_album_assert( 'keep-this' === ( rest_do_request( '/modula/v2/album/' . $id . '/settings' )->get_data()['integrationOwned']['retained'] ?? '' ), 'Album patch preserves unrequested server configuration.' );
modula_album_assert( 29 === $abilities['modula/read-album']->execute( array( 'id' => $id ) )['album']['settings']['layout']['gutter'], 'Album settings persist through public read.' );
modula_album_assert( $patched === $abilities['modula/recover-request']->execute( array( 'request_id' => $patch['request_id'] ) ), 'Album recovery uses album permissions.' );
$stale = $patch; $stale['request_id'] .= '-stale';
modula_album_assert( 'conflict' === $abilities['modula/update-album']->execute( $stale )['status'], 'Stale album revision is refused.' );
$invalid = $patch; $invalid['request_id'] .= '-invalid'; $invalid['settings']['layout']['gutter'] = 'bad';
modula_album_assert( 'rejected' === $abilities['modula/update-album']->execute( $invalid )['status'], 'Invalid setting rejects complete target.' );
$catalog = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
$protected = $catalog['albums']['betaProtected']['id'];
rest_get_server();
$before = rest_do_request( '/modula/v2/album/' . $protected . '/members' )->get_data();
$before_read = $abilities['modula/read-album']->execute( array( 'id' => $protected ) );
modula_album_assert( false === strpos( wp_json_encode( $before_read ), $catalog['albums']['betaProtected']['password'] ), 'Album read does not reveal password.' );
$protected_patch = array( 'request_id' => $prefix . '-protected', 'id' => $protected, 'revision' => $before_read['album']['revision'], 'metadata' => array( 'title' => 'Protected native album' ), 'settings' => array( 'layout' => array( 'gutter' => 28 ) ) );
$p = $abilities['modula/update-album']->execute( $protected_patch );
modula_album_assert( 'succeeded' === $p['status'], 'Protected patch succeeds: ' . wp_json_encode( $p ) );
modula_album_assert( get_post( $protected )->post_password === $catalog['albums']['betaProtected']['password'] && $before === rest_do_request( '/modula/v2/album/' . $protected . '/members' )->get_data(), 'Metadata/settings preserve password and members.' );
$password_warnings = array();
set_error_handler( static function ( $level, $message ) use ( &$password_warnings ) { if ( E_WARNING === $level ) { $password_warnings[] = $message; return true; } return false; } );
try { $password_form = get_the_password_form( $protected ); } finally { restore_error_handler(); }
modula_album_assert( ! $password_warnings && false !== strpos( $password_form, 'type="password"' ), 'Sparse protected album renders its password form without PHP warnings.' );
$denied = static function ( $caps, $cap, $user, $args ) use ( $protected ) { return 'edit_post' === $cap && (int) ( $args[0] ?? 0 ) === $protected ? array( 'do_not_allow' ) : $caps; };
add_filter( 'map_meta_cap', $denied, 10, 4 );
$recovered = $abilities['modula/recover-request']->execute( array( 'request_id' => $protected_patch['request_id'] ) );
modula_album_assert( 'forbidden' === $recovered['status'] && ! isset( $recovered['album'] ), 'Revoked album access redacts recovery.' );
remove_filter( 'map_meta_cap', $denied );
$classic = modula_e2e_insert( array( 'post_type' => 'modula-album', 'post_status' => 'draft', 'post_title' => 'Classic test album' ) );
modula_album_assert( is_wp_error( $abilities['modula/read-album']->execute( array( 'id' => $classic ) ) ), 'Classic album stays unsupported.' );
$page = modula_e2e_insert( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Native album public', 'post_content' => $out['album']['shortcode'] ) );
modula_e2e_output( array( 'input' => $input, 'outcome' => $out, 'patch' => $patched, 'page' => get_permalink( $page ), 'adapter_loaded' => class_exists( '\WP\MCP\Core\McpAdapter' ) ) );
