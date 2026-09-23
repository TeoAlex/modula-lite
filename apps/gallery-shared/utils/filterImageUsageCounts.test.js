/**
 * Seam: visitor filter-bar usage counts — full catalog, not the hydrated page slice.
 *
 * @package
 */

import {
	buildFilterImageUsageCounts,
	countFilterableGalleryImages,
	formatFilterCountToken,
	formatFilterLabelWithCount,
	resolveFilterBarUsageCounts,
} from './filterImageUsageCounts';

describe('formatFilterLabelWithCount', () => {
	it('wraps the usage count in parentheses when counts are shown', () => {
		expect(formatFilterLabelWithCount('All', 48, true)).toBe('All (48)');
		expect(formatFilterLabelWithCount('Nature', 12, true)).toBe(
			'Nature (12)'
		);
	});

	it('omits the count when showCount is off', () => {
		expect(formatFilterLabelWithCount('All', 48, false)).toBe('All');
		expect(formatFilterLabelWithCount('Nature', 12, false)).toBe('Nature');
	});
});

describe('formatFilterCountToken', () => {
	it('wraps the number in parentheses', () => {
		expect(formatFilterCountToken(48)).toBe('(48)');
		expect(formatFilterCountToken(0)).toBe('(0)');
	});
});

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
