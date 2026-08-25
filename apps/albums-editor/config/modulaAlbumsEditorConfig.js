/**
 * Runtime object from PHP (`wp_localize_script` → `window.modulaAlbumsEditor`).
 * Use {@link getModulaAlbumsEditorConfig} from modules, hooks, or patches (no direct `window` reads).
 */

/**
 * @return {Record<string, unknown>} Same reference as `window.modulaAlbumsEditor` when set; otherwise `{}`. On SSR (`window` missing), `{}`.
 */
export function getModulaAlbumsEditorConfig() {
	if (typeof window === 'undefined') {
		return {};
	}
	return window.modulaAlbumsEditor || {};
}

/**
 * Patch localized bootstrap config (single write path for runtime updates).
 *
 * @param {Record<string, unknown>} partial
 * @returns {Record<string, unknown>}
 */
export function patchModulaAlbumsEditorConfig(partial) {
	if (typeof window === 'undefined') {
		return {};
	}
	const current = getModulaAlbumsEditorConfig();
	window.modulaAlbumsEditor = {
		...current,
		...partial,
	};
	return window.modulaAlbumsEditor;
}
