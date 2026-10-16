<?php
/**
 * Isolated component compatibility probe. Never loads wp-config.php or a database.
 *
 * This uses actual supplied WordPress source for hooks, ability registration and
 * schema validation. It does not establish installed-site compatibility or
 * authenticated permission behavior; those belong to the shared site journey.
 */

$core = rtrim( $argv[1], '/\\' ) . '/';
$mode = $argv[2];
$repo = rtrim( $argv[3] ?? dirname( __DIR__, 3 ), '/\\' ) . '/';
define( 'ABSPATH', $core );
define( 'WPINC', 'wp-includes' );
define( 'WP_DEBUG', false );
define( 'MODULA_PATH', $repo );
define( 'MODULA_LITE_VERSION', '3.0.12' );
define( 'MODULA_CPT_NAME', 'modula-gallery' );

// Context substitute only: no translation subsystem or DB.
function __( $text, $domain = 'default' ) {
	return $text; }

foreach ( array( 'version.php', 'compat.php', 'utf8.php', 'load.php', 'plugin.php', 'functions.php', 'formatting.php', 'shortcodes.php', 'class-wp-error.php', 'rest-api.php' ) as $file ) {
	require $core . WPINC . '/' . $file;
}
add_filter(
	'pre_option_blog_charset',
	function () {
		return 'UTF-8';
	}
);
function compatibility_assert( $condition, $message ) {
	if ( ! $condition ) {
		throw new RuntimeException( $message );
	}
}
compatibility_assert( '6.9' === $wp_version, 'Expected official WordPress 6.9 source.' );

if ( in_array( $mode, array( 'native', 'empty' ), true ) ) {
	foreach ( array( 'class-wp-ability.php', 'class-wp-abilities-registry.php', 'class-wp-ability-category.php', 'class-wp-ability-categories-registry.php' ) as $file ) {
		require $core . WPINC . '/abilities-api/' . $file;
	}
	require $core . WPINC . '/abilities-api.php';
} else {
	compatibility_assert( 'absent' === $mode, 'Unknown compatibility mode.' );
	compatibility_assert( ! function_exists( 'wp_register_ability' ), 'Abilities API must be absent in this fresh process.' );
}

require $repo . 'includes/public/shortcode/class-modula-item-data-processor.php';
require $repo . 'includes/v2/bootstrap.php';

// The migration needs a real DB. The shared-site suite owns its lifecycle.
remove_action( 'init', array( 'Modula\\V2\\Beta_Settings', 'maybe_migrate' ), 1 );
do_action( 'init' );
compatibility_assert( shortcode_exists( 'modula' ) && shortcode_exists( 'Modula' ), 'Ordinary Modula shortcode registration survived boot.' );
compatibility_assert( false !== has_action( 'rest_api_init', array( 'Modula\\V2\\Rest\\Settings_Controller', 'register_routes' ) ), 'Ordinary gallery REST registration survived boot.' );
compatibility_assert( false !== has_action( 'save_post_modula-gallery', array( 'Modula\\V2\\Meta_Sync', 'on_save_gallery' ) ), 'Ordinary gallery save hook survived boot.' );
compatibility_assert( false !== has_filter( 'modula_use_modern_shortcode', array( 'Modula\\V2\\Beta_Settings', 'filter_modern_shortcode' ) ), 'Beta routing survived boot.' );

$checks = array( 'v2_boot', 'ordinary_shortcode_registration', 'ordinary_rest_hook', 'ordinary_save_hook', 'beta_routing_hook' );
if ( 'absent' === $mode ) {
	compatibility_assert( false === has_action( 'wp_abilities_api_init' ), 'Absent API must not register ability initialization.' );
	compatibility_assert( false === has_action( 'wp_abilities_api_categories_init' ), 'Absent API must not register category initialization.' );
	$checks[] = 'api_absent_no_ability_hooks';
} elseif ( 'empty' === $mode ) {
	$modula_probe_collections = 0;
	add_filter(
		'modula_ability_provider_contributions',
		static function () use ( &$modula_probe_collections ) {
			++$modula_probe_collections;
			return array();
		},
		200
	);
	compatibility_assert( array() === \Modula\V2\Abilities\Providers::callbacks() && array() === \Modula\V2\Abilities\Providers::callbacks() && 1 === $modula_probe_collections, 'Empty resolution is collected once in its registration context.' );
	compatibility_assert( array() === \Modula\V2\Abilities\Providers::resolved(), 'Empty resolution remains empty.' );
} else {
	compatibility_assert( ! defined( 'MODULA_PRO_VERSION' ), 'This probe boots Lite without Pro.' );
	compatibility_assert( false !== has_action( 'wp_abilities_api_init', array( 'Modula\\V2\\Abilities\\Integration', 'register_abilities' ) ), 'Lite registers abilities without Pro when the native API exists.' );
	add_filter(
		'modula_ability_provider_contributions',
		static function ( $contributions ) {
			$contributions[] = array(
				'provider'   => 'probe-unsupported',
				'protocol'   => 99,
				'operations' => array(
					\Modula\V2\Abilities\Albums::CREATE => array(
						'execute' => static function () {
															return array(); },
					),
					'modula/create-gallery'             => array(
						'execute' => static function () {
							return array();
						},
					),
				),
			);
			$contributions[] = array(
				'provider'   => 'probe-non-callable',
				'protocol'   => 1,
				'operations' => array(
					\Modula\V2\Abilities\Albums::READ => array( 'execute' => 'missing_modula_executor' ),
				),
			);
			$contributions[] = array(
				'provider'   => 'probe-duplicate',
				'protocol'   => 1,
				'operations' => array(
					'modula/create-gallery' => array(
						'execute' => static function () {
							return array( 'hijacked' => true );
						},
					),
				),
			);
			$contributions[] = array(
				'provider'   => 'probe-unknown',
				'protocol'   => 1,
				'operations' => array(
					\Modula\V2\Abilities\Ai_Text::GENERATE => array(
						'execute' => static function () {
									return array(); },
					),
				),
			);
			$contributions[] = array(
				'provider'   => '',
				'protocol'   => 1,
				'operations' => array(
					\Modula\V2\Abilities\Albums::LIST => array(
						'execute' => static function () {
									return array(); },
					),
				),
			);
			$contributions[] = array(
				'provider'   => 'probe-required-arguments',
				'protocol'   => 1,
				'operations' => array(
					\Modula\V2\Abilities\Albums::UPDATE => array(
						'execute' => static function ( $input, $required ) {
								return (array) $input + (array) $required;
						},
					),
				),
			);
			$contributions[] = new \stdClass();
			$contributions[] = array(
				'provider'   => 'probe-scalar-callback',
				'protocol'   => 1,
				'operations' => array(
					\Modula\V2\Abilities\Album_Members::READ => array(
						'execute' => static function ( int $input ) {
									return $input; },
					),
				),
			);
			$contributions[] = array(
				'provider'   => 'probe-internal-arity',
				'protocol'   => 1,
				'operations' => array( \Modula\V2\Abilities\Album_Members::CANDIDATES => array( 'execute' => 'getmypid' ) ),
			);
			return $contributions;
		}
	);
	do_action( 'wp_abilities_api_categories_init' );
	do_action( 'wp_abilities_api_init' );
	$modula = array_values(
		array_filter(
			array_keys( wp_get_abilities() ),
			static function ( $name ) {
				return 0 === strpos( $name, 'modula/' );
			}
		)
	);
	foreach ( array( 'modula/discover', 'modula/list-galleries', 'modula/read-gallery', 'modula/create-gallery', 'modula/recover-request', 'modula/create-album', 'modula/update-album-members', 'modula/delete-album', 'modula/create-gallery-preset', 'modula/apply-album-preset', 'modula/list-media-folders', 'modula/list-favorites', 'modula/create-collection', 'modula/list-collections', 'modula/update-media-batch' ) as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Operation registers without Pro: ' . $name );
	}
	$defined = array_keys( \Modula\V2\Abilities\Contract::definitions() );
	sort( $defined );
	$registered = $modula;
	sort( $registered );
	compatibility_assert( $defined === $registered, 'Registered abilities match canonical definitions with no omissions or extras.' );
	compatibility_assert( ! class_exists( '\Modula\V2\Abilities\Legacy_Bridge' ), 'The temporary registration bridge is not part of Lite.' );
	foreach ( $defined as $name ) {
		$provider = \Modula\V2\Abilities\Providers::provider_for( $name );
		compatibility_assert( '' !== $provider && 'modula-lite-legacy-bridge' !== $provider, 'Supported operation has a current provider: ' . $name );
		compatibility_assert( 'active' === \Modula\V2\Abilities\Catalog::lifecycle( $name ), 'Callable catalog keeps retired operations out: ' . $name );
	}
	foreach ( array( \Modula\V2\Abilities\Ai_Text::GENERATE, \Modula\V2\Abilities\Ai_Css::GENERATE ) as $retired ) {
		compatibility_assert( ! in_array( $retired, $registered, true ), 'Retired generation is not registered: ' . $retired );
	}
	compatibility_assert( 'modula-lite-album-explanation' === \Modula\V2\Abilities\Providers::provider_for( \Modula\V2\Abilities\Album_Members::CANDIDATES ), 'An internal callback that rejects extra arguments cannot suppress the explanation.' );
	compatibility_assert( 'modula-lite-album-explanation' === \Modula\V2\Abilities\Providers::provider_for( \Modula\V2\Abilities\Album_Members::READ ), 'A scalar callback cannot suppress an array-input explanation.' );
	compatibility_assert( 'modula-lite-album-explanation' === \Modula\V2\Abilities\Providers::provider_for( \Modula\V2\Abilities\Albums::UPDATE ), 'An executor requiring extra arguments cannot suppress the explanation.' );
	compatibility_assert( 'modula-lite-album-explanation' === \Modula\V2\Abilities\Providers::provider_for( \Modula\V2\Abilities\Albums::READ ), 'A non-callable executor cannot suppress the explanation.' );
	compatibility_assert( 'modula-lite-album-explanation' === \Modula\V2\Abilities\Providers::provider_for( \Modula\V2\Abilities\Albums::LIST ), 'A malformed provider identity cannot suppress the explanation.' );
	compatibility_assert( 'modula-lite-album-explanation' === \Modula\V2\Abilities\Providers::provider_for( 'modula/create-album' ), 'Album tools explain themselves without a Pro executor.' );
	compatibility_assert( 'modula-lite-preset-explanation' === \Modula\V2\Abilities\Providers::provider_for( 'modula/create-gallery-preset' ), 'Preset tools explain themselves without a Pro executor.' );
	foreach ( \Modula\V2\Abilities\Intake::premium() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Premium intake registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-intake-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Premium intake explains without a Pro executor: ' . $name );
	}
	compatibility_assert( 'modula-lite-intake' === \Modula\V2\Abilities\Providers::provider_for( 'modula/upload-image' ), 'Ordinary image upload stays a Lite executor.' );
	compatibility_assert( 'modula-lite-media' === \Modula\V2\Abilities\Providers::provider_for( 'modula/list-media-folders' ), 'Ordinary media folders stay a Lite executor.' );
	compatibility_assert( 'modula-lite-media' === \Modula\V2\Abilities\Providers::provider_for( 'modula/list-favorites' ), 'Favorites stay a Lite executor.' );
	compatibility_assert( 'modula-lite-media' === \Modula\V2\Abilities\Providers::provider_for( 'modula/update-attachment-text' ), 'Attachment text stays a Lite executor.' );
	compatibility_assert( 'modula-lite-media' === \Modula\V2\Abilities\Providers::provider_for( 'modula/delete-attachment' ), 'Attachment lifecycle stays a Lite executor.' );
	compatibility_assert( 'modula-lite-media' === \Modula\V2\Abilities\Providers::provider_for( 'modula/replace-attachment-file' ), 'Attachment replacement stays a Lite executor.' );
	compatibility_assert( 'modula-lite-media' === \Modula\V2\Abilities\Providers::provider_for( 'modula/update-media-batch' ), 'Media batch stays a Lite executor.' );
	foreach ( \Modula\V2\Abilities\Collections::premium() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Paid collection operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-collection-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Paid collections explain without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Abilities\\Collection_Executor', false ), 'Lite boot does not load the collection executor.' );
	foreach ( \Modula\V2\Abilities\Storage::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Storage operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-storage-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Storage explains without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Abilities\\Storage_Executor', false ), 'Lite boot does not load the storage executor.' );
	$listing_schema = \Modula\V2\Abilities\Storage::definitions()[ \Modula\V2\Abilities\Storage::LISTING ]['output_schema'];
	$listing_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Storage::LISTING,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This storage operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-pro',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$listing_valid  = rest_validate_value_from_schema( $listing_reject, $listing_schema, 'output' );
	compatibility_assert( true === $listing_valid, 'Storage list rejection matches the admitted output schema.' . ( is_wp_error( $listing_valid ) ? ' ' . $listing_valid->get_error_message() : '' ) );
	foreach ( \Modula\V2\Abilities\Transfers::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Transfer operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-transfer-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Transfers explain without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Abilities\\Transfer_Executor', false ), 'Lite boot does not load the transfer executor.' );
	$read_schema = \Modula\V2\Abilities\Transfers::definitions()[ \Modula\V2\Abilities\Transfers::READ ]['output_schema'];
	$read_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Transfers::READ,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This transfer operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-pro',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$read_valid  = rest_validate_value_from_schema( $read_reject, $read_schema, 'output' );
	compatibility_assert( true === $read_valid, 'Transfer read rejection matches the admitted output schema.' . ( is_wp_error( $read_valid ) ? ' ' . $read_valid->get_error_message() : '' ) );
	foreach ( \Modula\V2\Abilities\Bound::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Bound gallery operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-bound-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Bound galleries explain without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Abilities\\Bound_Executor', false ), 'Lite boot does not load the bound gallery executor.' );
	$bound_schema = \Modula\V2\Abilities\Bound::definitions()[ \Modula\V2\Abilities\Bound::READ ]['output_schema'];
	$bound_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Bound::READ,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This bound gallery operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-pro',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$bound_valid  = rest_validate_value_from_schema( $bound_reject, $bound_schema, 'output' );
	compatibility_assert( true === $bound_valid, 'Bound gallery read rejection matches the admitted output schema.' . ( is_wp_error( $bound_valid ) ? ' ' . $bound_valid->get_error_message() : '' ) );
	foreach ( \Modula\V2\Abilities\Video::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Video operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-video-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Video explains without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Video\\Abilities\\Video_Executor', false ), 'Lite boot does not load the video executor.' );
	$video_schema = \Modula\V2\Abilities\Video::definitions()[ \Modula\V2\Abilities\Video::RESOLVE ]['output_schema'];
	$video_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Video::RESOLVE,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This video operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-video',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$video_valid  = rest_validate_value_from_schema( $video_reject, $video_schema, 'output' );
	compatibility_assert( true === $video_valid, 'Video resolution rejection matches the admitted output schema.' . ( is_wp_error( $video_valid ) ? ' ' . $video_valid->get_error_message() : '' ) );
	foreach ( \Modula\V2\Abilities\Instagram::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Instagram operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-instagram-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Instagram explains without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Instagram\\Abilities\\Instagram_Executor', false ), 'Lite boot does not load the Instagram executor.' );
	$instagram_schema = \Modula\V2\Abilities\Instagram::definitions()[ \Modula\V2\Abilities\Instagram::READ ]['output_schema'];
	$instagram_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Instagram::READ,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This Instagram operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-instagram',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$instagram_valid  = rest_validate_value_from_schema( $instagram_reject, $instagram_schema, 'output' );
	compatibility_assert( true === $instagram_valid, 'Instagram state rejection matches the admitted output schema.' . ( is_wp_error( $instagram_valid ) ? ' ' . $instagram_valid->get_error_message() : '' ) );
	foreach ( \Modula\V2\Abilities\Watermark::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Watermark operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-watermark-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Watermark explains without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Watermark\\Abilities\\Watermark_Executor', false ), 'Lite boot does not load the watermark executor.' );
	$watermark_schema = \Modula\V2\Abilities\Watermark::definitions()[ \Modula\V2\Abilities\Watermark::READ ]['output_schema'];
	$watermark_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Watermark::READ,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This watermark operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-watermark',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$watermark_valid  = rest_validate_value_from_schema( $watermark_reject, $watermark_schema, 'output' );
	compatibility_assert( true === $watermark_valid, 'Watermark state rejection matches the admitted output schema.' . ( is_wp_error( $watermark_valid ) ? ' ' . $watermark_valid->get_error_message() : '' ) );
	foreach ( \Modula\V2\Abilities\Proofing_Explanation::names() as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Proofing operation registers without Pro: ' . $name );
		compatibility_assert( 'modula-lite-proofing-explanation' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Proofing explains without a Pro executor: ' . $name );
	}
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Image_Proofing\\Abilities\\Proofing_Executor', false ), 'Lite boot does not load the proofing executor.' );
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Image_Proofing\\Abilities\\Client_Executor', false ), 'Lite boot does not load the proofing client executor.' );
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Image_Proofing\\Abilities\\Email_Executor', false ), 'Lite boot does not load the proofing email executor.' );
	$proofing_schema = \Modula\V2\Abilities\Proofing::definitions()[ \Modula\V2\Abilities\Proofing::READ ]['output_schema'];
	$proofing_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Proofing::READ,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This Proofing operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-image-proofing',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$proofing_valid  = rest_validate_value_from_schema( $proofing_reject, $proofing_schema, 'output' );
	compatibility_assert( true === $proofing_valid, 'Proofing read rejection matches the admitted output schema.' . ( is_wp_error( $proofing_valid ) ? ' ' . $proofing_valid->get_error_message() : '' ) );
	foreach ( array( \Modula\V2\Abilities\Site_Settings::READ, \Modula\V2\Abilities\Site_Settings::UPDATE ) as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Free site settings stay registered without Pro: ' . $name );
		compatibility_assert( 'modula-lite-site-administration' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Free site settings stay a Lite executor: ' . $name );
	}
	foreach ( array_keys( \Modula\V2\Abilities\Diagnostics::callbacks() ) as $name ) {
		compatibility_assert( in_array( $name, $modula, true ), 'Diagnostics stay registered without Pro: ' . $name );
		compatibility_assert( 'modula-lite-site-administration' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Diagnostics stay a Lite executor: ' . $name );
	}
	compatibility_assert( in_array( \Modula\V2\Abilities\Site_Settings::EXTENSION, $modula, true ), 'Extension toggle registers without Pro.' );
	compatibility_assert( 'modula-lite-site-explanation' === \Modula\V2\Abilities\Providers::provider_for( \Modula\V2\Abilities\Site_Settings::EXTENSION ), 'Extension toggle explains without a Pro executor.' );
	compatibility_assert( ! class_exists( 'Modula_Pro\\Abilities\\Site_Executor', false ), 'Lite boot does not load the site executor.' );
	$extension_schema = \Modula\V2\Abilities\Site_Settings::definitions()[ \Modula\V2\Abilities\Site_Settings::EXTENSION ]['output_schema'];
	$extension_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => \Modula\V2\Abilities\Site_Settings::EXTENSION,
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This extension toggle is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-pro',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$extension_valid  = rest_validate_value_from_schema( $extension_reject, $extension_schema, 'output' );
	compatibility_assert( true === $extension_valid, 'Extension toggle rejection matches the admitted output schema.' . ( is_wp_error( $extension_valid ) ? ' ' . $extension_valid->get_error_message() : '' ) );
	$settings_schema                           = \Modula\V2\Abilities\Site_Settings::definitions()[ \Modula\V2\Abilities\Site_Settings::UPDATE ]['output_schema'];
	$settings_reject                           = $extension_reject;
	$settings_reject['operation']              = \Modula\V2\Abilities\Site_Settings::UPDATE;
	$settings_reject['message']                = 'A requested site setting is not currently executable.';
	$settings_reject['blockers'][0]['feature'] = 'modula-watermark';
	$settings_reject['blockers'][0]['path']    = 'modula_watermark';
	$settings_valid                            = rest_validate_value_from_schema( $settings_reject, $settings_schema, 'output' );
	compatibility_assert( true === $settings_valid, 'Locked site settings rejection matches the admitted output schema.' . ( is_wp_error( $settings_valid ) ? ' ' . $settings_valid->get_error_message() : '' ) );
	$client_schema              = \Modula\V2\Abilities\Proofing_Clients::definitions()[ \Modula\V2\Abilities\Proofing_Clients::READ ]['output_schema'];
	$client_reject              = $proofing_reject;
	$client_reject['operation'] = \Modula\V2\Abilities\Proofing_Clients::READ;
	$client_valid               = rest_validate_value_from_schema( $client_reject, $client_schema, 'output' );
	compatibility_assert( true === $client_valid, 'Proofing client read rejection matches the admitted output schema.' . ( is_wp_error( $client_valid ) ? ' ' . $client_valid->get_error_message() : '' ) );
	$email_schema              = \Modula\V2\Abilities\Proofing_Email::definitions()[ \Modula\V2\Abilities\Proofing_Email::SEND ]['output_schema'];
	$email_reject              = $proofing_reject;
	$email_reject['operation'] = \Modula\V2\Abilities\Proofing_Email::SEND;
	$email_valid               = rest_validate_value_from_schema( $email_reject, $email_schema, 'output' );
	compatibility_assert( true === $email_valid, 'Proofing invitation email rejection matches the admitted output schema.' . ( is_wp_error( $email_valid ) ? ' ' . $email_valid->get_error_message() : '' ) );
	$list_schema = \Modula\V2\Abilities\Collections::definitions()['modula/list-collections']['output_schema'];
	$list_reject = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => 'modula/list-collections',
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This collection operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-pro',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$list_valid  = rest_validate_value_from_schema( $list_reject, $list_schema, 'output' );
	compatibility_assert( true === $list_valid, 'Collection list rejection matches the admitted output schema.' . ( is_wp_error( $list_valid ) ? ' ' . $list_valid->get_error_message() : '' ) );
	$browse_schema = \Modula\V2\Abilities\Server_Import::definitions()[ \Modula\V2\Abilities\Server_Import::BROWSE ]['output_schema'];
	$rejection     = array(
		'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
		'request_id'     => '',
		'operation'      => 'modula/browse-server-folder',
		'status'         => 'rejected',
		'code'           => 'feature_unavailable',
		'message'        => 'This import operation is not currently executable.',
		'reconciliation' => '',
		'blockers'       => array(
			array(
				'reason'  => 'needs_pro',
				'feature' => 'modula-pro',
				'remedy'  => array(
					'action'      => 'view_upgrade_options',
					'explanation' => 'Compatible Pro is not active.',
				),
			),
		),
	);
	$browse_valid  = rest_validate_value_from_schema( $rejection, $browse_schema, 'output' );
	compatibility_assert( true === $browse_valid, 'Browse rejection matches the admitted output schema.' . ( is_wp_error( $browse_valid ) ? ' ' . $browse_valid->get_error_message() : '' ) );
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Albums\\Abilities\\Album_Executor', false ), 'Lite boot does not load the album executor.' );
	compatibility_assert( ! class_exists( 'Modula_Pro\\Abilities\\Intake_Executor', false ), 'Lite boot does not load the intake executor.' );
	compatibility_assert( ! class_exists( 'Modula_Pro\\Extensions\\Defaults\\Abilities\\Gallery_Preset_Executor', false ), 'Lite boot does not load the preset executor.' );
	compatibility_assert(
		1 === count(
			array_filter(
				$modula,
				static function ( $name ) {
					return 'modula/create-gallery' === $name;
				}
			)
		),
		'Duplicate contributions cannot register twice.'
	);
	$rejected = \Modula\V2\Abilities\Providers::rejected();
	foreach ( array( 'probe-scalar-callback', 'probe-internal-arity' ) as $modula_probe_provider ) {
		$modula_matching = array_filter(
			$rejected,
			static function ( $diagnostic ) use ( $modula_probe_provider ) {
				return ( $diagnostic['provider'] ?? '' ) === $modula_probe_provider && 'invalid_operation' === $diagnostic['reason'];
			}
		);
		compatibility_assert( 1 === count( $modula_matching ), 'Incompatible callback input must be rejected before readiness: ' . $modula_probe_provider );
	}
	compatibility_assert( in_array( 'unsupported_protocol', array_column( $rejected, 'reason' ), true ), 'Unsupported provider protocol is rejected.' );
	compatibility_assert( in_array( 'duplicate_operation', array_column( $rejected, 'reason' ), true ), 'Conflicting create-gallery contribution is rejected.' );
	compatibility_assert( 'modula-lite-galleries' === \Modula\V2\Abilities\Providers::provider_for( 'modula/create-gallery' ), 'Free gallery execution stays on the Lite galleries provider.' );
	foreach ( array( 'modula/update-gallery', 'modula/update-gallery-images', 'modula/update-gallery-items', 'modula/update-galleries', 'modula/duplicate-gallery' ) as $name ) {
		compatibility_assert( 'modula-lite-galleries' === \Modula\V2\Abilities\Providers::provider_for( $name ), 'Shared gallery operation stays on the Lite galleries provider: ' . $name );
	}
	$blocked    = \Modula\V2\Abilities\Outcomes::decorate(
		array(
			'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
			'request_id'     => 'probe-recommendation-blocked',
			'operation'      => 'modula/create-album',
			'status'         => 'rejected',
			'code'           => 'feature_unavailable',
			'message'        => 'This album operation is not currently executable.',
			'reconciliation' => '',
			'blockers'       => array(
				array(
					'reason'  => 'needs_pro',
					'feature' => 'modula-albums',
					'remedy'  => array(
						'action'      => 'view_upgrade_options',
						'explanation' => 'Compatible Pro is not active.',
					),
				),
			),
		)
	);
	$retired_ai = \Modula\V2\Abilities\Outcomes::decorate(
		array(
			'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
			'request_id'     => 'probe-retired-ai',
			'operation'      => \Modula\V2\Abilities\Ai_Text::GENERATE,
			'status'         => 'rejected',
			'code'           => 'feature_unavailable',
			'message'        => 'Retired.',
			'reconciliation' => '',
			'blockers'       => array(
				array(
					'reason'  => 'needs_pro',
					'feature' => 'modula-ai',
					'remedy'  => array(
						'action'      => 'view_upgrade_options',
						'explanation' => 'Retired.',
					),
				),
			),
		)
	);
	compatibility_assert( ! isset( $retired_ai['recommendation'] ), 'Retired AI is not offered as an upgrade.' );
	compatibility_assert( isset( $blocked['recommendation']['id'], $blocked['recommendation']['feature'], $blocked['recommendation']['hint'] ), 'Commercially blocked outcomes receive one recommendation.' );
	compatibility_assert( 'modula-albums' === $blocked['recommendation']['feature'] && 'after_result' === $blocked['recommendation']['hint'], 'Blocked recommendation names the requested feature and after_result hint.' );
	compatibility_assert( 0 === strpos( $blocked['recommendation']['destination'], 'https://wp-modula.com/pricing/' ), 'Recommendation destinations stay on the trusted pricing URL.' );
	$enable_only = \Modula\V2\Abilities\Outcomes::decorate(
		array(
			'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
			'request_id'     => 'probe-recommendation-enable',
			'operation'      => 'modula/create-album',
			'status'         => 'rejected',
			'code'           => 'feature_unavailable',
			'message'        => 'This album operation is not currently executable.',
			'reconciliation' => '',
			'blockers'       => array(
				array(
					'reason'  => 'needs_enable',
					'feature' => 'modula-albums',
					'remedy'  => array(
						'action'      => 'enable_included_extension',
						'explanation' => 'Enable this already included extension.',
					),
				),
			),
		)
	);
	compatibility_assert( ! isset( $enable_only['recommendation'] ), 'Enable/update/config remedies must not become sales recommendations.' );
	$success = \Modula\V2\Abilities\Outcomes::decorate(
		array(
			'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
			'request_id'     => 'probe-recommendation-success',
			'operation'      => 'modula/create-gallery',
			'status'         => 'succeeded',
			'code'           => '',
			'message'        => '',
			'reconciliation' => '',
			'gallery'        => array(
				'id'         => 1,
				'title'      => 'Probe',
				'status'     => 'draft',
				'editor_url' => 'https://example.test/edit',
				'shortcode'  => '[modula id="1"]',
			),
		)
	);
	compatibility_assert( isset( $success['recommendation']['id'] ) && 'modula-albums' === $success['recommendation']['feature'], 'Successful free creation can suggest one relevant premium feature.' );
	compatibility_assert( $success['gallery']['id'] === 1 && false === strpos( $success['recommendation']['message'], 'required' ), 'Suggestion stays separate from the successful free result facts.' );
	$batch = \Modula\V2\Abilities\Outcomes::decorate(
		array(
			'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
			'request_id'     => 'probe-recommendation-batch',
			'operation'      => 'modula/update-galleries',
			'status'         => 'partial',
			'code'           => '',
			'message'        => '',
			'reconciliation' => '',
			'targets'        => array(
				array(
					'id'             => 1,
					'request_id'     => 'batch_' . str_repeat( 'a', 64 ),
					'operation'      => 'modula/update-gallery',
					'status'         => 'rejected',
					'code'           => 'feature_unavailable',
					'message'        => 'locked',
					'reconciliation' => '',
					'recommendation' => array(
						'id'      => 'should-be-stripped',
						'feature' => 'modula-video',
						'message' => 'child',
						'hint'    => 'after_result',
					),
					'blockers'       => array(
						array(
							'reason'  => 'needs_pro',
							'feature' => 'modula-video',
							'remedy'  => array(
								'action'      => 'view_upgrade_options',
								'explanation' => 'Compatible Pro is not active.',
							),
						),
					),
				),
				array(
					'id'             => 2,
					'request_id'     => 'batch_' . str_repeat( 'b', 64 ),
					'operation'      => 'modula/update-gallery',
					'status'         => 'succeeded',
					'code'           => '',
					'message'        => '',
					'reconciliation' => '',
					'recommendation' => array(
						'id'      => 'also-stripped',
						'feature' => 'modula-albums',
						'message' => 'child',
						'hint'    => 'after_result',
					),
				),
			),
		)
	);
	compatibility_assert( isset( $batch['recommendation']['id'] ) && 'modula-video' === $batch['recommendation']['feature'], 'A batch keeps one top-level commercial recommendation.' );
	compatibility_assert( ! isset( $batch['targets'][0]['recommendation'], $batch['targets'][1]['recommendation'] ), 'Batch children keep blockers without duplicated recommendations.' );
	$child = \Modula\V2\Abilities\Outcomes::decorate(
		array(
			'schema_version' => \Modula\V2\Abilities\Contract::VERSION,
			'request_id'     => 'batch_' . str_repeat( 'c', 64 ),
			'operation'      => 'modula/update-gallery',
			'status'         => 'rejected',
			'code'           => 'feature_unavailable',
			'message'        => 'locked',
			'reconciliation' => '',
			'blockers'       => array(
				array(
					'reason'  => 'needs_pro',
					'feature' => 'modula-albums',
					'remedy'  => array(
						'action'      => 'view_upgrade_options',
						'explanation' => 'Compatible Pro is not active.',
					),
				),
			),
		)
	);
	compatibility_assert( ! isset( $child['recommendation'] ), 'Batch child request identities never receive their own commercial recommendation.' );
	$replay = \Modula\V2\Abilities\Outcomes::decorate( $blocked );
	compatibility_assert( $replay['recommendation']['id'] === $blocked['recommendation']['id'], 'Replay keeps the original recommendation identity.' );
	$schema_with_rec                   = $listing_reject;
	$schema_with_rec['recommendation'] = $blocked['recommendation'];
	$rec_valid                         = rest_validate_value_from_schema( $schema_with_rec, $listing_schema, 'output' );
	compatibility_assert( true === $rec_valid, 'Recommendation payload matches the admitted outcome schema.' . ( is_wp_error( $rec_valid ) ? ' ' . $rec_valid->get_error_message() : '' ) );
	$checks[] = 'lite_without_pro_registers_free_gallery_path';
	$checks[] = 'catalog_matches_definitions';
	$checks[] = 'contextual_upgrade_recommendations';
}

echo json_encode(
	array(
		'mode'                => $mode,
		'core_source_version' => $wp_version,
		'php'                 => PHP_VERSION,
		'checks'              => $checks,
		'database_loaded'     => false,
		'limits'              => array( 'Component boot only; wp-config.php and database are never loaded.', 'Translation and UTF-8 charset context are supplied; this is a non-admin request.', 'Database migration callback is skipped.', 'No installed WordPress 6.9 site, MCP transport, successful gallery read or authenticated actor is proven by this probe.' ),
	)
);
