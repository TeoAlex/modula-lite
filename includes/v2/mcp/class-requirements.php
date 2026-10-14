<?php
/** What a Direct MCP connection needs from this site, as the MCP Connections panel shows it. */
namespace Modula\V2\Mcp;

defined( 'ABSPATH' ) || exit;

final class Requirements {
	/** Application Passwords need HTTPS outside a local environment. */
	public const PASSWORDS_HTTPS_REQUIRED = 'https_required';
	/** A filter or plugin turned Application Passwords off. */
	public const PASSWORDS_DISABLED = 'disabled';

	/**
	 * Status for the current user. Reasons are codes; the panel words them.
	 *
	 * @return array{adapter:string,application_passwords:array{available:bool,reason:string},multisite:bool,wordpress:array{version:string,required:string},endpoint:string,can_install:bool,can_activate:bool,plugin_url:string,clients:array<int,array{id:string,label:string}>,can_connect:bool}
	 */
	public static function status(): array {
		return array(
			'adapter'               => Adapter::state(),
			'application_passwords' => self::application_passwords(),
			'multisite'             => is_multisite(),
			'wordpress'             => array(
				'version'  => get_bloginfo( 'version' ),
				'required' => Adapter::MIN_WP,
			),
			'endpoint'              => Adapter::endpoint(),
			'can_install'           => current_user_can( 'install_plugins' ),
			'can_activate'          => current_user_can( 'activate_plugins' ),
			'plugin_url'            => Adapter::PLUGIN_URL,
			'clients'               => Clients::options(),
			'can_connect'           => null === Connections::site_unmet(),
		);
	}

	/** @return array{available:bool,reason:string} */
	public static function application_passwords(): array {
		if ( wp_is_application_passwords_available() ) {
			return array(
				'available' => true,
				'reason'    => '',
			);
		}
		return array(
			'available' => false,
			'reason'    => wp_is_application_passwords_supported() ? self::PASSWORDS_DISABLED : self::PASSWORDS_HTTPS_REQUIRED,
		);
	}
}
