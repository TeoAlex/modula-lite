<?php
/**
 * Classic gallery editor: non-destructive gallery items save policy.
 *
 * Blank, invalid, or accidental-empty `modula-images` payloads must not
 * replace a non-empty stored gallery items list.
 *
 * @package Modula
 */

defined( 'ABSPATH' ) || exit;

/**
 * Resolve whether a classic gallery save should replace stored gallery items.
 *
 * @param mixed $raw_payload     Raw `modula-images` POST value (string after unslash).
 * @param mixed $existing_images Current `modula-images` meta (array or empty).
 * @return array|null Decoded list to write, or null to skip the images meta write.
 */
function modula_resolve_classic_images_save( $raw_payload, $existing_images ) {
	if ( ! is_string( $raw_payload ) || '' === trim( $raw_payload ) ) {
		return null;
	}

	// Caller is expected to pass wp_unslash()'d input (classic save_meta_boxes).
	$decoded = json_decode( $raw_payload, true );
	if ( ! is_array( $decoded ) ) {
		return null;
	}

	$existing_nonempty = is_array( $existing_images ) && count( $existing_images ) > 0;

	/*
	 * Fail-safe: empty array over a non-empty gallery is treated as accidental
	 * (legacy dual field / bad submit), not an intentional clear.
	 */
	if ( 0 === count( $decoded ) && $existing_nonempty ) {
		return null;
	}

	return $decoded;
}
