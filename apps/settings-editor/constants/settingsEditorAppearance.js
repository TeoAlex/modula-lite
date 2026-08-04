/** @typedef {'light' | 'dark'} SettingsEditorAppearance */

export const SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY =
	'modula-settings-editor-appearance';

export const APPEARANCE_LIGHT = /** @type {const} */ ('light');
export const APPEARANCE_DARK = /** @type {const} */ ('dark');

const VALID = new Set([APPEARANCE_LIGHT, APPEARANCE_DARK]);

/**
 * @returns {SettingsEditorAppearance}
 */
export function readStoredAppearance() {
	if (typeof window === 'undefined') {
		return APPEARANCE_LIGHT;
	}
	try {
		const raw = window.localStorage?.getItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY
		);
		if (raw && VALID.has(/** @type {SettingsEditorAppearance} */ (raw))) {
			return /** @type {SettingsEditorAppearance} */ (raw);
		}
	} catch {
		// Private mode / blocked storage — fall back to default.
	}
	return APPEARANCE_LIGHT;
}

/**
 * @param {SettingsEditorAppearance} appearance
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
}

/**
 * @param {SettingsEditorAppearance} appearance
 * @returns {SettingsEditorAppearance}
 */
export function toggleAppearance(appearance) {
	return appearance === APPEARANCE_DARK ? APPEARANCE_LIGHT : APPEARANCE_DARK;
}
