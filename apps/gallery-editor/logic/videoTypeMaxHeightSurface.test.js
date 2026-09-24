/**
 * Seam: Video-type hub exposes max-height only when type is video.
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

describe('Video max-height editor surface', () => {
	it('embeds video.maxHeight on the Video hub only when type is video', () => {
		const fields = collectHubSections(
			videoCategory?.hubSections,
			(s) =>
				s?.type === 'field' && s?.groupedPath === 'video.maxHeight'
		);
		expect(fields).toHaveLength(1);
		expect(fields[0].fieldPresentation).toBe('embedded');

		const videoValues = { general: { type: 'video' } };
		const gridValues = { general: { type: 'creative-gallery' } };

		expect(sectionVisibleFor(fields[0], videoValues)).toBe(true);
		expect(sectionVisibleFor(fields[0], gridValues)).toBe(false);
	});
});
