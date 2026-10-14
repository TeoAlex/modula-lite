<?php
/** Built-package testing under the shared Local lock; preserves the plugin symlink. */

/**
 * Persist package recovery, including snapshots containing serialized license objects.
 *
 * Read-back objects have new identities; compare their stored representation.
 * WordPress may also return false for an already-identical option value.
 *
 * @param array  $state Owned runner recovery state.
 * @param string $key   Runner lock option name.
 * @return bool Whether the exact recovery state is stored.
 */
function modula_e2e_store_package_recovery( array $state, string $key ): bool {
	update_option( $key, $state, false );
	return maybe_serialize( get_option( $key ) ) === maybe_serialize( $state );
}

function modula_e2e_restore_pro_package( &$state, $key ) {
	if ( empty( $state['pro_package'] ) ) { return; }
	$package = $state['pro_package'];
	$link = $package['link'];
	if ( ! is_link( $link ) || ! in_array( realpath( $link ), array( $package['root'], $package['original_root'] ), true ) ) {
		WP_CLI::error( 'Pro plugin link changed externally; retaining the recovery lock.' );
	}
	if ( realpath( $link ) === $package['root'] ) {
		if ( file_exists( $package['temporary_link'] ) || is_link( $package['temporary_link'] ) ) {
			if ( ! is_link( $package['temporary_link'] ) || ! in_array( readlink( $package['temporary_link'] ), array( $package['original_target'], $package['root'] ), true ) ) {
				WP_CLI::error( 'Unexpected temporary Pro link; retaining recovery lock.' );
			}
			unlink( $package['temporary_link'] );
		}
		if ( ! symlink( $package['original_target'], $package['temporary_link'] ) || ! rename( $package['temporary_link'], $link ) ) {
			WP_CLI::error( 'Could not restore the Pro plugin link; retaining recovery lock.' );
		}
	}
	if ( is_link( $package['temporary_link'] ) && readlink( $package['temporary_link'] ) === $package['root'] ) {
		unlink( $package['temporary_link'] );
	}
	clearstatcache( true );
	if ( readlink( $link ) !== $package['original_target'] ) {
		WP_CLI::error( 'Pro plugin link restoration mismatch; retaining recovery lock.' );
	}
	unset( $state['pro_package'] );
	if ( ! modula_e2e_store_package_recovery( $state, $key ) ) {
		WP_CLI::error( 'Could not persist Pro link restoration; retaining recovery lock.' );
	}
}

if ( 'pro-package-restore' === $action ) {
	modula_e2e_restore_pro_package( $state, $key );
	modula_e2e_output( array( 'restored' => true ) );
	return;
}

if ( 'pro-package-prepare' === $action ) {
	$root = realpath( getenv( 'MODULA_E2E_PRO_PACKAGE_ROOT' ) );
	$link = WP_PLUGIN_DIR . '/' . dirname( $state['plugins']['pro'] );
	$temp = dirname( $link ) . '/.' . $run . '-pro-link';
	if ( ! $root || ! is_file( $root . '/' . basename( $state['plugins']['pro'] ) ) || ! is_file( $root . '/includes/vendor/autoload.php' ) || ! is_link( $link ) || realpath( $link ) !== realpath( getenv( 'MODULA_E2E_PRO_ROOT' ) ) || file_exists( $temp ) || is_link( $temp ) ) {
		WP_CLI::error( 'Package test requires an extracted Pro package and the original workspace symlink.' );
	}
	$state['pro_package'] = array( 'root' => $root, 'link' => $link, 'original_root' => realpath( $link ), 'original_target' => readlink( $link ), 'temporary_link' => $temp );
	// Persist recovery before changing the link, including interrupted preparation.
	if ( ! modula_e2e_store_package_recovery( $state, $key ) ) {
		WP_CLI::error( 'Could not persist Pro package recovery metadata; plugin link unchanged.' );
	}
	if ( ! symlink( $root, $temp ) || ! rename( $temp, $link ) ) {
		WP_CLI::error( 'Could not substitute the Pro package; recover using the owned run.' );
	}
	modula_e2e_output( $state['pro_package'] );
	return;
}

if ( 'pro-package-check' === $action ) {
	$root = $state['pro_package']['root'] ?? '';
	$class = 'Modula_Pro\Extensions\Albums\Albums';
	if ( ! $root || ! is_callable( array( $class, 'get_instance' ) ) || ! post_type_exists( 'modula-album' ) ) {
		WP_CLI::error( 'Packaged Albums did not initialize.' );
	}
	$source = ( new ReflectionClass( $class ) )->getFileName();
	if ( $source !== $root . '/includes/extensions/albums/class-albums.php' ) {
		WP_CLI::error( 'Albums was not loaded from the tested package.' );
	}
	modula_e2e_output( array( 'albums_source' => $source, 'album_registered' => true, 'callback_callable' => true ) );
}
