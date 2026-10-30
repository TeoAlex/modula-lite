/**
 * Persisted gallery listing view preferences.
 *
 * @jest-environment node
 */

import { DEFAULT_LISTING_VIEW, viewToListingQuery } from './viewToListingQuery';
import { getListingStatusValue } from './listingToolbarView';
import {
	mergePersistedListingView,
	normalizeListingViewFields,
	pickPersistedView,
} from './listingViewPersistence';

describe('listingViewPersistence', () => {
	it('omits search and filters from persisted payload', () => {
		expect(
			pickPersistedView({
				...DEFAULT_LISTING_VIEW,
				type: 'grid',
				search: 'Hansen',
				filters: [
					{ field: 'status', operator: 'isAny', value: ['trash'] },
				],
				perPage: 50,
			})
		).toEqual({
			type: 'grid',
			fields: DEFAULT_LISTING_VIEW.fields,
			sort: DEFAULT_LISTING_VIEW.sort,
			perPage: 50,
			titleField: 'gallery',
			mediaField: 'preview',
			section: 'all',
		});
	});

	it('restores the saved content section', () => {
		expect(mergePersistedListingView({ section: 'proofing' }).section).toBe(
			'proofing'
		);
		expect(mergePersistedListingView({}).section).toBe('all');
	});

	it('restores layout, fields, sort, and perPage without search or filters', () => {
		const merged = mergePersistedListingView({
			type: 'grid',
			fields: [
				'gallery',
				'items',
				'preview',
				'created',
				'author',
				'updated',
			],
			sort: { field: 'title', direction: 'asc' },
			perPage: 10,
			titleField: 'gallery',
			mediaField: 'preview',
		});

		expect(merged.type).toBe('grid');
		expect(merged.fields).toEqual([
			'items',
			'created',
			'author',
			'updated',
		]);
		expect(merged.sort).toEqual({ field: 'title', direction: 'asc' });
		expect(merged.perPage).toBe(10);
		expect(merged.titleField).toBe('gallery');
		expect(merged.mediaField).toBe('preview');
		expect(merged.search).toBe('');
		expect(merged.filters).toEqual([]);
		expect(getListingStatusValue(merged)).toBe('publish');
		expect(viewToListingQuery(merged).status).toBe('publish');
		expect(merged.page).toBe(1);
	});

	it('strips primary and media fields from visible columns', () => {
		expect(
			normalizeListingViewFields({
				fields: ['gallery', 'preview', 'items', 'updated'],
				titleField: 'gallery',
				mediaField: 'preview',
			})
		).toEqual(['items', 'updated']);
	});

	it('strips filter-only fields from visible columns', () => {
		expect(
			normalizeListingViewFields({
				fields: [
					'items',
					'rowType',
					'hasProofing',
					'hasPassword',
					'hasVideos',
					'updated',
				],
				titleField: 'gallery',
				mediaField: 'preview',
			})
		).toEqual(['items', 'updated']);
	});

	it('strips legacy listingActions column from persisted fields', () => {
		expect(
			normalizeListingViewFields({
				fields: ['listingActions', 'items', 'updated'],
				titleField: 'gallery',
				mediaField: 'preview',
			})
		).toEqual(['items', 'updated']);
	});
});
