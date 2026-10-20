/**
 * Seam: the Video section (Layout → More settings) needs the Video extension,
 * as the Video category did before the canvas regrouping.
 *
 * @jest-environment jsdom
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { shouldRenderHubSection } from './hubSectionVisibility';

const videoSection = SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === 'layout')
	?.hubSections?.find((s) => s.id === 'more')
	?.items?.find((s) => s.id === 'video');

describe('Video section extension gate', () => {
	const masonry = { general: { type: 'creative-gallery' } };

	afterEach(() => {
		if (typeof window !== 'undefined') {
			window.modulaSettingsEditor = {};
		}
	});

	it('hides the Video section on Lite', () => {
		patchModulaSettingsEditorConfig({
			isPro: false,
			extensionEntitlements: {},
		});
		expect(shouldRenderHubSection(videoSection, masonry)).toBe(false);
	});

	it('shows the Video section when Pro has the Video extension available and enabled', () => {
		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-video': { available: true, enabled: true },
			},
		});
		expect(shouldRenderHubSection(videoSection, masonry)).toBe(true);
	});

	it('hides the Video section when Pro does not have Video on the plan', () => {
		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-video': { available: false, enabled: false },
			},
		});
		expect(shouldRenderHubSection(videoSection, masonry)).toBe(false);
	});
});
