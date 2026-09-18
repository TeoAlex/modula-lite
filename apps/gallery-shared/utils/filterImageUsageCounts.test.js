/**
 * Seam: visitor filter-bar usage counts — full catalog, not the hydrated page slice.
 *
 * @package
 */

import {
	buildFilterImageUsageCounts,
	countFilterableGalleryImages,
	resolveFilterBarUsageCounts,
} from './filterImageUsageCounts';

describe('resolveFilterBarUsageCounts', () => {
	it('prefers bootstrap catalog usage counts over the first-page item slice', () => {
		const firstPage = [
			{ id: 1, filters: 'hello world' },
			{ id: 2, filters: 'hello world' },
			{ id: 3, filters: '' },
		];
		const catalogUsageCounts = {
			'hello world': 40,
			landscape: 12,
		};

		const resolved = resolveFilterBarUsageCounts({
			items: firstPage,
			catalogUsageCounts,
			catalogFilterableCount: 326,
		});

		expect(resolved.allCount).toBe(326);
		expect(resolved.filterCounts.get('hello world')).toBe(40);
		expect(resolved.filterCounts.get('landscape')).toBe(12);
		// Page-local derivation would be wrong for this gallery.
		expect(buildFilterImageUsageCounts(firstPage).get('hello world')).toBe(
			2
		);
		expect(countFilterableGalleryImages(firstPage)).toBe(3);
	});

	it('falls back to counting the provided items when catalog counts are absent', () => {
		const items = [
			{ id: 1, filters: 'a' },
			{ id: 2, filters: 'a,b' },
			{ id: 3, filters: 'b' },
		];

		const resolved = resolveFilterBarUsageCounts({ items });

		expect(resolved.allCount).toBe(3);
		expect(resolved.filterCounts.get('a')).toBe(2);
		expect(resolved.filterCounts.get('b')).toBe(2);
	});
});
