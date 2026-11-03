/**
 * Seam: play-icon settings in the Video category hub. The canvas nests icon,
 * custom image, colour and size under "Show the play icon" for every gallery
 * type, Video galleries included.
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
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

const videoHub = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'video'
)?.hubSections?.find((s) => s.id === 'hub');
const playIconDrill = videoHub?.items?.find((s) => s.id === 'play-icon');

const DEPENDENT_ON_SHOW = [
	'video.videoIconIcon',
	'video.customVideoIcon',
	'video.videoIconColor',
	'video.playIconSize',
];

describe('Video category play-icon settings', () => {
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

	it('nests the play-icon details under Show the play icon in the hub', () => {
		const showIndex = videoHub.items.findIndex(
			(s) => s.groupedPath === 'video.showVideoIcon'
		);
		expect(showIndex).toBeGreaterThanOrEqual(0);
		expect(videoHub.items[showIndex + 1]).toBe(playIconDrill);
		expect(playIconDrill.nestedUnder).toBe('video.showVideoIcon');
		expect(playIconDrill.groupedPaths).toEqual(DEPENDENT_ON_SHOW);
	});

	it('shows the play-icon details only while the icon is on', () => {
		expect(sectionVisibleFor(playIconDrill, videoShowOn)).toBe(true);
		expect(sectionVisibleFor(playIconDrill, gridShowOn)).toBe(true);
		expect(sectionVisibleFor(playIconDrill, videoShowOff)).toBe(false);
	});
});
