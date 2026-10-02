<?php
/** Explicit AI proposals; applying shared text remains a separate attachment operation. */
namespace Modula\V2\Abilities;

use Modula\Ai\Ai_Helper;
use Modula\Ai\Cloud_User;

defined( 'ABSPATH' ) || exit;
final class Ai_Text {
	public const READ     = 'modula/read-ai-attachment-state';
	public const GENERATE = 'modula/generate-attachment-text';
	public static function callbacks(): array {
		return array(
			self::READ     => array( self::class, 'read' ),
			self::GENERATE => array( self::class, 'generate' ),
		);
	}
	public static function can_manage(): bool {
		return current_user_can( 'manage_options' ) && Media_Folders::can_manage();
	}
	public static function available(): bool {
		return class_exists( Ai_Helper::class ) && (bool) get_option( 'use_modula_ai', false ) && (bool) get_option( 'modula_ai_api_key', false ) && ! Ai_Helper::is_unavailable_on_localhost();
	}
	public static function can_recover( array $record ): bool {
		return self::can_manage() && Attachments::can_read( (int) $record['target'] );
	}
	public static function result_schema(): array {
		return Contract::object(
			array(
				'attachment_id' => array( 'type' => 'integer' ),
				'phase'         => array( 'type' => 'string' ),
				'cached'        => array( 'type' => 'boolean' ),
				'text'          => Contract::object(
					array(
						'title' => array(
							'type'      => 'string',
							'maxLength' => 200,
						),
						'alt'   => array(
							'type'      => 'string',
							'maxLength' => 2000,
						),
					),
					array( 'title', 'alt' )
				),
			),
			array( 'attachment_id', 'phase', 'cached' )
		);
	}
	public static function definitions(): array {
		$id = array(
			'id' => array(
				'type'    => 'integer',
				'minimum' => 1,
			),
		);
		return array(
			self::READ     => array(
				'label'         => 'Read local AI attachment state',
				'description'   => 'Local availability, current attachment revision and a sanitized cached title/alt proposal only. No provider calls, credit checks, cache writes or application of text. Requires existing AI administrator and attachment rights.',
				'input_schema'  => Contract::object( $id, array( 'id' ) ),
				'output_schema' => Contract::object(
					array(
						'available' => array( 'type' => 'boolean' ),
						'revision'  => Contract::revision_schema(),
						'ai'        => self::result_schema(),
					),
					array( 'available', 'revision', 'ai' )
				),
			),
			self::GENERATE => array(
				'label'         => 'Generate an attachment title and alt proposal',
				'description'   => 'Explicit provider/credit and report-cache effect for one image. Requires enabled configured AI on a supported public site, current revision and administrator/attachment rights. Uses a valid cached report unless refresh=true. Returns only title/alt; never changes attachment text. Apply selected fields separately with update-attachment-text and a freshly read attachment revision. The request_id identifies the retained proposal for 30 days. Replay/recovery never regenerates, even after lost provider confirmation; uncertain effects require reconciliation.',
				'input_schema'  => Contract::object(
					$id + array(
						'revision'   => Contract::revision_schema(),
						'request_id' => Contract::request_id_schema(),
						'refresh'    => array(
							'type'    => 'boolean',
							'default' => false,
						),
					),
					array( 'id', 'revision', 'request_id' )
				),
				'output_schema' => Contract::outcome_schema(),
			),
		);
	}
	/** Only the fields accepted by the explicit text writer can become a proposal. */
	private static function proposal( $report ): ?array {
		if ( ! is_array( $report ) || ! empty( $report['failed'] ) || ! is_string( $report['title'] ?? null ) || ! is_string( $report['altText'] ?? null ) ) {
			return null;
		}
		$text = array(
			'title' => sanitize_text_field( $report['title'] ),
			'alt'   => sanitize_text_field( $report['altText'] ),
		);
		return true === rest_validate_value_from_schema( $text, self::result_schema()['properties']['text'] ) ? $text : null;
	}
	/** Fingerprint and lock provider configuration without returning credentials. */
	private static function revision( int $id, bool $lock = false ): string {
		global $wpdb;
		$attachment = Revision::document( $id, $lock );
		$names      = array( 'use_modula_ai', 'modula_ai_api_key', 'modula_ai_language', 'WPLANG', 'siteurl' );
		// Authoritative snapshot: fixed option names and boolean-selected FOR UPDATE; caching would hide conflicts.
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.NotPrepared
		$config = $wpdb->get_results( "SELECT option_name,option_value FROM {$wpdb->options} WHERE option_name IN ('use_modula_ai','modula_ai_api_key','modula_ai_language','WPLANG','siteurl') ORDER BY option_name" . ( $lock ? ' FOR UPDATE' : '' ), ARRAY_A );
		if ( $wpdb->last_error ) {
			throw new \RuntimeException( 'AI configuration unavailable.' ); }
		if ( $lock ) {
			wp_cache_delete( 'alloptions', 'options' );
			wp_cache_delete( 'notoptions', 'options' );
			foreach ( $names as $name ) {
				wp_cache_delete( $name, 'options' ); }
		}
		return hash( 'sha256', $attachment . wp_json_encode( $config ) );
	}
	public static function read( array $input ) {
		if ( ! self::can_recover( array( 'target' => $input['id'] ) ) ) {
			return new \WP_Error( 'modula_forbidden', 'Current administrator and attachment rights required.' ); }
		$revision = self::revision( $input['id'] );
		$text     = self::proposal( get_post_meta( $input['id'], Ai_Helper::REPORT, true ) );
		$ai       = array(
			'attachment_id' => $input['id'],
			'phase'         => $text ? 'proposal' : 'no_proposal',
			'cached'        => (bool) $text,
		);
		if ( $text ) {
			$ai['text'] = $text; }
		return array(
			'available' => self::available(),
			'revision'  => $revision,
			'ai'        => $ai,
		);
	}
	public static function generate( array $input ): array {
		$existing = Requests::existing( $input, self::GENERATE );
		if ( null !== $existing ) {
			return $existing; }
		$out = static function ( $status, $code = '' ) use ( $input ) {
			return Requests::outcome( $input['request_id'], $status, $code, $code ? 'Read retained proposal/state; do not automatically repeat provider work.' : '', self::GENERATE );
		};
		if ( ! self::can_recover( array( 'target' => $input['id'] ) ) ) {
			return $out( 'forbidden', 'current_permission_denied' ); }
		if ( ! self::available() || ! wp_attachment_is_image( $input['id'] ) || 'trash' === get_post_status( $input['id'] ) ) {
			return $out( 'rejected', 'ai_unavailable' ); }
		$existing = Requests::claim( $input, self::GENERATE );
		if ( null !== $existing ) {
			return $existing; }
		$ai     = array(
			'attachment_id' => $input['id'],
			'phase'         => 'preflight',
			'cached'        => false,
		);
		$active = false;
		try {
			// Durable before external work; a process loss cannot make this identity reusable.
			Requests::context( $input['request_id'], array( 'ai' => $ai ) );
			Revision::begin();
			$active = true;
			if ( self::revision( $input['id'], true ) !== $input['revision'] ) {
				Revision::end( false );
				$active = false;
				return Requests::finish( $input['request_id'], $out( 'conflict', 'stale_revision' ) );
			}
			if ( ! self::can_recover( array( 'target' => $input['id'] ) ) || ! self::available() ) {
				throw new \RuntimeException( 'Current access changed.' ); }
			$report       = get_post_meta( $input['id'], Ai_Helper::REPORT, true );
			$text         = empty( $input['refresh'] ) ? self::proposal( $report ) : null;
			$ai['cached'] = (bool) $text;
			if ( ! $text ) {
				$helper = Ai_Helper::get_instance();
				$owner  = Cloud_User::get_instance()->get_cloud_user( get_option( 'modula_ai_api_key' ) );
				$user   = $owner['data']['user'] ?? array();
				$limit  = $user['plan']['limitImages'] ?? null;
				$bonus  = $user['bonusStockImages'] ?? null;
				$used   = $user['currentRequestImages'] ?? null;
				if ( empty( $owner['success'] ) || ! is_numeric( $limit ) || ! is_numeric( $bonus ) || ! is_numeric( $used ) || $limit + $bonus - $used < 1 || $helper->check_api_limits() ) {
					Revision::end( false );
					$active = false;
					return Requests::finish( $input['request_id'], $out( 'rejected', 'ai_credit_unavailable' ) );
				}
				$ai['phase'] = 'provider_generation';
				$report      = $helper->send_request_to_api( array( $helper->create_api_image( $input['id'] ) ), true );
				$text        = self::proposal( $report );
				if ( ! $text ) {
					throw new \RuntimeException( 'Provider confirmation unavailable.' ); }
				// Store the existing report carrier, selecting fields rather than retaining arbitrary provider data.
				$report = array(
					'title'   => $text['title'],
					'altText' => $text['alt'],
				);
				update_post_meta( $input['id'], Ai_Helper::REPORT, $report );
				if ( get_post_meta( $input['id'], Ai_Helper::REPORT, true ) !== $report ) {
					throw new \RuntimeException( 'Report persistence unconfirmed.' ); }
			}
			Revision::end( true );
			$active      = false;
			$ai['phase'] = 'proposal';
			$ai['text']  = $text;
			return Requests::finish( $input['request_id'], $out( 'succeeded' ) + array( 'ai' => $ai ) );
		} catch ( \Throwable $error ) {
			if ( $active ) {
				Revision::end( false ); }
			return Requests::finish( $input['request_id'], $out( 'uncertain', 'ai_confirmation_unavailable' ) + array( 'ai' => $ai ) );
		}
	}
}
