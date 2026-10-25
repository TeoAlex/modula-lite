/**
 * Seam: the Filters tab preview's current filter. The preview opens on the
 * Selected-by-default filter (or the first one when All is hidden).
 *
 * @package
 */

import {
	initialFiltersPreviewKey,
	parseFiltersPreviewKey,
} from './filtersPreviewSelection';

/**
 * @param {Object} [filters] Overrides for `filters.*`.
 * @return {Object} Grouped settings with three filter names.
 */
function settings(filters = {}) {
	return {
		filters: {
			filters: ['Beach', 'Mountains', 'City'],
			defaultActiveFilter: 'All',
			hideAllFilter: false,
			...filters,
		},
	};
}

describe('initialFiltersPreviewKey', () => {
	it('opens on All when All is the default', () => {
		expect(initialFiltersPreviewKey(settings())).toBe('all');
		expect(
			initialFiltersPreviewKey(settings({ defaultActiveFilter: '' }))
		).toBe('all');
	});

	it('opens on the Selected-by-default filter, matched without case', () => {
		expect(
			initialFiltersPreviewKey(
				settings({ defaultActiveFilter: 'mountains' })
			)
		).toBe('category:Mountains');
	});

	it('opens on the first filter when All is hidden and the default is All', () => {
		expect(
			initialFiltersPreviewKey(settings({ hideAllFilter: true }))
		).toBe('category:Beach');
	});

	it('keeps a default that is not in the list (no chip is current)', () => {
		expect(
			initialFiltersPreviewKey(settings({ defaultActiveFilter: 'Snow' }))
		).toBe('category:Snow');
	});
});

describe('parseFiltersPreviewKey', () => {
	it('reads All as no active filter', () => {
		expect(parseFiltersPreviewKey('all')).toEqual([]);
		expect(parseFiltersPreviewKey('')).toEqual([]);
	});

	it('splits a key at its first colon', () => {
		expect(parseFiltersPreviewKey('category:Kids: big')).toEqual([
			{ key: 'category', value: 'Kids: big' },
		]);
		expect(parseFiltersPreviewKey('category')).toEqual([
			{ key: 'category', value: '' },
		]);
	});
});
