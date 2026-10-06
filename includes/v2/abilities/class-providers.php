<?php
/** Versioned provider contributions collected once at native registration. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Providers {
	public const PROTOCOL = 1;

	/** @var array<int,array> */
	private static $direct = array();
	/** @var array<string,array> */
	private static $resolved = array();
	/** @var array<int,array> */
	private static $rejected = array();

	public static function contribute( array $contribution ): void {
		self::$direct[] = $contribution;
	}

	public static function rejected(): array {
		return self::$rejected;
	}

	public static function resolved(): array {
		return self::$resolved;
	}

	public static function callbacks(): array {
		$out = array();
		foreach ( self::resolve() as $name => $row ) {
			$out[ $name ] = $row['execute'];
		}
		return $out;
	}

	public static function provider_for( string $name ): string {
		return self::resolve()[ $name ]['provider'] ?? '';
	}

	/** @return array<string,array{provider:string,execute:callable}> */
	private static function resolve(): array {
		if ( self::$resolved ) {
			return self::$resolved;
		}
		$contributions = self::$direct;
		/**
		 * Additional ability-provider contributions. Each item needs provider, protocol and operations.
		 *
		 * @param array<int,array> $contributions
		 */
		$contributions = apply_filters( 'modula_ability_provider_contributions', $contributions );
		foreach ( $contributions as $contribution ) {
			if ( ! is_array( $contribution ) || ! is_string( $contribution['provider'] ?? null ) || ! is_array( $contribution['operations'] ?? null ) ) {
				self::$rejected[] = array( 'reason' => 'invalid_contribution' );
				continue;
			}
			$protocol = isset( $contribution['protocol'] ) ? (int) $contribution['protocol'] : 0;
			if ( self::PROTOCOL !== $protocol ) {
				self::$rejected[] = array(
					'provider' => $contribution['provider'],
					'reason'   => 'unsupported_protocol',
					'protocol' => $protocol,
				);
				continue;
			}
			foreach ( $contribution['operations'] as $name => $operation ) {
				if ( ! is_string( $name ) || ! is_array( $operation ) || ! isset( $operation['execute'] ) || ! is_callable( $operation['execute'] ) ) {
					self::$rejected[] = array(
						'provider'  => $contribution['provider'],
						'operation' => is_string( $name ) ? $name : '',
						'reason'    => 'invalid_operation',
					);
					continue;
				}
				if ( isset( self::$resolved[ $name ] ) ) {
					self::$rejected[] = array(
						'provider'  => $contribution['provider'],
						'operation' => $name,
						'reason'    => 'duplicate_operation',
						'kept'      => self::$resolved[ $name ]['provider'],
					);
					continue;
				}
				self::$resolved[ $name ] = array(
					'provider' => $contribution['provider'],
					'execute'  => $operation['execute'],
				);
			}
		}
		return self::$resolved;
	}
}
