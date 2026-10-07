<?php
/** Temporary path for unmigrated families until each ownership ticket moves them. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Legacy_Bridge {
	public const PROVIDER = 'modula-lite-legacy-bridge';

	/** Families that contribute their own provider must not also ride the temporary bridge. */
	private static function owned_elsewhere( string $name ): bool {
		return in_array( $name, Galleries::names(), true )
			|| in_array( $name, Album_Explanation::names(), true )
			|| in_array( $name, Preset_Explanation::names(), true )
			|| in_array( $name, Intake::owned_names(), true )
			|| in_array( $name, Media::names(), true )
			|| in_array( $name, Collection_Explanation::names(), true )
			|| in_array( $name, Storage_Explanation::names(), true )
			|| in_array( $name, Transfer_Explanation::names(), true )
			|| in_array( $name, Bound_Explanation::names(), true )
			|| in_array( $name, Video_Explanation::names(), true )
			|| in_array( $name, Instagram_Explanation::names(), true )
			|| in_array( $name, Watermark_Explanation::names(), true )
			|| in_array( $name, Proofing_Explanation::names(), true )
			|| in_array( $name, Site_Settings::owned_names(), true );
	}

	public static function boot(): void {
		$ops = array();
		foreach ( Integration::callback_map() as $name => $execute ) {
			if ( self::owned_elsewhere( $name ) ) {
				continue;
			}
			$ops[ $name ] = array( 'execute' => $execute );
			Outcomes::register_recovery( $name, array( Requests::class, 'can_recover_record' ) );
		}
		Providers::contribute(
			array(
				'provider'   => self::PROVIDER,
				'protocol'   => Providers::PROTOCOL,
				'operations' => $ops,
			)
		);
	}
}
