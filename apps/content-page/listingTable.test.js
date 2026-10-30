/**
 * Seam: content table copy and column filter options.
 *
 * @jest-environment node
 */

import {
	getListingEmptyMessage,
	getListingRowNoun,
	getListingStatusFilterOptions,
	getListingStatusLabel,
	getListingTypeFilterOptions,
} from './listingTable';

describe('getListingTypeFilterOptions', () => {
	it('lists the types present with their counts', () => {
		expect(
			getListingTypeFilterOptions(
				[
					{ key: 'gallery:grid', label: 'Masonry', count: 4 },
					{ key: 'album:grid', label: 'Grid', count: 1 },
				],
				[]
			)
		).toEqual([
			{ value: 'gallery:grid', label: 'Masonry', count: 4 },
			{ value: 'album:grid', label: 'Grid', count: 1 },
		]);
	});

	it('keeps a checked type that is no longer present so it can be unchecked', () => {
		expect(
			getListingTypeFilterOptions(
				[{ key: 'gallery:grid', label: 'Masonry', count: 4 }],
				['gallery:slider']
			)
		).toEqual([
			{ value: 'gallery:grid', label: 'Masonry', count: 4 },
			{ value: 'gallery:slider', label: 'slider' },
		]);
	});

	it('skips types without a key and reads no types as none', () => {
		expect(
			getListingTypeFilterOptions([{ key: '', label: 'None' }], [])
		).toEqual([]);
		expect(getListingTypeFilterOptions(undefined, [])).toEqual([]);
	});
});

describe('status labels and options', () => {
	it('offers Published, Draft and Private in the Status column filter', () => {
		expect(getListingStatusFilterOptions()).toEqual([
			{ value: 'publish', label: 'Published' },
			{ value: 'draft', label: 'Draft' },
			{ value: 'private', label: 'Private' },
		]);
	});

	it('shows an unknown status as stored', () => {
		expect(getListingStatusLabel('future')).toBe('Scheduled');
		expect(getListingStatusLabel('inherit')).toBe('inherit');
	});
});

describe('getListingRowNoun', () => {
	it('names the rows of the section', () => {
		expect(getListingRowNoun('albums', true)(2)).toBe('albums');
		expect(getListingRowNoun('all', true)(1)).toBe('item');
		expect(getListingRowNoun('all', false)(2)).toBe('galleries');
		expect(getListingRowNoun('proofing', true)(1)).toBe('gallery');
	});
});

describe('getListingEmptyMessage', () => {
	it('names the search, the empty trash, or the empty view', () => {
		expect(
			getListingEmptyMessage({
				segment: 'trash',
				search: 'City',
				noun: 'galleries',
			})
		).toBe('No galleries match “City”');
		expect(
			getListingEmptyMessage({
				segment: 'trash',
				search: '',
				noun: 'items',
			})
		).toBe('Trash is empty');
		expect(
			getListingEmptyMessage({
				segment: 'draft',
				search: '',
				noun: 'albums',
			})
		).toBe('No albums here');
	});
});
