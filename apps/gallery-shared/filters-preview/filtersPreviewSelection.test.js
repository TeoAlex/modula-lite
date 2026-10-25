/**
 * Seam: the Filters tab preview's current filter. The preview opens on the
 * Selected-by-default filter (or the first one when All is hidden), and the
 * items it shows are the visitor's matches for the current filter.
 *
 * @package
 */

import {
	filtersPreviewItems,
	initialFiltersPreviewKey,
	isListedFiltersPreviewKey,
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

const items = [
	{ id: 1, filters: 'Beach,City' },
	{ id: 2, filters: 'Mountains' },
	{ id: 3, filters: '' },
	{ id: 4, filters: ['Beach'] },
];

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

describe('isListedFiltersPreviewKey', () => {
	it('lists All and every filter in the list', () => {
		expect(isListedFiltersPreviewKey(settings(), 'all')).toBe(true);
		expect(isListedFiltersPreviewKey(settings(), 'category:City')).toBe(
			true
		);
	});

	it('does not list a filter that left the list', () => {
		expect(
			isListedFiltersPreviewKey(
				settings({ filters: ['Beach', 'City'] }),
				'category:Mountains'
			)
		).toBe(false);
	});
});

describe('filtersPreviewItems', () => {
	it('shows every item on All', () => {
		expect(filtersPreviewItems(items, 'all')).toBe(items);
	});

	it('shows only the items that carry the current filter', () => {
		expect(
			filtersPreviewItems(items, 'category:Beach').map((item) => item.id)
		).toEqual([1, 4]);
		expect(
			filtersPreviewItems(items, 'category:Mountains').map(
				(item) => item.id
			)
		).toEqual([2]);
	});

	it('shows nothing for a filter no item carries', () => {
		expect(filtersPreviewItems(items, 'category:Snow')).toEqual([]);
	});

	it('reads a missing list as no items', () => {
		expect(filtersPreviewItems(undefined, 'category:Beach')).toEqual([]);
	});
});
