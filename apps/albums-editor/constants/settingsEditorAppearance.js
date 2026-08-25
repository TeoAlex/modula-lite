/** @typedef {'light' | 'dark'} AlbumsEditorAppearance */

export const SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY =
	'modula-albums-editor-appearance';

/** Mirrors storage on `<html>` for pre-React takeover boot CSS. */
export const SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR =
	'data-modula-se-appearance';

export const APPEARANCE_LIGHT = /** @type {const} */ ('light');
export const APPEARANCE_DARK = /** @type {const} */ ('dark');

const VALID = new Set([APPEARANCE_LIGHT, APPEARANCE_DARK]);

/**
 * @param {AlbumsEditorAppearance} appearance
 */
export function syncDocumentAppearance(appearance) {
	if (typeof document === 'undefined' || !VALID.has(appearance)) {
		return;
	}
	document.documentElement.setAttribute(
		SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR,
		appearance
	);
}

/**
 * @returns {AlbumsEditorAppearance}
 */
export function readStoredAppearance() {
	if (typeof window === 'undefined') {
		return APPEARANCE_LIGHT;
	}
	try {
		const raw = window.localStorage?.getItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY
		);
		if (raw && VALID.has(/** @type {AlbumsEditorAppearance} */ (raw))) {
			return /** @type {AlbumsEditorAppearance} */ (raw);
		}
	} catch {
		// Private mode / blocked storage — fall back to default.
	}
	return APPEARANCE_LIGHT;
}

/**
 * @param {AlbumsEditorAppearance} appearance
 */
export function writeStoredAppearance(appearance) {
	if (typeof window === 'undefined' || !VALID.has(appearance)) {
		return;
	}
	try {
		window.localStorage?.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			appearance
		);
	} catch {
		// Ignore quota / privacy errors.
	}
	syncDocumentAppearance(appearance);
}

/**
 * @param {AlbumsEditorAppearance} appearance
 * @returns {AlbumsEditorAppearance}
 */
export function toggleAppearance(appearance) {
	return appearance === APPEARANCE_DARK ? APPEARANCE_LIGHT : APPEARANCE_DARK;
}
