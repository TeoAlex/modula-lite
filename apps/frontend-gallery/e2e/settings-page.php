<?php
/** Modula Settings page fixture: own the options the settings-page spec saves. */
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== getenv( 'MODULA_E2E_RUN' ) ) {
	exit( 1 ); }
// Save the originals before any mutation; restore and cleanup put them back.
foreach ( array( 'modula_image_licensing_option', 'modula_debug_log', 'modula_standalone', 'mas_gallery_link', 'modula_new_galleries', 'modula_speedup', 'modula_watermark', 'modula_image_guardian' ) as $option ) {
	if ( ! isset( $state['ability_site_options'][ $option ] ) ) {
		$value                                    = get_option( $option, null );
		$state['ability_site_options'][ $option ] = array(
			'exists' => null !== $value,
			'value'  => $value,
		);
	}
}
update_option( $key, $state, false );
// A known starting point. A chosen license shows the License details (Author),
// so every test can edit them; the save test switches to another license.
update_option(
	'modula_image_licensing_option',
	array(
		'image_licensing'          => 'by',
		'image_licensing_author'   => '',
		'image_licensing_company'  => '',
		'display_with_description' => false,
	)
);
modula_e2e_output(
	array(
		'debugLogEnabled'      => ! empty( Modula_Debug_Log::get_instance()->get_status()['active'] ),
		// The settings class's own check: false on a local (non-production) site.
		'compressionAvailable' => (bool) apply_filters( 'modula_speedup_run_local_compression', 'production' === wp_get_environment_type() ),
	)
);
