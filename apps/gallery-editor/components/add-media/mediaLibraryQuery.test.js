/*
 * The DOM decodes title entities, as in wp-admin.
 *
 * @jest-environment jsdom
 */
import {
	MEDIA_LIBRARY_PAGE_SIZE,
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
			})
		);

		expect(query.search).toBeUndefined();
		expect(query.after).toBeUndefined();
		expect(query.before).toBeUndefined();
		expect(query.page).toBe('2');
	});

	it('adds trimmed search and the month range, and no folder filter', () => {
		const query = queryOf(
			buildMediaLibraryPath({
				page: 1,
				search: ' beach ',
				month: '2026-09',
			})
		);

		expect(query.search).toBe('beach');
		expect(query.after).toBe('2026-08-31T23:59:59');
		expect(query.before).toBe('2026-10-01T00:00:00');
		expect(query.wpchill_folder).toBeUndefined();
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

	it('names an image by its file, as the canvas does', () => {
		const encoded = {
			...row,
			source_url: 'https://x.test/2026/07/beach%20sun.jpg',
		};

		expect(toMediaLibraryItem(encoded, new Set()).name).toBe(
			'beach sun.jpg'
		);
	});

	it('falls back to the title without a file URL', () => {
		expect(
			toMediaLibraryItem({ ...row, source_url: '' }, new Set()).name
		).toBe('Beach & sun');
	});

	it('uses the medium size and marks items already in the gallery', () => {
		expect(toMediaLibraryItem(row, new Set([11]))).toEqual({
			id: 11,
			name: 'full.jpg',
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
