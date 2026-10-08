/**
 * Seam: Video-type play-icon hub IA — flat show / colour / size / icon /
 * custom on the Video surface when show is on; non-Video keeps a Play icon drill.
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { evaluateWhen } from './fieldVisibility';
import { shouldRenderHubSection } from './hubSectionVisibility';

/**
 * @param {object[]|undefined}           sections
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
 * @param {Object}                                  section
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

const SURFACE_WHEN_SHOW_ON = [
	'video.showVideoIcon',
	'video.videoIconColor',
	'video.playIconSize',
	'video.videoIconIcon',
	'video.customVideoIcon',
];
const DEPENDENT_ON_SHOW = [
	'video.videoIconColor',
	'video.playIconSize',
	'video.videoIconIcon',
	'video.customVideoIcon',
];
const FULL_PLAY_ICON = [...SURFACE_WHEN_SHOW_ON];

describe('Video-type play-icon surface IA', () => {
	const videoShowOn = {
		general: { type: 'video' },
		video: { showVideoIcon: true },
	};
	const videoShowOff = {
		general: { type: 'video' },
		video: { showVideoIcon: false },
	};
	const gridValues = {
		general: { type: 'creative-gallery' },
		video: { showVideoIcon: true },
	};

	it('surfaces show, colour, size, icon, and custom image as hub fields for Video type', () => {
		const fieldSections = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'field' &&
				typeof s.groupedPath === 'string' &&
				SURFACE_WHEN_SHOW_ON.includes(s.groupedPath)
		);

		for (const path of SURFACE_WHEN_SHOW_ON) {
			const matches = fieldSections.filter((s) => s.groupedPath === path);
			expect(matches.length).toBeGreaterThan(0);
			expect(matches.some((s) => sectionVisibleFor(s, videoShowOn))).toBe(
				true
			);
			expect(
				matches.every((s) => !sectionVisibleFor(s, gridValues))
			).toBe(true);
		}
	});

	it('hides colour, size, icon, and custom on the Video hub when show is off', () => {
		const fieldSections = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'field' &&
				typeof s.groupedPath === 'string' &&
				DEPENDENT_ON_SHOW.includes(s.groupedPath)
		);

		for (const path of DEPENDENT_ON_SHOW) {
			const matches = fieldSections.filter((s) => s.groupedPath === path);
			expect(matches.length).toBeGreaterThan(0);
			expect(
				matches.every((s) => !sectionVisibleFor(s, videoShowOff))
			).toBe(true);
		}

		const showField = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'field' && s.groupedPath === 'video.showVideoIcon'
		);
		expect(showField.some((s) => sectionVisibleFor(s, videoShowOff))).toBe(
			true
		);
	});

	it('does not nest a play-icon drill for Video type', () => {
		const drills = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'drill' &&
				Array.isArray(s.groupedPaths) &&
				s.groupedPaths.some((p) => String(p).startsWith('video.')) &&
				(s.label === 'Play icon' || s.summaryKind === 'playIcon')
		);

		expect(drills.every((s) => !sectionVisibleFor(s, videoShowOn))).toBe(
			true
		);
	});

	it('keeps a Play icon drill for non-Video gallery types', () => {
		const drills = collectHubSections(
			videoCategory?.hubSections,
			(s) => s?.type === 'drill' && Array.isArray(s.groupedPaths)
		);

		const fullDrill = drills.find(
			(s) =>
				sectionVisibleFor(s, gridValues) &&
				FULL_PLAY_ICON.every((p) => s.groupedPaths.includes(p))
		);
		expect(fullDrill).toBeTruthy();
		expect(fullDrill.label).toBe('Play icon');
		expect(sectionVisibleFor(fullDrill, videoShowOn)).toBe(false);
	});
});
