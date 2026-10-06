<?php
/** Supported operation inventory derived from existing families and the Lite plan authority. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Catalog {
	public static function owner( string $name ): string {
		return self::is_premium( $name ) ? 'pro' : 'lite';
	}

	public static function lifecycle( string $name ): string {
		return in_array( $name, array( Ai_Text::GENERATE, Ai_Css::GENERATE ), true ) ? 'retired' : 'active';
	}

	public static function features( string $name ): array {
		if ( isset( Albums::callbacks()[ $name ] ) || isset( Album_Lifecycle::callbacks()[ $name ] ) || isset( Album_Members::callbacks()[ $name ] ) ) {
			return array( 'modula-albums' );
		}
		if ( isset( Album_Presets::callbacks()[ $name ] ) ) {
			return array( 'modula-defaults', 'modula-albums' );
		}
		if ( isset( Presets::callbacks()[ $name ] ) ) {
			return array( 'modula-defaults' );
		}
		if ( isset( Video::callbacks()[ $name ] ) ) {
			return array( 'modula-video' );
		}
		if ( isset( Instagram::callbacks()[ $name ] ) ) {
			return array( 'modula-instagram' );
		}
		if ( isset( Watermark::callbacks()[ $name ] ) ) {
			return array( 'modula-watermark' );
		}
		if ( isset( Proofing::callbacks()[ $name ] ) || isset( Proofing_Email::callbacks()[ $name ] ) || isset( Proofing_Selections::callbacks()[ $name ] ) || isset( Proofing_Clients::callbacks()[ $name ] ) ) {
			return array( 'modula-image-proofing' );
		}
		return array();
	}

	public static function requires_compatible_pro( string $name ): bool {
		if ( self::features( $name ) || Site_Settings::EXTENSION === $name ) {
			return true;
		}
		if ( isset( Bound::callbacks()[ $name ] ) || isset( Storage::callbacks()[ $name ] ) || isset( Transfers::callbacks()[ $name ] ) ) {
			return true;
		}
		if ( in_array( $name, array( Intake::ZIP, Server_Import::BROWSE, Server_Import::IMPORT ), true ) ) {
			return true;
		}
		return isset( Collections::callbacks()[ $name ] ) && false === strpos( $name, 'favorite' );
	}

	public static function dependency( string $name ): string {
		if ( ! Folders_Dependency::operation_available( $name ) || isset( Collections::callbacks()[ $name ] ) || isset( Media_Folders::callbacks()[ $name ] ) || isset( Attachments::callbacks()[ $name ] ) || isset( Attachment_Image::callbacks()[ $name ] ) || isset( Attachment_Lifecycle::callbacks()[ $name ] ) || Batch::MEDIA === $name || isset( Replacement::callbacks()[ $name ] ) || isset( Bound::callbacks()[ $name ] ) || isset( Storage::callbacks()[ $name ] ) || isset( Transfers::callbacks()[ $name ] ) ) {
			return ( isset( Media_Folders::callbacks()[ $name ] ) || isset( Attachments::callbacks()[ $name ] ) || isset( Attachment_Image::callbacks()[ $name ] ) || isset( Attachment_Lifecycle::callbacks()[ $name ] ) || isset( Collections::callbacks()[ $name ] ) || isset( Replacement::callbacks()[ $name ] ) || isset( Bound::callbacks()[ $name ] ) || isset( Storage::callbacks()[ $name ] ) || isset( Transfers::callbacks()[ $name ] ) || Batch::MEDIA === $name || 'modula/read-attachment-usage' === $name ) ? 'folders' : '';
		}
		return '';
	}

	public static function plans_for( array $features ): array {
		if ( ! $features ) {
			return array();
		}
		$plans = array();
		foreach ( self::plan_map() as $plan => $slugs ) {
			$included = true;
			foreach ( $features as $feature ) {
				if ( ! in_array( $feature, $slugs, true ) ) {
					$included = false;
					break;
				}
			}
			if ( $included ) {
				$plans[] = $plan;
			}
		}
		return $plans;
	}

	public static function inventory(): array {
		$rows = array();
		foreach ( array_keys( Contract::definitions() ) as $name ) {
			$features = self::features( $name );
			$rows[]   = array(
				'name'          => $name,
				'owner'         => self::owner( $name ),
				'lifecycle'     => self::lifecycle( $name ),
				'features'      => $features,
				'plans'         => self::plans_for( $features ),
				'host'          => self::requires_compatible_pro( $name ) ? 'compatible_pro' : 'lite',
				'dependency'    => self::dependency( $name ),
				'schema_source' => 'Modula\\V2\\Abilities\\Contract::definitions',
				'provider'      => Providers::provider_for( $name ),
			);
		}
		return $rows;
	}

	public static function describe( string $name, bool $executable ): array {
		$features = self::features( $name );
		$blocked  = Availability::blockers( $name );
		return array(
			'owner'        => self::owner( $name ),
			'lifecycle'    => self::lifecycle( $name ),
			'availability' => $executable ? 'executable' : 'explanatory',
			'provider'     => Providers::provider_for( $name ),
			'features'     => $features,
			'plans'        => self::plans_for( $features ),
			'blockers'     => $blocked,
		);
	}

	public static function plan_map(): array {
		if ( ! class_exists( 'Modula_Extensions_Base' ) ) {
			require_once MODULA_PATH . 'includes/admin/rest-api/class-modula-extensions-base.php';
		}
		return \Modula_Extensions_Base::get_instance()->get_read_only_plan_map();
	}

	public static function plan_map_consistent(): bool {
		if ( ! Pro_Dependency::available() ) {
			return true;
		}
		$live = \Modula_Pro\Extensions\Extensions::get_instance()->get_read_only_extension_status();
		$lite = array_values( array_unique( self::plan_map()['business'] ?? array() ) );
		sort( $lite );
		$keys = array_keys( $live );
		sort( $keys );
		return $lite === $keys;
	}

	private static function is_premium( string $name ): bool {
		return self::requires_compatible_pro( $name ) || (bool) self::features( $name );
	}
}
