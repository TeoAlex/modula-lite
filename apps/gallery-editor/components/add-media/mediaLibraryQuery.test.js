/*
 * The DOM decodes title entities, as in wp-admin.
 *
 * @jest-environment jsdom
 */
import {
	MEDIA_LIBRARY_PAGE_SIZE,
	buildMediaFolderOptions,
	buildMediaLibraryPath,
	mediaMonthRange,
	readMediaMonthOptions,
	toMediaLibraryItem,
} from './mediaLibraryQuery';

function queryOf(path) {
	return Object.fromEntries(new URL(path, 'https://x.test').searchParams);
}

describe('buildMediaLibraryPath', () => {
	it('asks for one bounded page of images, newest first', () => {
		const path = buildMediaLibraryPath({ page: 1 });

		expect(path.startsWith('/wp/v2/media?')).toBe(true);
		expect(queryOf(path)).toMatchObject({
			media_type: 'image',
			per_page: String(MEDIA_LIBRARY_PAGE_SIZE),
			page: '1',
			orderby: 'date',
			order: 'desc',
		});
		expect(MEDIA_LIBRARY_PAGE_SIZE).toBeLessThanOrEqual(100);
	});

	it('omits empty filters', () => {
		const query = queryOf(
			buildMediaLibraryPath({
				page: 2,
				search: '  ',
				month: '',
				folder: '',
			})
		);

		expect(query.search).toBeUndefined();
		expect(query.after).toBeUndefined();
		expect(query.before).toBeUndefined();
		expect(query.wpchill_folder).toBeUndefined();
		expect(query.page).toBe('2');
	});

	it('adds trimmed search, the month range and the media folder', () => {
		const query = queryOf(
			buildMediaLibraryPath({
				page: 1,
				search: ' beach ',
				month: '2026-09',
				folder: '12',
			})
		);

		expect(query.search).toBe('beach');
		expect(query.after).toBe('2026-08-31T23:59:59');
		expect(query.before).toBe('2026-10-01T00:00:00');
		expect(query.wpchill_folder).toBe('12');
	});
});

describe('mediaMonthRange', () => {
	it('spans the month with exclusive bounds, across a year end', () => {
		expect(mediaMonthRange('2026-12')).toEqual({
			after: '2026-11-30T23:59:59',
			before: '2027-01-01T00:00:00',
		});
		expect(mediaMonthRange('2026-01')).toEqual({
			after: '2025-12-31T23:59:59',
			before: '2026-02-01T00:00:00',
		});
	});

	it('rejects anything but YYYY-MM', () => {
		expect(mediaMonthRange('')).toBeNull();
		expect(mediaMonthRange('2026-13')).toBeNull();
		expect(mediaMonthRange('2026-9')).toBeNull();
	});
});

describe('readMediaMonthOptions', () => {
	it('maps the media settings months to YYYY-MM options', () => {
		expect(
			readMediaMonthOptions({
				months: [
					{ year: '2026', month: '9', text: 'September 2026' },
					{ year: 2025, month: 12, text: 'December 2025' },
				],
			})
		).toEqual([
			{ value: '2026-09', label: 'September 2026' },
			{ value: '2025-12', label: 'December 2025' },
		]);
	});

	it('returns no months without media settings', () => {
		expect(readMediaMonthOptions(undefined)).toEqual([]);
		expect(readMediaMonthOptions({ months: 'x' })).toEqual([]);
	});
});

describe('buildMediaFolderOptions', () => {
	it('lists local media folders depth-first, indented under their parent', () => {
		const options = buildMediaFolderOptions([
			{ id: 3, name: 'Wedding', parent_id: null, menu_order: 1 },
			{ id: 1, name: 'Studio', parent_id: null, menu_order: 0 },
			{ id: 4, name: 'Ceremony', parent_id: 3, menu_order: 0 },
			{
				id: 9,
				name: 'Bucket',
				parent_id: null,
				menu_order: 2,
				connection_id: 's3',
			},
		]);

		expect(options).toEqual([
			{ value: '1', label: 'Studio' },
			{ value: '3', label: 'Wedding' },
			{ value: '4', label: '— Ceremony' },
		]);
	});

	it('ignores malformed rows', () => {
		expect(buildMediaFolderOptions(null)).toEqual([]);
		expect(buildMediaFolderOptions([{ name: 'No id' }])).toEqual([]);
	});
});

describe('toMediaLibraryItem', () => {
	const row = {
		id: 11,
		title: { rendered: 'Beach &amp; sun' },
		source_url: 'https://x.test/full.jpg',
		media_details: {
			sizes: {
				medium: { source_url: 'https://x.test/medium.jpg' },
				thumbnail: { source_url: 'https://x.test/thumb.jpg' },
			},
		},
	};

	it('uses the medium size and marks items already in the gallery', () => {
		expect(toMediaLibraryItem(row, new Set([11]))).toEqual({
			id: 11,
			name: 'Beach & sun',
			thumbUrl: 'https://x.test/medium.jpg',
			inGallery: true,
		});
	});

	it('falls back to the thumbnail, then the file', () => {
		const noMedium = {
			...row,
			media_details: {
				sizes: { thumbnail: row.media_details.sizes.thumbnail },
			},
		};
		const noSizes = { ...row, media_details: {} };

		expect(toMediaLibraryItem(noMedium, new Set()).thumbUrl).toBe(
			'https://x.test/thumb.jpg'
		);
		expect(toMediaLibraryItem(noSizes, new Set()).thumbUrl).toBe(
			'https://x.test/full.jpg'
		);
		expect(toMediaLibraryItem(noSizes, new Set()).inGallery).toBe(false);
	});

	it('rejects rows without a positive id', () => {
		expect(toMediaLibraryItem({ id: 0 }, new Set())).toBeNull();
		expect(toMediaLibraryItem(null, new Set())).toBeNull();
	});
});
