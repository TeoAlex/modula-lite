<?php
/** Lite-owned free gallery operations contributed through the v1 provider protocol. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Galleries {
	public const PROVIDER = 'modula-lite-galleries';

	public static function names(): array {
		return array( 'modula/discover', 'modula/list-galleries', 'modula/read-gallery', 'modula/create-gallery', 'modula/recover-request' );
	}

	public static function boot(): void {
		$map = Integration::callback_map();
		$ops = array();
		foreach ( self::names() as $name ) {
			$ops[ $name ] = array( 'execute' => $map[ $name ] );
		}
		Providers::contribute(
			array(
				'provider'   => self::PROVIDER,
				'protocol'   => Providers::PROTOCOL,
				'operations' => $ops,
			)
		);
		Outcomes::register_recovery(
			'modula/create-gallery',
			static function ( array $record ) {
				return Creation::can_create( $record['publication'] ) && ( ! $record['target'] || Integration::can_read_post( (int) $record['target'] ) ) && Creation::can_use_attachments( $record['attachment_ids'] );
			}
		);
	}
}
