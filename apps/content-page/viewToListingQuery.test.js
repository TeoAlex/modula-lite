/**
 * Seam: gallery listing view ↔ query — DataViews view to GET modula/v2/listing args.
 *
 * @jest-environment node
 */

import { DEFAULT_LISTING_VIEW, viewToListingQuery } from './viewToListingQuery';

describe('viewToListingQuery', () => {
	it('maps default view to newest-first published page 1', () => {
		expect(viewToListingQuery(DEFAULT_LISTING_VIEW)).toEqual({
			page: 1,
			per_page: 20,
			orderby: 'modified',
			order: 'desc',
			status: 'publish',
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

	it('maps status filter isAny to status query arg', () => {
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				filters: [
					{ field: 'status', operator: 'isAny', value: ['draft'] },
				],
			}).status
		).toBe('draft');
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				filters: [
					{ field: 'status', operator: 'isAny', value: ['private'] },
				],
			}).status
		).toBe('private');
	});

	it('maps trash status filter', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			filters: [{ field: 'status', operator: 'isAny', value: ['trash'] }],
		});
		expect(query.status).toBe('trash');
	});

	it('maps empty or former Everything filters to published status', () => {
		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				filters: [],
			}).status
		).toBe('publish');

		expect(
			viewToListingQuery({
				...DEFAULT_LISTING_VIEW,
				filters: [
					{
						field: 'status',
						operator: 'isAny',
						value: ['publish', 'draft', 'private'],
					},
				],
			}).status
		).toBe('publish');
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
			sort: { field: 'updated', direction: 'desc' },
		});
		expect(query.orderby).toBe('modified');
		expect(query.order).toBe('desc');
	});

	it('maps only-show filters to listing query args', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			filters: [
				{ field: 'rowType', operator: 'is', value: 'album' },
				{ field: 'hasProofing', operator: 'is', value: '1' },
				{ field: 'hasPassword', operator: 'is', value: '1' },
				{ field: 'hasVideos', operator: 'is', value: '1' },
			],
		});
		expect(query.type).toBe('album');
		expect(query.hasProofing).toBe(1);
		expect(query.hasPassword).toBe(1);
		expect(query.hasVideos).toBe(1);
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

	it('maps gallery type filter', () => {
		const query = viewToListingQuery({
			...DEFAULT_LISTING_VIEW,
			filters: [{ field: 'rowType', operator: 'is', value: 'gallery' }],
		});
		expect(query.type).toBe('gallery');
	});
});
