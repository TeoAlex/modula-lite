/**
 * Seam: gallery-editor category visibility — Video hub needs the Video extension.
 *
 * @jest-environment jsdom
 */

import { isCategoryVisible } from './categoryVisibility';
import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';

describe('Video category visibility', () => {
	const videoCategory = {
		name: 'video',
		visibleWhen: {
			all: [
				{ path: 'general.type', neq: 'story' },
				{ path: 'general.type', neq: 'showcase' },
				{ path: 'general.type', neq: 'slider' },
				{ path: 'general.type', neq: 'template' },
			],
		},
	};

	const masonry = { general: { type: 'creative-gallery' } };

	afterEach(() => {
		if (typeof window !== 'undefined') {
			window.modulaSettingsEditor = {};
		}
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
});
