/**
 * @jest-environment node
 */

import {
	LISTING_SORT_NEWEST,
	LISTING_SORT_OLDEST,
	LISTING_STATUS_ALL,
	LISTING_STATUS_FILTER_VALUES,
	applyListingSort,
	applyListingStatusFilter,
	clearListingSearch,
	getActiveListingSearch,
	getListingSortValue,
	getListingStatusTriggerLabel,
	getListingStatusValue,
	isListingOnlyShowFilterActive,
	isListingTrashFilterActive,
	getListingOnlyShowFields,
	sanitizeListingOnlyShowFilters,
	setListingOnlyShowFilter,
	shouldShowListingSearchSummary,
	toggleListingTrashFilter,
} from './listingToolbarView';
import { DEFAULT_LISTING_VIEW } from './viewToListingQuery';

describe('listingToolbarView', () => {
	it('reads trash filter active only for SHOW In the trash', () => {
		expect(isListingTrashFilterActive(DEFAULT_LISTING_VIEW)).toBe(false);
		expect(
			isListingTrashFilterActive(
				applyListingStatusFilter(DEFAULT_LISTING_VIEW, 'draft')
			)
		).toBe(false);
		expect(
			isListingTrashFilterActive(
				applyListingStatusFilter(DEFAULT_LISTING_VIEW, 'trash')
			)
		).toBe(true);
	});

	it('toggles the Trash filter control between In the trash and Published', () => {
		const intoTrash = toggleListingTrashFilter(DEFAULT_LISTING_VIEW);
		expect(getListingStatusValue(intoTrash)).toBe('trash');
		expect(intoTrash.page).toBe(1);

		const backToPublished = toggleListingTrashFilter(intoTrash);
		expect(getListingStatusValue(backToPublished)).toBe('publish');
	});

	it('keeps Only show filters when toggling the Trash filter control', () => {
		const withAlbums = setListingOnlyShowFilter(
			DEFAULT_LISTING_VIEW,
			'rowType',
			true
		);
		const intoTrash = toggleListingTrashFilter(withAlbums);
		expect(intoTrash.filters).toEqual([
			{ field: 'rowType', operator: 'is', value: 'album' },
			{ field: 'status', operator: 'isAny', value: ['trash'] },
		]);

		const backToPublished = toggleListingTrashFilter(intoTrash);
		expect(backToPublished.filters).toEqual([
			{ field: 'rowType', operator: 'is', value: 'album' },
			{ field: 'status', operator: 'isAny', value: ['publish'] },
		]);
	});

	it('defaults SHOW to Published when no status filter is set', () => {
		expect(
			getListingStatusValue({ ...DEFAULT_LISTING_VIEW, filters: [] })
		).toBe('publish');
	});

	it('defaults SHOW to Published on the default listing view', () => {
		expect(getListingStatusValue(DEFAULT_LISTING_VIEW)).toBe('publish');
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
		expect(
			getListingStatusValue({
				...DEFAULT_LISTING_VIEW,
				filters: [
					{ field: 'status', operator: 'isAny', value: ['private'] },
				],
			})
		).toBe('private');
	});

	it('applies status filter to the view', () => {
		const next = applyListingStatusFilter(DEFAULT_LISTING_VIEW, 'trash');
		expect(next.filters).toEqual([
			{ field: 'status', operator: 'isAny', value: ['trash'] },
		]);
		expect(next.page).toBe(1);
	});

	it('applies Published when clearing the former Everything status', () => {
		const filtered = applyListingStatusFilter(
			DEFAULT_LISTING_VIEW,
			'draft'
		);
		const next = applyListingStatusFilter(filtered, LISTING_STATUS_ALL);
		expect(next.filters).toEqual([
			{ field: 'status', operator: 'isAny', value: ['publish'] },
		]);
		expect(getListingStatusValue(next)).toBe('publish');
	});

	it('defaults sort to newest first', () => {
		expect(getListingSortValue(DEFAULT_LISTING_VIEW)).toBe(
			LISTING_SORT_NEWEST
		);
	});

	it('applies oldest-first sort', () => {
		const next = applyListingSort(
			DEFAULT_LISTING_VIEW,
			LISTING_SORT_OLDEST
		);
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

	it('reads only-show filter state', () => {
		const view = {
			...DEFAULT_LISTING_VIEW,
			filters: [
				{ field: 'hasProofing', operator: 'is', value: '1' },
				{ field: 'rowType', operator: 'is', value: 'album' },
			],
		};
		expect(isListingOnlyShowFilterActive(view, 'hasProofing')).toBe(true);
		expect(isListingOnlyShowFilterActive(view, 'hasVideos')).toBe(false);
		expect(isListingOnlyShowFilterActive(view, 'rowType')).toBe(true);
	});

	it('toggles only-show filters on the view', () => {
		const withProofing = setListingOnlyShowFilter(
			DEFAULT_LISTING_VIEW,
			'hasProofing',
			true
		);
		expect(withProofing.filters).toEqual([
			{ field: 'hasProofing', operator: 'is', value: '1' },
		]);

		const cleared = setListingOnlyShowFilter(
			withProofing,
			'hasProofing',
			false
		);
		expect(cleared.filters).toEqual([]);
	});

	it('maps status trigger labels', () => {
		expect(getListingStatusTriggerLabel(LISTING_STATUS_ALL)).toBe(
			'Published'
		);
		expect(getListingStatusTriggerLabel('publish')).toBe('Published');
		expect(getListingStatusTriggerLabel('future')).toBe('Scheduled');
		expect(getListingStatusTriggerLabel('draft')).toBe('Drafts');
		expect(getListingStatusTriggerLabel('private')).toBe('Private');
		expect(getListingStatusTriggerLabel('trash')).toBe('In the trash');
	});

	it('offers SHOW statuses without Everything', () => {
		expect(LISTING_STATUS_FILTER_VALUES).toEqual([
			'publish',
			'future',
			'draft',
			'private',
			'trash',
		]);
		expect(LISTING_STATUS_FILTER_VALUES).not.toContain(LISTING_STATUS_ALL);
	});

	it('offers no Only show fields on Lite without albums', () => {
		expect(
			getListingOnlyShowFields({ hasAlbums: false, isPro: false })
		).toEqual([]);
	});

	it('offers Albums only on Lite when the album CPT exists', () => {
		expect(
			getListingOnlyShowFields({ hasAlbums: true, isPro: false })
		).toEqual(['rowType']);
	});

	it('keeps proofing, password, and videos on Pro', () => {
		expect(
			getListingOnlyShowFields({ hasAlbums: true, isPro: true })
		).toEqual(['rowType', 'hasProofing', 'hasPassword', 'hasVideos']);
	});

	it('strips stale Lite Only show filters from the view', () => {
		const view = {
			...DEFAULT_LISTING_VIEW,
			filters: [
				{ field: 'status', operator: 'isAny', value: ['draft'] },
				{ field: 'hasProofing', operator: 'is', value: '1' },
				{ field: 'hasPassword', operator: 'is', value: '1' },
				{ field: 'hasVideos', operator: 'is', value: '1' },
				{ field: 'rowType', operator: 'is', value: 'album' },
			],
		};
		expect(
			sanitizeListingOnlyShowFilters(view, {
				hasAlbums: false,
				isPro: false,
			}).filters
		).toEqual([{ field: 'status', operator: 'isAny', value: ['draft'] }]);
		expect(
			sanitizeListingOnlyShowFilters(view, {
				hasAlbums: true,
				isPro: false,
			}).filters
		).toEqual([
			{ field: 'status', operator: 'isAny', value: ['draft'] },
			{ field: 'rowType', operator: 'is', value: 'album' },
		]);
	});
});
