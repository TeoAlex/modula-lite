<?php
/** Structured blockers and remedies for known feature, package and dependency gaps. */
namespace Modula\V2\Abilities;

defined( 'ABSPATH' ) || exit;

final class Availability {
	public static function blockers( string $name ): array {
		$blockers = array();
		$snapshot = Feature_Snapshot::inspect();
		if ( Catalog::requires_compatible_pro( $name ) && 'absent' === $snapshot['pro_state'] ) {
			$blockers[] = self::blocker( 'needs_pro', Catalog::features( $name )[0] ?? 'modula-pro', 'view_upgrade_options', __( 'Compatible Pro is not active. Activate an owned package if you already have it, or inspect upgrade options. Absence of active Pro does not prove the product was never purchased.', 'modula-best-grid-gallery' ) );
		} elseif ( Catalog::requires_compatible_pro( $name ) && 'incompatible' === $snapshot['pro_state'] ) {
			$blockers[] = self::blocker( 'needs_pro_update', 'modula-pro', 'update_package', __( 'Update Modula Pro to a Compatible Pro release. This is not a paid upgrade recommendation.', 'modula-best-grid-gallery' ) );
		} elseif ( Catalog::requires_compatible_pro( $name ) && ! $snapshot['service_ready'] && Catalog::features( $name ) ) {
			$blockers[] = self::blocker( 'needs_service_update', Catalog::features( $name )[0], 'update_package', __( 'Installed Pro is missing a required service contract. Update the package; this is not a plan upgrade.', 'modula-best-grid-gallery' ) );
		}
		$extensions = (array) $snapshot['extensions'];
		foreach ( Catalog::features( $name ) as $feature ) {
			$row = $extensions[ $feature ] ?? null;
			if ( $snapshot['service_ready'] && ( ! is_array( $row ) || empty( $row['available'] ) ) ) {
				$blockers[] = self::blocker( 'needs_plan_upgrade', $feature, 'view_upgrade_options', __( 'The current stored plan does not include this feature.', 'modula-best-grid-gallery' ) );
			} elseif ( is_array( $row ) && ! empty( $row['available'] ) && empty( $row['enabled'] ) ) {
				$blockers[] = self::blocker( 'needs_enable', $feature, 'enable_included_extension', __( 'Enable this already included extension. No purchase is required.', 'modula-best-grid-gallery' ) );
			} elseif ( is_array( $row ) && ! empty( $row['available'] ) && ! empty( $row['enabled'] ) && empty( $row['service_ready'] ) ) {
				$blockers[] = self::blocker( 'needs_service_update', $feature, 'update_package', __( 'The enabled extension is missing a required service contract. Update the package.', 'modula-best-grid-gallery' ) );
			}
		}
		$dependency = Catalog::dependency( $name );
		if ( 'folders' === $dependency && ! Folders_Dependency::operation_available( $name ) ) {
			$blockers[] = self::blocker( 'dependency_unavailable', 'folders', 'configure_service', __( 'Restore the Folders library or complete its tables before using this operation.', 'modula-best-grid-gallery' ) );
		}
		return self::unique( $blockers );
	}

	private static function blocker( string $reason, string $feature, string $action, string $explanation ): array {
		return array(
			'reason'  => $reason,
			'feature' => $feature,
			'remedy'  => array(
				'action'      => $action,
				'explanation' => $explanation,
			),
		);
	}

	private static function unique( array $blockers ): array {
		$out  = array();
		$seen = array();
		foreach ( $blockers as $blocker ) {
			$key = $blocker['reason'] . ':' . $blocker['feature'];
			if ( isset( $seen[ $key ] ) ) {
				continue;
			}
			$seen[ $key ] = true;
			$out[]        = $blocker;
		}
		return $out;
	}
}
