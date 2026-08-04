/**
 * Video extension entitlement (settings editor Add New + import modal).
 */

import { resolveProGateLock } from './proGateLock';

export const EXT_VIDEO = 'modula-video';

/**
 * @param {{ isPro?: boolean, extensionEntitlements?: Record<string, { available?: boolean, enabled?: boolean }> }} editor
 * @return {boolean}
 */
export function isVideoEntitled(editor) {
	return resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: EXT_VIDEO },
		editor
	).allowed;
}
