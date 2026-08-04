/**
 * Content Galleries extension entitlement (settings editor Add New + modal).
 */

import { resolveProGateLock } from './proGateLock';

export const EXT_CONTENT_GALLERIES = 'modula-content-galleries';

/**
 * @param {{ isPro?: boolean, extensionEntitlements?: Record<string, { available?: boolean, enabled?: boolean }> }} editor
 * @return {boolean}
 */
export function isContentGalleriesEntitled(editor) {
	return resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: EXT_CONTENT_GALLERIES },
		editor
	).allowed;
}
