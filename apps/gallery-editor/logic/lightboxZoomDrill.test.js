/**
 * Seam: Lightbox → Lightbox zoom → Zoom options drill lists every zoom
 * option the gallery owner can change, including "Trigger on hover".
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';

/**
 * @param {object[]|undefined}           sections
 * @param {(section: object) => boolean} pred
 * @return {object|undefined}
 */
function findHubSection(sections, pred) {
	if (!Array.isArray(sections)) {
		return undefined;
	}
	for (const section of sections) {
		if (pred(section)) {
			return section;
		}
		const nested = findHubSection(section?.items, pred);
		if (nested) {
			return nested;
		}
	}
	return undefined;
}

const zoomDrill = findHubSection(
	SETTINGS_EDITOR_CATEGORIES.flatMap(
		(category) => category.hubSections ?? []
	),
	(section) => section.type === 'drill' && section.summaryKind === 'zoom'
);

describe('Lightbox zoom options drill', () => {
	it('lists Trigger on hover first in the Style section', () => {
		expect(zoomDrill?.groupedPaths?.slice(0, 3)).toEqual([
			'zoom.sectionStyle',
			'zoom.zoomOnHover',
			'zoom.zoomType',
		]);
	});
});
