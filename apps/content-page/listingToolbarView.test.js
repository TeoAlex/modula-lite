/**
 * Seam: listing view rules behind the toolbar and column filters.
 *
 * @jest-environment node
 */

import { DEFAULT_LISTING_VIEW } from './viewToListingQuery';
import {
	LISTING_LIVE_STATUSES,
	LISTING_SORT_AZ,
	LISTING_SORT_NEWEST,
	LISTING_SORT_OLDEST,
	applyListingSegment,
	applyListingSort,
	applyListingStatusFilter,
	applyListingTypeFilter,
	clearListingSearch,
	getActiveListingSearch,
	getListingColumnFilters,
	getListingSegment,
	getListingSortValue,
	getListingViewStatuses,
	isListingStatusFilterAvailable,
} from './listingToolbarView';

describe('status segments', () => {
	it('defaults to All', () => {
		expect(getListingSegment(DEFAULT_LISTING_VIEW)).toBe('all');
		expect(getListingSegment({})).toBe('all');
		expect(getListingSegment({ segment: 'private' })).toBe('all');
	});

	it('choosing a segment goes to page 1 and clears the Status filter, keeping Type', () => {
		const next = applyListingSegment(
			{
				...DEFAULT_LISTING_VIEW,
				page: 3,
				columnFilters: { type: ['gallery:grid'], status: ['draft'] },
			},
			'trash'
		);
		expect(next.segment).toBe('trash');
		expect(next.page).toBe(1);
		expect(next.columnFilters).toEqual({
			type: ['gallery:grid'],
			status: [],
		});
	});

	it('lists every live status on All and one status elsewhere', () => {
		expect(getListingViewStatuses(DEFAULT_LISTING_VIEW)).toEqual(
			LISTING_LIVE_STATUSES
		);
		expect(getListingViewStatuses({ segment: 'draft' })).toEqual(['draft']);
		expect(getListingViewStatuses({ segment: 'trash' })).toEqual(['trash']);
	});
});

describe('column filters', () => {
	it('offers the Status filter only on All', () => {
		expect(isListingStatusFilterAvailable({ segment: 'all' })).toBe(true);
		expect(isListingStatusFilterAvailable({ segment: 'publish' })).toBe(
			false
		);
		expect(isListingStatusFilterAvailable({ segment: 'trash' })).toBe(
			false
		);
	});

	it('narrows All to the checked statuses', () => {
		const next = applyListingStatusFilter(
			{ ...DEFAULT_LISTING_VIEW, page: 2 },
			['private', 'publish', 'trash']
		);
		expect(next.page).toBe(1);
		expect(getListingColumnFilters(next).status).toEqual([
			'private',
			'publish',
		]);
		expect(getListingViewStatuses(next)).toEqual(['private', 'publish']);
	});

	it('reads no Status filter outside All', () => {
		expect(
			getListingColumnFilters({
				segment: 'draft',
				columnFilters: { status: ['private'] },
			}).status
		).toEqual([]);
	});

	it('sets and clears the Type filter on page 1', () => {
		const filtered = applyListingTypeFilter(
			{ ...DEFAULT_LISTING_VIEW, page: 5 },
			['gallery:grid', '', 'gallery:grid', 'album:grid']
		);
		expect(filtered.page).toBe(1);
		expect(getListingColumnFilters(filtered).type).toEqual([
			'gallery:grid',
			'album:grid',
		]);
		expect(
			getListingColumnFilters(applyListingTypeFilter(filtered, [])).type
		).toEqual([]);
	});

	it('reads malformed column filters as empty', () => {
		expect(getListingColumnFilters({ columnFilters: 'x' })).toEqual({
			type: [],
			status: [],
		});
		expect(
			getListingColumnFilters({ columnFilters: { type: 'gallery:grid' } })
		).toEqual({ type: [], status: [] });
	});
});

describe('sort', () => {
	it('reads the three menu values from the view sort', () => {
		expect(getListingSortValue(DEFAULT_LISTING_VIEW)).toBe(
			LISTING_SORT_NEWEST
		);
		expect(
			getListingSortValue({
				sort: { field: 'updated', direction: 'asc' },
			})
		).toBe(LISTING_SORT_OLDEST);
		expect(
			getListingSortValue({ sort: { field: 'title', direction: 'asc' } })
		).toBe(LISTING_SORT_AZ);
		expect(
			getListingSortValue({
				sort: { field: 'gallery', direction: 'desc' },
			})
		).toBe(LISTING_SORT_AZ);
	});

	it('stores each menu value as a sort on page 1', () => {
		const view = { ...DEFAULT_LISTING_VIEW, page: 4 };
		expect(applyListingSort(view, LISTING_SORT_AZ)).toMatchObject({
			page: 1,
			sort: { field: 'title', direction: 'asc' },
		});
		expect(applyListingSort(view, LISTING_SORT_OLDEST).sort).toEqual({
			field: 'updated',
			direction: 'asc',
		});
		expect(applyListingSort(view, 'items').sort).toEqual({
			field: 'updated',
			direction: 'desc',
		});
	});
});

describe('search', () => {
	it('reads the trimmed search and clears it on page 1', () => {
		const view = { ...DEFAULT_LISTING_VIEW, page: 2, search: '  City ' };
		expect(getActiveListingSearch(view)).toBe('City');
		expect(clearListingSearch(view)).toMatchObject({
			page: 1,
			search: '',
		});
	});
});
