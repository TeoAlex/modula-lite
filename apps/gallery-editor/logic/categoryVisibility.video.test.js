/**
 * Seam: gallery-editor category visibility — the Video category needs the
 * Video extension (`requiresExtension` in the editor structure).
 *
 * @jest-environment jsdom
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { isCategoryVisible } from './categoryVisibility';
import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';

const videoCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'video'
);

describe('Video category visibility', () => {
	const masonry = { general: { type: 'creative-gallery' } };

	afterEach(() => {
		if (typeof window !== 'undefined') {
			window.modulaSettingsEditor = {};
		}
	});

	it('declares the Video extension on the category', () => {
		expect(videoCategory?.requiresExtension).toBe('modula-video');
	});

	it('hides Video on Lite when the Video extension is not allowed', () => {
		patchModulaSettingsEditorConfig({
			isPro: false,
			extensionEntitlements: {},
		});
		expect(isCategoryVisible(videoCategory, masonry)).toBe(false);
	});

	it('shows Video when Pro has the Video extension available and enabled', () => {
		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-video': { available: true, enabled: true },
			},
		});
		expect(isCategoryVisible(videoCategory, masonry)).toBe(true);
	});

	it('hides Video when Pro does not have Video on the plan', () => {
		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-video': { available: false, enabled: false },
			},
		});
		expect(isCategoryVisible(videoCategory, masonry)).toBe(false);
	});

	it('hides Video for sliders even with the extension', () => {
		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-video': { available: true, enabled: true },
			},
		});
		expect(
			isCategoryVisible(videoCategory, { general: { type: 'slider' } })
		).toBe(false);
	});
});
