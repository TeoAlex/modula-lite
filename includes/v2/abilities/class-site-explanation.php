<?php
/** Callable extension-toggle explanations owned by Lite. No activation hook runs here. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Site_Explanation {
	public const PROVIDER = 'modula-lite-site-explanation';

	public static function boot(): void {
		Outcomes::register_recovery( Site_Settings::EXTENSION, array( Site_Settings::class, 'can_recover_extension' ) );
		add_filter( 'modula_ability_provider_contributions', array( self::class, 'contribute' ), 100 );
	}

	/** @return array<int,string> */
	public static function names(): array {
		return array( Site_Settings::EXTENSION );
	}

	public static function handler( string $name ): callable {
		return static function ( $input ) use ( $name ) {
			$input = is_array( $input ) ? $input : array();
			return self::rejected( $name, $input, Site_Settings::explain_blockers( $input ) );
		};
	}

	/**
	 * A blocked toggle has no hook effect, so it does not consume the request identity.
	 * An already retained result is returned unchanged and is not applied again.
	 *
	 * @param array<string,mixed>            $input
	 * @param array<int,array<string,mixed>> $blockers
	 * @return array<string,mixed>
	 */
	public static function rejected( string $name, array $input, array $blockers ): array {
		$request = is_string( $input['request_id'] ?? null ) ? $input['request_id'] : '';
		if ( Contract::is_mutation( $name ) && '' !== $request ) {
			$existing = Requests::existing( $input, $name );
			if ( null !== $existing ) {
				return $existing;
			}
		}
		$out             = Requests::outcome( $request, 'rejected', 'feature_unavailable', 'This extension toggle is not currently executable.', $name );
		$out['blockers'] = $blockers;
		return $out;
	}

	/**
	 * Fill the extension toggle when Pro did not claim it. First contribution keeps the executor.
	 *
	 * @param array<int,array<string,mixed>> $contributions
	 * @return array<int,array<string,mixed>>
	 */
	public static function contribute( array $contributions ): array {
		$claimed = array();
		foreach ( $contributions as $contribution ) {
			if ( ! is_array( $contribution['operations'] ?? null ) ) {
				continue;
			}
			foreach ( array_keys( $contribution['operations'] ) as $operation ) {
				$claimed[ $operation ] = true;
			}
		}
		if ( isset( $claimed[ Site_Settings::EXTENSION ] ) ) {
			return $contributions;
		}
		$contributions[] = array(
			'provider'   => self::PROVIDER,
			'protocol'   => Providers::PROTOCOL,
			'operations' => array(
				Site_Settings::EXTENSION => array( 'execute' => self::handler( Site_Settings::EXTENSION ) ),
			),
		);
		return $contributions;
	}
}
