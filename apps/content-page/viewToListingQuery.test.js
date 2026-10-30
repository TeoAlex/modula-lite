/**
 * Seam: content page view → GET modula/v2/listing args.
 *
 * @jest-environment node
 */

import { DEFAULT_LISTING_VIEW, viewToListingQuery } from './viewToListingQuery';

describe('viewToListingQuery', () => {
	it('maps the default view to newest first, every live status, page 1', () => {
		expect(viewToListingQuery(DEFAULT_LISTING_VIEW)).toEqual({
			page: 1,
			per_page: 20,
			orderby: 'modified',
			order: 'desc',
			status: 'all',
		});
	});

	it('maps search string to search arg', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			search: 'Hansen wedding',
		});
		expect(query.search).toBe('Hansen wedding');
	});

	it('maps numeric search without stripping it (server matches ID)', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			search: '1975',
		});
		expect(query.search).toBe('1975');
	});

	it('maps each status segment to its status arg', () => {
		for (const segment of ['all', 'publish', 'draft', 'trash']) {
			expect(
				viewToListingQuery({ ...DEFAULT_LISTING_VIEW, segment }).status
			).toBe(segment);
		}
	});

	it('reads an unknown or missing segment as All', () => {
		expect(
			viewToListingQuery({ ...DEFAULT_LISTING_VIEW, segment: 'pending' })
				.status
		).toBe('all');
		expect(viewToListingQuery({ page: 1 }).status).toBe('all');
	});

	it('narrows All to the statuses the Status column filter checks', () => {
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				columnFilters: { type: [], status: ['publish', 'private'] },
			}).status
		).toBe('publish,private');
	});

	it('ignores the Status column filter outside All', () => {
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				segment: 'trash',
				columnFilters: { status: ['private'] },
			}).status
		).toBe('trash');
	});

	it('drops statuses the Status column filter cannot pick', () => {
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				columnFilters: { status: ['trash', 'draft'] },
			}).status
		).toBe('draft');
	});

	it('maps the Type column filter to productType keys', () => {
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				columnFilters: { type: ['gallery:grid', 'album:custom-grid'] },
			}).productType
		).toBe('gallery:grid,album:custom-grid');
		expect(viewToListingQuery(DEFAULT_LISTING_VIEW)).not.toHaveProperty(
			'productType'
		);
	});

	it('maps page and perPage', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			page: 3,
			perPage: 10,
		});
		expect(query.page).toBe(3);
		expect(query.per_page).toBe(10);
	});

	it('maps sort field and direction', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			sort: { field: 'title', direction: 'asc' },
		});
		expect(query.orderby).toBe('title');
		expect(query.order).toBe('asc');
	});

	it('maps updated sort field to modified orderby', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			sort: { field: 'updated', direction: 'asc' },
		});
		expect(query.orderby).toBe('modified');
		expect(query.order).toBe('asc');
	});

	it('no longer sends the removed ONLY SHOW filters', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			filters: [
				{ field: 'rowType', operator: 'is', value: 'album' },
				{ field: 'hasProofing', operator: 'is', value: '1' },
			],
		});
		expect(query).not.toHaveProperty('type');
		expect(query).not.toHaveProperty('hasProofing');
	});

	it('maps a list section to the section arg; All sends none', () => {
		expect(
			viewToListingQuery({ ...DEFAULT_LISTING_VIEW, section: 'albums' })
				.section
		).toBe('albums');
		expect(
			viewToListingQuery({ ...DEFAULT_LISTING_VIEW, section: 'all' })
		).not.toHaveProperty('section');
	});

	it('never sends a section that is not a list (Presets, Licenses)', () => {
		expect(
			viewToListingQuery({ ...DEFAULT_LISTING_VIEW, section: 'presets' })
		).not.toHaveProperty('section');
	});
});
