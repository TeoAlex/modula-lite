/**
 * Seam: Video-type play-badge hub IA — show / colour / size on the Video
 * surface; icon + custom image nested; non-Video keeps the full Play badge drill.
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { evaluateWhen } from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';

/**
 * @param {object[]|undefined} sections
 * @param {(section: object) => boolean} pred
 * @return {object[]}
 */
function collectHubSections(sections, pred) {
	const out = [];
	if (!Array.isArray(sections)) {
		return out;
	}
	for (const section of sections) {
		if (pred(section)) {
			out.push(section);
		}
		if (Array.isArray(section?.items)) {
			out.push(...collectHubSections(section.items, pred));
		}
	}
	return out;
}

/**
 * @param {object} section
 * @param {Record<string, Record<string, unknown>>} values
 * @return {boolean}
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

const videoCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'video'
);

const PROMOTED = [
	'video.showVideoIcon',
	'video.videoIconColor',
	'video.playIconSize',
];
const NESTED = ['video.videoIconIcon', 'video.customVideoIcon'];
const FULL_PLAY_BADGE = [...PROMOTED, ...NESTED];

describe('Video-type play-badge surface IA', () => {
	const videoValues = {
		general: { type: 'video' },
		video: { showVideoIcon: true },
	};
	const gridValues = {
		general: { type: 'creative-gallery' },
		video: { showVideoIcon: true },
	};

	it('surfaces show, colour, and size as hub fields for Video type', () => {
		const fieldSections = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'field' &&
				typeof s.groupedPath === 'string' &&
				PROMOTED.includes(s.groupedPath)
		);

		for (const path of PROMOTED) {
			const matches = fieldSections.filter((s) => s.groupedPath === path);
			expect(matches.length).toBeGreaterThan(0);
			expect(
				matches.some((s) => sectionVisibleFor(s, videoValues))
			).toBe(true);
			expect(
				matches.every((s) => !sectionVisibleFor(s, gridValues))
			).toBe(true);
		}
	});

	it('keeps icon and custom image in a Video-only nested drill', () => {
		const drills = collectHubSections(
			videoCategory?.hubSections,
			(s) => s?.type === 'drill' && Array.isArray(s.groupedPaths)
		);

		const videoIconDrill = drills.find(
			(s) =>
				sectionVisibleFor(s, videoValues) &&
				NESTED.every((p) => s.groupedPaths.includes(p)) &&
				!PROMOTED.some((p) => s.groupedPaths.includes(p))
		);
		expect(videoIconDrill).toBeTruthy();
		expect(sectionVisibleFor(videoIconDrill, gridValues)).toBe(false);
	});

	it('keeps the full Play badge drill for non-Video gallery types', () => {
		const drills = collectHubSections(
			videoCategory?.hubSections,
			(s) => s?.type === 'drill' && Array.isArray(s.groupedPaths)
		);

		const fullDrill = drills.find(
			(s) =>
				sectionVisibleFor(s, gridValues) &&
				FULL_PLAY_BADGE.every((p) => s.groupedPaths.includes(p))
		);
		expect(fullDrill).toBeTruthy();
		expect(sectionVisibleFor(fullDrill, videoValues)).toBe(false);
	});
});
