/**
 * Seam: Beta editor status-bar image count from preview catalog items.
 *
 * @jest-environment node
 */

import {
	buildPreviewStatusBarFacts,
	countPreviewStatusBarItems,
} from './buildPreviewStatusBarFacts';

describe('countPreviewStatusBarItems', () => {
	it('counts object rows in the editor catalog', () => {
		expect(
			countPreviewStatusBarItems([
				{ id: 1 },
				{ id: 2 },
				{ id: 3 },
				{ id: 4 },
			])
		).toBe(4);
	});

	it('returns 0 for empty or non-array catalogs', () => {
		expect(countPreviewStatusBarItems([])).toBe(0);
		expect(countPreviewStatusBarItems(null)).toBe(0);
		expect(countPreviewStatusBarItems(undefined)).toBe(0);
	});

	it('does not invent items for sparse invalid entries', () => {
		expect(
			countPreviewStatusBarItems([
				{ id: 1 },
				null,
				'nope',
				{ id: 2 },
			])
		).toBe(2);
	});
});

describe('buildPreviewStatusBarFacts', () => {
	it('leads with an image count that matches the catalog', () => {
		const facts = buildPreviewStatusBarFacts({
			items: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
			values: { general: { type: 'creative-gallery' }, layout: {} },
		});
		expect(facts[0]).toBe('4 images');
	});

	it('shows 0 images for an empty catalog', () => {
		const facts = buildPreviewStatusBarFacts({
			items: [],
			values: { general: { type: 'creative-gallery' }, layout: {} },
		});
		expect(facts[0]).toBe('0 images');
	});
});
