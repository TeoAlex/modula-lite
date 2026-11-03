/**
 * Persisted content page list preferences.
 *
 * @jest-environment node
 */

import { DEFAULT_LISTING_VIEW, viewToListingQuery } from './viewToListingQuery';
import {
	mergePersistedListingView,
	pickPersistedView,
} from './listingViewPersistence';

describe('listingViewPersistence', () => {
	it('saves sort, page size, section, segment and column filters, never search or page', () => {
		expect(
			pickPersistedView({
				...DEFAULT_LISTING_VIEW,
				search: 'Hansen',
				page: 4,
				perPage: 50,
				segment: 'draft',
				columnFilters: { type: ['gallery:grid'], status: [] },
				section: 'galleries',
			})
		).toEqual({
			sort: DEFAULT_LISTING_VIEW.sort,
			perPage: 50,
			section: 'galleries',
			segment: 'draft',
			columnFilters: { type: ['gallery:grid'], status: [] },
		});
	});

	it('restores the saved content section', () => {
		expect(mergePersistedListingView({ section: 'proofing' }).section).toBe(
			'proofing'
		);
		expect(mergePersistedListingView({}).section).toBe('all');
	});

	it('restores segment, column filters, sort and page size without search, on page 1', () => {
		const merged = mergePersistedListingView({
			sort: { field: 'title', direction: 'asc' },
			perPage: 10,
			segment: 'publish',
			columnFilters: { type: ['album:grid'], status: [] },
			search: 'kept out',
			page: 3,
		});

		expect(merged.sort).toEqual({ field: 'title', direction: 'asc' });
		expect(merged.perPage).toBe(10);
		expect(merged.segment).toBe('publish');
		expect(merged.columnFilters).toEqual({
			type: ['album:grid'],
			status: [],
		});
		expect(merged.search).toBe('');
		expect(merged.page).toBe(1);
	});

	it('restores the Status column filter on All', () => {
		const merged = mergePersistedListingView({
			segment: 'all',
			columnFilters: { status: ['private'] },
		});
		expect(viewToListingQuery(merged).status).toBe('private');
	});

	it('opens a view saved before the status segments on All', () => {
		const merged = mergePersistedListingView({
			type: 'table',
			fields: ['items', 'updated'],
			sort: { field: 'updated', direction: 'desc' },
		});
		expect(merged.segment).toBe('all');
		expect(merged).not.toHaveProperty('fields');
		expect(viewToListingQuery(merged).status).toBe('all');
	});

	it('falls back for a page size or sort the list no longer offers', () => {
		const merged = mergePersistedListingView({
			perPage: 25,
			sort: { field: 'created', direction: 'asc' },
		});
		expect(merged.perPage).toBe(20);
		expect(merged.sort).toEqual({ field: 'updated', direction: 'asc' });
	});
});
