/**
 * Seam: Video max-height lives in Layout next to width (Video type only);
 * not on the Video hub.
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { evaluateWhen, isFieldVisible } from './fieldVisibility';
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

/**
 * @param {Object} drill
 * @return {string[]}
 */
function drillPaths(drill) {
	const prepend = Array.isArray(drill?.prependGroupedPaths)
		? drill.prependGroupedPaths
		: [];
	const paths = Array.isArray(drill?.groupedPaths) ? drill.groupedPaths : [];
	return [...prepend, ...paths];
}

const layoutCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'layout'
);
const videoCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'video'
);

describe('Video max-height editor surface', () => {
	const videoValues = { general: { type: 'video' } };
	const gridValues = { general: { type: 'creative-gallery' } };

	it('lists video.maxHeight in the Layout Gallery layout drill with width', () => {
		const drills = collectHubSections(
			layoutCategory?.hubSections,
			(s) =>
				s?.type === 'drill' &&
				drillPaths(s).includes('general.width') &&
				sectionVisibleFor(s, videoValues)
		);

		expect(drills.length).toBeGreaterThan(0);

		const withMaxHeight = drills.find((s) =>
			drillPaths(s).includes('video.maxHeight')
		);
		expect(withMaxHeight).toBeTruthy();

		const paths = drillPaths(withMaxHeight);
		const widthIdx = paths.indexOf('general.width');
		const alignIdx = paths.indexOf('general.alignment');
		const maxIdx = paths.indexOf('video.maxHeight');
		expect(widthIdx).toBeGreaterThanOrEqual(0);
		expect(alignIdx).toBeGreaterThanOrEqual(0);
		expect(maxIdx).toBeGreaterThanOrEqual(0);
		expect(Math.abs(maxIdx - widthIdx)).toBeLessThanOrEqual(2);
		expect(maxIdx).toBeGreaterThan(alignIdx);
		expect(Math.abs(alignIdx - widthIdx)).toBe(1);
	});

	it('hides video.maxHeight for non-Video gallery types', () => {
		const hit = getEnrichedFieldByGroupedPath('video.maxHeight');
		expect(hit?.field).toBeTruthy();
		expect(isFieldVisible(hit.field, videoValues)).toBe(true);
		expect(isFieldVisible(hit.field, gridValues)).toBe(false);
	});

	it('removes video.maxHeight from the Video hub', () => {
		const fields = collectHubSections(
			videoCategory?.hubSections,
			(s) => s?.type === 'field' && s?.groupedPath === 'video.maxHeight'
		);
		expect(fields).toHaveLength(0);

		const drills = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'drill' && drillPaths(s).includes('video.maxHeight')
		);
		expect(drills).toHaveLength(0);
	});
});
