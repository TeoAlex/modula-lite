/**
 * Seam: Lightbox → the Zoom box lists the zoom options the canvas draws,
 * starting with Kind. "Trigger on hover", which the canvas does not draw,
 * lives under More settings › Lightbox & Links while zoom is on (ticket 20).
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

const lightboxSections =
	SETTINGS_EDITOR_CATEGORIES.find((category) => category.name === 'lightbox')
		?.hubSections ?? [];
const zoomDrill = findHubSection(
	lightboxSections,
	(section) => section.type === 'drill' && section.summaryKind === 'zoom'
);
const linksDrill = findHubSection(
	lightboxSections,
	(section) => section.type === 'drill' && section.id === 'links'
);

describe('Lightbox zoom options', () => {
	it('starts the Zoom box with Kind, without schema headings', () => {
		expect(zoomDrill?.groupedPaths?.slice(0, 2)).toEqual([
			'zoom.zoomType',
			'zoom.zoomEffect',
		]);
		expect(
			zoomDrill.groupedPaths.filter((path) => /\.section/.test(path))
		).toEqual([]);
	});

	it('shows Trigger on hover in Lightbox & Links while zoom is on', () => {
		const entry = linksDrill?.items.find(
			(item) => item.groupedPath === 'zoom.zoomOnHover'
		);

		expect(entry?.visibleWhen).toEqual({
			path: 'zoom.enableZoom',
			truthy: true,
		});
	});
});
