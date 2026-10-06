<?php
/** Callable storage explanations owned by Lite. No connection, ingest, mapping or remote-byte effect. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Storage_Explanation {
	public const PROVIDER = 'modula-lite-storage-explanation';

	public static function boot(): void {
		foreach ( self::names() as $name ) {
			if ( ! Contract::is_mutation( $name ) ) {
				continue;
			}
			Outcomes::register_recovery( $name, array( Storage::class, 'can_recover' ) );
		}
		add_filter( 'modula_ability_provider_contributions', array( self::class, 'contribute' ), 100 );
	}

	/** @return array<int,string> */
	public static function names(): array {
		return Storage::names();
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
			return self::rejected( $name, $input, Availability::blockers( $name ) );
		};
	}

	/**
	 * @param array<string,mixed>            $input
	 * @param array<int,array<string,mixed>> $blockers
	 * @return array<string,mixed>
	 */
	public static function rejected( string $name, array $input, array $blockers ): array {
		$request         = is_string( $input['request_id'] ?? null ) ? $input['request_id'] : '';
		$out             = Requests::outcome( $request, 'rejected', 'feature_unavailable', 'This storage operation is not currently executable.', $name );
		$out['blockers'] = $blockers;
		if ( ! Contract::is_mutation( $name ) || '' === $request ) {
			return $out;
		}
		$existing = Requests::existing( $input, $name );
		if ( null !== $existing ) {
			return $existing;
		}
		$claimed = Requests::claim( $input, $name );
		if ( null !== $claimed ) {
			return $claimed;
		}
		return Requests::finish( $request, $out );
	}

	/**
	 * Fill storage operations Pro did not claim. First contribution keeps the executor.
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
