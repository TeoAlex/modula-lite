<?php
/** Temporary path for unmigrated families until each ownership ticket moves them. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Legacy_Bridge {
	public const PROVIDER = 'modula-lite-legacy-bridge';

	public static function boot(): void {
		$ops = array();
		foreach ( Integration::callback_map() as $name => $execute ) {
			if ( in_array( $name, Galleries::names(), true ) || in_array( $name, Album_Explanation::names(), true ) || in_array( $name, Preset_Explanation::names(), true ) ) {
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
