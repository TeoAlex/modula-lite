<?php
/** Pure requirement normalization; native/MCP scenarios prove admission and effects. */

use Modula\V2\Abilities\Field_Requirements;

// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- The production guard requires WordPress's constant in this standalone component check.
define( 'ABSPATH', __DIR__ . '/' );
$modula_source = getenv( 'MODULA_E2E_REQUIREMENTS_SOURCE' );
if ( ! is_string( $modula_source ) || '' === $modula_source ) {
	$modula_source = dirname( __DIR__, 3 ) . '/includes/v2/abilities/class-field-requirements.php';
}
require $modula_source;

$modula_memberships = Field_Requirements::for_values(
	array(
		'proEnhancements' => array(
			'base'           => array( 'shared-value' ),
			'extensionBased' => array(
				'modula-slider' => array( 'shared-value' ),
				'modula-video'  => array( 'shared-value' ),
			),
		),
	)
);
$modula_expected    = array(
	array(
		'feature' => 'modula-pro',
		'scope'   => 'base',
	),
	array(
		'feature' => 'modula-slider',
		'scope'   => 'extension',
	),
	array(
		'feature' => 'modula-video',
		'scope'   => 'extension',
	),
);
if ( ( $modula_memberships['shared-value'] ?? null ) !== $modula_expected ) {
	throw new RuntimeException( 'A value must retain base Pro and both extension memberships.' );
}
$modula_field = array(
	'feature' => 'modula-image-guardian',
	'scope'   => 'extension',
);
$modula_rule  = array(
	'field'  => $modula_field,
	'values' => $modula_memberships,
);
if ( array_merge( array( $modula_field ), $modula_expected ) !== Field_Requirements::for_requested_value( $modula_rule, 'shared-value' ) ) {
	throw new RuntimeException( 'A field requirement must not hide any requested-value requirement.' );
}
if ( array( $modula_field ) !== Field_Requirements::for_requested_value( $modula_rule, true ) || array( $modula_field ) !== Field_Requirements::for_requested_value( $modula_rule, 'other-value' ) ) {
	throw new RuntimeException( 'An unrelated scalar retains only its field requirement.' );
}
echo '{"passed":true,"checks":4}' . PHP_EOL;
