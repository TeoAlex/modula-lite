/**
 * Instagram extension entitlement (settings editor Add New + modal).
 */

import { resolveProGateLock } from './proGateLock';

export const EXT_INSTAGRAM = 'modula-instagram';

/**
 * @param {{ isPro?: boolean, extensionEntitlements?: Record<string, { available?: boolean, enabled?: boolean }> }} editor
 * @return {boolean}
 */
export function isInstagramEntitled(editor) {
	return resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: EXT_INSTAGRAM },
		editor
	).allowed;
}
