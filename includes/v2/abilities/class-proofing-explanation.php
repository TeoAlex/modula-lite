<?php
/** Callable Proofing explanations owned by Lite. No settings, invitation, selection, account or mail effect. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Proofing_Explanation {
	public const PROVIDER = 'modula-lite-proofing-explanation';

	public static function boot(): void {
		foreach ( self::names() as $name ) {
			if ( ! Contract::is_mutation( $name ) ) {
				continue;
			}
			$authorize = in_array( $name, Proofing_Clients::mutations(), true )
				? array( Proofing_Clients::class, 'can_recover' )
				: array( Proofing::class, 'can_recover' );
			Outcomes::register_recovery( $name, $authorize );
		}
		add_filter( 'modula_ability_provider_contributions', array( self::class, 'contribute' ), 100 );
	}

	/** @return array<int,string> */
	public static function names(): array {
		return array_merge( Proofing::names(), Proofing_Selections::names(), Proofing_Clients::names(), Proofing_Email::names() );
	}

	/**
	 * @param array<int,string> $names
	 * @return array<string,callable>
	 */
	public static function callbacks_for( array $names ): array {
		$out = array();
		foreach ( $names as $name ) {
			$out[ $name ] = self::handler( $name );
		}
		return $out;
	}

	public static function handler( string $name ): callable {
		return static function ( $input ) use ( $name ) {
			$input = is_array( $input ) ? $input : array();
			return self::rejected( $name, $input, self::blockers( $name, $input ) );
		};
	}

	/**
	 * Account operations explain user-management denial. Gallery operations explain gallery denial.
	 *
	 * @param array<string,mixed> $input
	 * @return array<int,array<string,mixed>>
	 */
	public static function blockers( string $name, array $input ): array {
		if ( in_array( $name, Proofing_Clients::names(), true ) ) {
			return Proofing_Clients::explain_blockers( $name, $input );
		}
		return Proofing::explain_blockers( $name, $input );
	}

	/**
	 * A blocked call has no Proofing effect, so it does not consume the request identity.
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
		$out             = Requests::outcome( $request, 'rejected', 'feature_unavailable', 'This Proofing operation is not currently executable.', $name );
		$out['blockers'] = $blockers;
		return $out;
	}

	/**
	 * Fill Proofing operations Pro did not claim. First contribution keeps the executor.
	 *
	 * @param array<int,array<string,mixed>> $contributions
	 * @return array<int,array<string,mixed>>
	 */
	public static function contribute( array $contributions ): array {
		$claimed    = self::claimed_operations( $contributions );
		$operations = array();
		foreach ( self::names() as $name ) {
			if ( isset( $claimed[ $name ] ) ) {
				continue;
			}
			$operations[ $name ] = array( 'execute' => self::handler( $name ) );
		}
		if ( ! $operations ) {
			return $contributions;
		}
		$contributions[] = array(
			'provider'   => self::PROVIDER,
			'protocol'   => Providers::PROTOCOL,
			'operations' => $operations,
		);
		return $contributions;
	}

	/**
	 * @param array<int,array<string,mixed>> $contributions
	 * @return array<string,bool>
	 */
	private static function claimed_operations( array $contributions ): array {
		$claimed = array();
		foreach ( $contributions as $contribution ) {
			if ( ! is_array( $contribution['operations'] ?? null ) ) {
				continue;
			}
			foreach ( array_keys( $contribution['operations'] ) as $name ) {
				$claimed[ $name ] = true;
			}
		}
		return $claimed;
	}
}
