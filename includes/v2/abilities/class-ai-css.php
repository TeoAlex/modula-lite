<?php
/** Recoverable CSS proposal generation; applying it is a separate settings patch. */
namespace Modula\V2\Abilities;

use Modula\V2\Ai\Gallery_Css_Generator;
use Modula\V2\Beta_Settings;
use Modula\V2\Meta_Sync;

defined( 'ABSPATH' ) || exit;
final class Ai_Css {
	public const GENERATE = 'modula/generate-gallery-css';
	public static function callbacks(): array {
		return array( self::GENERATE => array( self::class, 'generate' ) );
	}
	public static function available(): bool {
		return defined( 'MODULA_AI_ENDPOINT' ) && class_exists( Gallery_Css_Generator::class ) && isset( Settings_Contract::schema()['properties']['style']['properties']['customCss'] );
	}
	public static function can_recover( array $record ): bool {
		return Update::can_update( (int) $record['target'] );
	}
	private static function eligible( int $id ): bool {
		return Beta_Settings::is_beta_gallery( $id ) && 'trash' !== get_post_status( $id ) && ! get_post_meta( $id, '_modula_bind_target_type', true );
	}
	public static function result_schema(): array {
		return Contract::object(
			array(
				'gallery_id'      => array( 'type' => 'integer' ),
				'revision'        => Contract::revision_schema(),
				'phase'           => array(
					'type' => 'string',
					'enum' => array( 'provider_request', 'proposal', 'rejected', 'unconfirmed' ),
				),
				'provider_status' => array(
					'type'    => 'integer',
					'minimum' => 0,
					'maximum' => 599,
				),
				'code'            => array(
					'type'      => 'string',
					'maxLength' => 65536,
				),
			),
			array( 'gallery_id', 'revision', 'phase' )
		);
	}
	public static function definitions(): array {
		return array(
			self::GENERATE => array(
				'label'         => 'Generate a gallery CSS proposal',
				'description'   => 'Explicit CSS provider effect for an editable non-bound Beta gallery. Uses the same CSS service and availability as the gallery editor in Lite and Compatible Pro; this separate service has no image-AI account/credit or localhost gate. Requires the current read-gallery revision, request_id and a 1–4000 character prompt. Sends only the existing CSS layout/style context and Pro capability. Never changes settings or publishes. Returns up to 65536 characters of sanitized CSS. Apply selected code separately with update-gallery settings.style.customCss and the reviewed current revision. Retains the proposal/failure for 30 days; replay/recover never calls the provider again. Provider refusal is rejected; transport failures, server failures or malformed confirmation are uncertain and must not be automatically retried. No raw provider errors or account data returned.',
				'input_schema'  => Contract::object(
					array(
						'id'         => array(
							'type'    => 'integer',
							'minimum' => 1,
						),
						'revision'   => Contract::revision_schema(),
						'request_id' => Contract::request_id_schema(),
						'prompt'     => array(
							'type'      => 'string',
							'minLength' => 1,
							'maxLength' => 4000,
						),
					),
					array( 'id', 'revision', 'request_id', 'prompt' )
				),
				'output_schema' => Contract::outcome_schema(),
			),
		);
	}
	public static function generate( array $input ): array {
		$existing = Requests::existing( $input, self::GENERATE );
		if ( null !== $existing ) {
			return $existing; }
		$out = static function ( string $status, string $code = '' ) use ( $input ): array {
			return Requests::outcome( $input['request_id'], $status, $code, $code ? 'Inspect this retained CSS outcome before any new provider request; application is a separate settings patch.' : '', self::GENERATE );
		};
		if ( ! self::can_recover( array( 'target' => $input['id'] ) ) ) {
			return $out( 'forbidden', 'current_permission_denied' ); }
		if ( ! self::available() || ! self::eligible( $input['id'] ) ) {
			return $out( 'rejected', 'unsupported_css_target' ); }
		$prompt = trim( sanitize_textarea_field( $input['prompt'] ) );
		if ( '' === $prompt ) {
			return $out( 'rejected', 'empty_css_prompt' ); }
		$existing = Requests::claim( $input, self::GENERATE );
		if ( null !== $existing ) {
			return $existing; }
		$proposal = array(
			'gallery_id' => $input['id'],
			'revision'   => $input['revision'],
			'phase'      => 'provider_request',
		);
		$active   = false;
		try {
			// Commit the admission checkpoint before the transaction/provider call, including process-loss recovery.
			Requests::context( $input['request_id'], array( 'css' => $proposal ) );
			Revision::begin();
			$active = true;
			if ( Revision::state( $input['id'], true ) !== $input['revision'] ) {
				Revision::end( false );
				$active = false;
				return Requests::finish( $input['request_id'], $out( 'conflict', 'stale_revision' ) );
			}
			if ( ! self::can_recover( array( 'target' => $input['id'] ) ) || ! self::eligible( $input['id'] ) || ! self::available() ) {
				Revision::end( false );
				$active = false;
				return Requests::finish( $input['request_id'], $out( 'forbidden', 'current_permission_denied' ) );
			}
			$settings = Meta_Sync::get_settings_v2( $input['id'], false );
			$response = Gallery_Css_Generator::generate( $input['id'], $prompt, is_array( $settings ) ? $settings : array() );
			Revision::end( true );
			$active = false;
			if ( is_wp_error( $response ) ) {
				$data   = $response->get_error_data();
				$status = is_array( $data ) ? (int) ( $data['status'] ?? 0 ) : 0;
				// A timeout/5xx can follow a completed paid generation. Only explicit client refusals are terminal rejections.
				$refused           = 'modula_css_ai_upstream_error' === $response->get_error_code() && in_array( $status, array( 400, 401, 403, 404, 413, 422, 429 ), true );
				$proposal['phase'] = $refused ? 'rejected' : 'unconfirmed';
				if ( 'modula_css_ai_upstream_error' === $response->get_error_code() && $status >= 100 && $status <= 599 ) {
					$proposal['provider_status'] = $status; }
				return Requests::finish( $input['request_id'], $out( $refused ? 'rejected' : 'uncertain', $refused ? 'css_provider_rejected' : 'css_provider_unconfirmed' ) + array( 'css' => $proposal ) );
			}
			$code = $response['code'] ?? '';
			if ( ! is_string( $code ) || true !== rest_validate_value_from_schema( $code, self::result_schema()['properties']['code'] ) ) {
				throw new \RuntimeException( 'CSS response outside the retained contract.' );
			}
			if ( '' === trim( $code ) ) {
				$proposal['phase'] = 'rejected';
				return Requests::finish( $input['request_id'], $out( 'rejected', 'css_no_proposal' ) + array( 'css' => $proposal ) );
			}
			$proposal['phase'] = 'proposal';
			$proposal['code']  = $code;
			Requests::context( $input['request_id'], array( 'css' => $proposal ) );
			return Requests::finish( $input['request_id'], $out( 'succeeded' ) + array( 'css' => $proposal ) );
		} catch ( \Throwable $error ) {
			if ( $active ) {
				Revision::end( false ); }
			$proposal['phase'] = 'unconfirmed';
			return Requests::finish( $input['request_id'], $out( 'uncertain', 'css_provider_unconfirmed' ) + array( 'css' => $proposal ) );
		}
	}
}
