/**
 * Seam: play-icon settings in Layout → More settings → Video. The canvas nests
 * icon, custom image, colour and size under "Show the play icon" for every
 * gallery type, Video galleries included.
 *
 * @jest-environment jsdom
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { patchModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { evaluateWhen } from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';

/**
 * @param {Object}                                  section
 * @param {Record<string, Record<string, unknown>>} values
 * @return {boolean} True when the section's own rule and its children allow it.
 */
function sectionVisibleFor(section, values) {
	if (
		section.visibleWhen &&
		typeof section.visibleWhen === 'object' &&
		!evaluateWhen(section.visibleWhen, values)
	) {
		return false;
	}
	return shouldRenderHubSection(section, values);
}

const layoutCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'layout'
);
const videoSection = layoutCategory?.hubSections
	?.find((s) => s.id === 'more')
	?.items?.find((s) => s.id === 'video');
const playIconDrill = videoSection?.items?.find((s) => s.id === 'play-icon');

const DEPENDENT_ON_SHOW = [
	'video.videoIconIcon',
	'video.customVideoIcon',
	'video.videoIconColor',
	'video.playIconSize',
];

describe('Video section play-icon settings', () => {
	// The Video section needs the Video extension (videoSectionExtensionGate.test.js).
	beforeEach(() => {
		patchModulaSettingsEditorConfig({
			isPro: true,
			extensionEntitlements: {
				'modula-video': { available: true, enabled: true },
			},
		});
	});

	afterEach(() => {
		window.modulaSettingsEditor = {};
	});

	const videoShowOn = {
		general: { type: 'video' },
		video: { showVideoIcon: true },
	};
	const videoShowOff = {
		general: { type: 'video' },
		video: { showVideoIcon: false },
	};
	const gridShowOn = {
		general: { type: 'creative-gallery' },
		video: { showVideoIcon: true },
	};

	it('shows the Video section for Video and mixed galleries, not for sliders', () => {
		expect(videoSection).toBeTruthy();
		expect(sectionVisibleFor(videoSection, videoShowOn)).toBe(true);
		expect(sectionVisibleFor(videoSection, gridShowOn)).toBe(true);
		expect(
			sectionVisibleFor(videoSection, { general: { type: 'slider' } })
		).toBe(false);
	});

	it('nests the play-icon details under Show the play icon', () => {
		const showIndex = videoSection.items.findIndex(
			(s) => s.groupedPath === 'video.showVideoIcon'
		);
		expect(showIndex).toBeGreaterThanOrEqual(0);
		expect(videoSection.items[showIndex + 1]).toBe(playIconDrill);
		expect(playIconDrill.nestedUnder).toBe('video.showVideoIcon');
		expect(playIconDrill.groupedPaths).toEqual(DEPENDENT_ON_SHOW);
	});

	it('shows the play-icon details only while the icon is on', () => {
		expect(sectionVisibleFor(playIconDrill, videoShowOn)).toBe(true);
		expect(sectionVisibleFor(playIconDrill, gridShowOn)).toBe(true);
		expect(sectionVisibleFor(playIconDrill, videoShowOff)).toBe(false);
	});

	it('lists every play-icon setting in the section paths the drill-down panel opens', () => {
		for (const path of ['video.showVideoIcon', ...DEPENDENT_ON_SHOW]) {
			expect(videoSection.groupedPaths).toContain(path);
		}
	});
});
