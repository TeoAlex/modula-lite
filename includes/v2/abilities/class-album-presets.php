<?php
/** Album preset lifecycle shares the gallery preset admission and transaction contract. */
namespace Modula\V2\Abilities;

use Modula_Pro\Extensions\Defaults\Utils\Preset_Storage;
use Modula_Pro\Extensions\Albums\V2\Meta_Sync;
use Modula_Pro\Extensions\Albums\V2\Settings_Writer;

defined( 'ABSPATH' ) || exit;

final class Album_Presets extends Presets {
	protected const FAMILY = 'album';
	protected const POST_TYPE = 'defaults-albums';
	public static function available(): bool { return Presets::available() && Albums::available() && method_exists( Preset_Storage::class, 'save_album_preset_grouped' ); }
	protected static function settings_schema(): array { return self::available() ? Settings_Contract::schema( true ) : Contract::object( array() ); }
	protected static function read_settings_schema(): array { return self::available() ? Contract::settings_schema( \Modula_Pro\Extensions\Albums\V2\Registry::get_schema() ) : Contract::object( array() ); }
	protected static function get_settings( int $id ): array { return Preset_Storage::get_album_preset_grouped( $id ); }
	protected static function validate_settings( array $settings ) { return Settings_Writer::validate_patch( 0, $settings ); }
	protected static function save_settings( int $id, array $settings, string $sorting ) { return Preset_Storage::save_album_preset_grouped( $id, $settings, $sorting ); }
	protected static function settings_confirmed( int $id, array $settings ): bool { return $settings === json_decode( (string) get_post_meta( $id, Meta_Sync::SETTINGS_V2_META_KEY, true ), true ) && Preset_Storage::album_preset_flat( $settings ) === get_post_meta( $id, Meta_Sync::FLAT_META_KEY, true ); }
}
