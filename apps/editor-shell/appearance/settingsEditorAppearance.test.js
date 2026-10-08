/* @jest-environment jsdom */

/**
 * Seam: editor appearance preference vs resolved appearance.
 */

import {
	ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY,
	APPEARANCE_DARK,
	APPEARANCE_LIGHT,
	APPEARANCE_SYSTEM,
	readStoredAppearance,
	readStoredPreference,
	resolveEditorAppearance,
	SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR,
	SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
	syncResolvedDocumentAppearance,
	writeStoredPreference,
} from './settingsEditorAppearance';

describe('readStoredPreference', () => {
	beforeEach(() => {
		window.localStorage.removeItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY);
	});

	it('returns system when nothing is stored', () => {
		expect(readStoredPreference()).toBe(APPEARANCE_SYSTEM);
	});

	it('returns stored light as the preference', () => {
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			'light'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_LIGHT);
	});

	it('returns stored dark as the preference', () => {
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			'dark'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_DARK);
	});

	it('returns stored system as the preference', () => {
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			'system'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_SYSTEM);
	});

	it('returns system when the stored value is not a preference', () => {
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			'midnight'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_SYSTEM);
	});
});

describe('readStoredAppearance', () => {
	beforeEach(() => {
		window.localStorage.removeItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY);
	});

	it('still defaults to light when nothing is stored', () => {
		expect(readStoredAppearance()).toBe(APPEARANCE_LIGHT);
	});
});

describe('resolveEditorAppearance', () => {
	it('resolves system to the injected dark OS scheme', () => {
		expect(
			resolveEditorAppearance(APPEARANCE_SYSTEM, APPEARANCE_DARK)
		).toBe(APPEARANCE_DARK);
	});

	it('resolves system to the injected light OS scheme', () => {
		expect(
			resolveEditorAppearance(APPEARANCE_SYSTEM, APPEARANCE_LIGHT)
		).toBe(APPEARANCE_LIGHT);
	});

	it('keeps an explicit light preference when the OS is dark', () => {
		expect(resolveEditorAppearance(APPEARANCE_LIGHT, APPEARANCE_DARK)).toBe(
			APPEARANCE_LIGHT
		);
	});

	it('keeps an explicit dark preference when the OS is light', () => {
		expect(resolveEditorAppearance(APPEARANCE_DARK, APPEARANCE_LIGHT)).toBe(
			APPEARANCE_DARK
		);
	});

	it('resolves system to light when no OS scheme is injected and matchMedia is missing', () => {
		const previous = window.matchMedia;
		delete window.matchMedia;
		try {
			expect(resolveEditorAppearance(APPEARANCE_SYSTEM)).toBe(
				APPEARANCE_LIGHT
			);
		} finally {
			window.matchMedia = previous;
		}
	});
});

describe('syncResolvedDocumentAppearance', () => {
	beforeEach(() => {
		document.documentElement.removeAttribute(
			SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
		);
	});

	it('writes resolved dark, never system, when preference is system and OS is dark', () => {
		syncResolvedDocumentAppearance(APPEARANCE_SYSTEM, APPEARANCE_DARK);
		expect(
			document.documentElement.getAttribute(
				SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
			)
		).toBe(APPEARANCE_DARK);
	});

	it('writes resolved light when preference is light', () => {
		syncResolvedDocumentAppearance(APPEARANCE_LIGHT, APPEARANCE_DARK);
		expect(
			document.documentElement.getAttribute(
				SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
			)
		).toBe(APPEARANCE_LIGHT);
	});
});

describe('writeStoredPreference', () => {
	beforeEach(() => {
		window.localStorage.removeItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY);
		document.documentElement.removeAttribute(
			SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
		);
	});

	it('persists system so the next read is system', () => {
		writeStoredPreference(APPEARANCE_SYSTEM, APPEARANCE_DARK);
		expect(readStoredPreference()).toBe(APPEARANCE_SYSTEM);
	});

	it('paints resolved dark, never system, when storing system on a dark OS', () => {
		writeStoredPreference(APPEARANCE_SYSTEM, APPEARANCE_DARK);
		expect(
			document.documentElement.getAttribute(
				SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
			)
		).toBe(APPEARANCE_DARK);
	});
});

describe('legacy albums key migration', () => {
	beforeEach(() => {
		window.localStorage.removeItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY);
		window.localStorage.removeItem(
			ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY
		);
	});

	it('copies a stored albums preference into the empty shared key', () => {
		window.localStorage.setItem(
			ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY,
			'dark'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_DARK);
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBe(APPEARANCE_DARK);
	});

	it('copies a stored albums preference over an invalid shared key', () => {
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			'midnight'
		);
		window.localStorage.setItem(
			ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY,
			'light'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_LIGHT);
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBe(APPEARANCE_LIGHT);
	});

	it('keeps a valid shared preference', () => {
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			'light'
		);
		window.localStorage.setItem(
			ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY,
			'dark'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_LIGHT);
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBe(APPEARANCE_LIGHT);
	});

	it('ignores an albums value that is not light or dark', () => {
		window.localStorage.setItem(
			ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY,
			'midnight'
		);
		expect(readStoredPreference()).toBe(APPEARANCE_SYSTEM);
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBeNull();
	});

	it('writes only the shared key and leaves the albums key alone', () => {
		window.localStorage.setItem(
			ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY,
			'light'
		);
		writeStoredPreference(APPEARANCE_DARK, APPEARANCE_LIGHT);
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBe(APPEARANCE_DARK);
		expect(
			window.localStorage.getItem(
				ALBUMS_EDITOR_APPEARANCE_LEGACY_STORAGE_KEY
			)
		).toBe('light');
	});
});
