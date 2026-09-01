/**
 * @jest-environment node
 */

import {
	LISTING_SORT_NEWEST,
	LISTING_SORT_OLDEST,
	LISTING_STATUS_ALL,
	applyListingSort,
	applyListingStatusFilter,
	clearListingSearch,
	getActiveListingSearch,
	getListingSortValue,
	getListingStatusValue,
	shouldShowListingSearchSummary,
} from './listingToolbarView';
import { DEFAULT_LISTING_VIEW } from './viewToListingQuery';

describe('listingToolbarView', () => {
	it('reads all statuses when no status filter is set', () => {
		expect(getListingStatusValue(DEFAULT_LISTING_VIEW)).toBe(
			LISTING_STATUS_ALL
		);
	});

	it('reads single status filter values', () => {
		expect(
			getListingStatusValue({
				...DEFAULT_LISTING_VIEW,
				filters: [
					{ field: 'status', operator: 'isAny', value: ['draft'] },
				],
			})
		).toBe('draft');
	});

	it('applies status filter to the view', () => {
		const next = applyListingStatusFilter(DEFAULT_LISTING_VIEW, 'trash');
		expect(next.filters).toEqual([
			{ field: 'status', operator: 'isAny', value: ['trash'] },
		]);
		expect(next.page).toBe(1);
	});

	it('clears status filter for all statuses', () => {
		const filtered = applyListingStatusFilter(
			DEFAULT_LISTING_VIEW,
			'publish'
		);
		const next = applyListingStatusFilter(filtered, LISTING_STATUS_ALL);
		expect(next.filters).toEqual([]);
	});

	it('defaults sort to newest first', () => {
		expect(getListingSortValue(DEFAULT_LISTING_VIEW)).toBe(
			LISTING_SORT_NEWEST
		);
	});

	it('applies oldest-first sort', () => {
		const next = applyListingSort(DEFAULT_LISTING_VIEW, LISTING_SORT_OLDEST);
		expect(next.sort).toEqual({ field: 'updated', direction: 'asc' });
	});

	it('applies newest-first sort', () => {
		const oldest = applyListingSort(
			DEFAULT_LISTING_VIEW,
			LISTING_SORT_OLDEST
		);
		const next = applyListingSort(oldest, LISTING_SORT_NEWEST);
		expect(next.sort).toEqual({ field: 'updated', direction: 'desc' });
	});

	it('detects active search and clears it', () => {
		const searching = { ...DEFAULT_LISTING_VIEW, search: ' 1975 ' };
		expect(getActiveListingSearch(searching)).toBe('1975');
		expect(shouldShowListingSearchSummary(searching)).toBe(true);
		expect(clearListingSearch(searching).search).toBe('');
	});
});
