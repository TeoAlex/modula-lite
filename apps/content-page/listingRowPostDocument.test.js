/**
 * Seam: listing row post document — title / status / slug via CPT REST.
 *
 * @jest-environment node
 */

jest.mock('@wordpress/api-fetch', () => jest.fn());

import apiFetch from '@wordpress/api-fetch';
import {
	LISTING_ROW_POST_DOCUMENT_INVALIDATE,
	LISTING_ROW_POST_DOCUMENT_STATUSES,
	buildListingRowPostDocumentPayload,
	isAllowedListingRowPostDocumentStatus,
	listingRowToPostDocumentSeed,
	putListingRowPostDocument,
} from './listingRowPostDocument';

/**
 * @param {Record<string, unknown>} [overrides]
 */
function galleryRow(overrides = {}) {
	return {
		id: 42,
		type: 'gallery',
		title: 'Autumn engagement',
		status: 'publish',
		slug: 'autumn-engagement',
		permalinkPrefix: 'https://example.com/gallery/',
		permalinkSuffix: '/',
		viewUrl: 'https://example.com/gallery/autumn-engagement/',
		canEdit: true,
		canDelete: true,
		...overrides,
	};
}

/**
 * @param {Record<string, unknown>} [overrides]
 */
function albumRow(overrides = {}) {
	return galleryRow({
		id: 7,
		type: 'album',
		title: 'Wedding weekend',
		slug: 'wedding-weekend',
		permalinkPrefix: 'https://example.com/album/',
		viewUrl: 'https://example.com/album/wedding-weekend/',
		...overrides,
	});
}

describe('listing row post document statuses', () => {
	it('allows only publish, draft, and private', () => {
		expect(LISTING_ROW_POST_DOCUMENT_STATUSES).toEqual([
			'publish',
			'draft',
			'private',
		]);
		expect(isAllowedListingRowPostDocumentStatus('publish')).toBe(true);
		expect(isAllowedListingRowPostDocumentStatus('draft')).toBe(true);
		expect(isAllowedListingRowPostDocumentStatus('private')).toBe(true);
		expect(isAllowedListingRowPostDocumentStatus('pending')).toBe(false);
		expect(isAllowedListingRowPostDocumentStatus('trash')).toBe(false);
		expect(isAllowedListingRowPostDocumentStatus('future')).toBe(false);
		expect(isAllowedListingRowPostDocumentStatus('')).toBe(false);
	});
});

describe('listingRowToPostDocumentSeed', () => {
	it('seeds title, status, slug, permalink pieces, and capabilities from a listing row', () => {
		expect(listingRowToPostDocumentSeed(galleryRow())).toEqual({
			title: 'Autumn engagement',
			status: 'publish',
			slug: 'autumn-engagement',
			permalinkPrefix: 'https://example.com/gallery/',
			permalinkSuffix: '/',
			viewUrl: 'https://example.com/gallery/autumn-engagement/',
			canEdit: true,
		});
	});

	it('defaults missing permalink pieces and capabilities safely', () => {
		expect(
			listingRowToPostDocumentSeed(
				galleryRow({
					slug: undefined,
					permalinkPrefix: undefined,
					permalinkSuffix: undefined,
					viewUrl: undefined,
					canEdit: undefined,
				})
			)
		).toEqual({
			title: 'Autumn engagement',
			status: 'publish',
			slug: '',
			permalinkPrefix: '',
			permalinkSuffix: '',
			viewUrl: '',
			canEdit: false,
		});
	});
});

describe('buildListingRowPostDocumentPayload', () => {
	it('changes only the date without resending unrelated post fields', () => {
		expect(
			buildListingRowPostDocumentPayload({ date: '1950-01-01T14:30' })
		).toEqual({ date: '1950-01-01T14:30:00' });
	});

	it('sends an archival site-local date unchanged and rejects impossible dates', async () => {
		await putListingRowPostDocument(galleryRow(), {
			title: 'Autumn engagement',
			slug: 'autumn-engagement',
			date: '1942-08-17T13:24:37',
		});
		expect(apiFetch).toHaveBeenLastCalledWith({
			path: '/wp/v2/modula-gallery/42',
			method: 'PUT',
			data: {
				title: 'Autumn engagement',
				slug: 'autumn-engagement',
				date: '1942-08-17T13:24:37',
			},
		});
		for (const date of [
			'1942-02-30T12:00:00',
			'2026-13-01T12:00:00',
			'2026-01-01T25:00:00',
			'invalid',
			'',
			'2026-01-01T12:00:00Z',
		]) {
			expect(() =>
				buildListingRowPostDocumentPayload({
					title: 'X',
					slug: 'x',
					date,
				})
			).toThrow(/date/i);
		}
	});

	it('omits status when editing a document without choosing a new status', async () => {
		await putListingRowPostDocument(galleryRow({ status: 'pending' }), {
			title: 'Renamed',
			slug: 'renamed',
		});
		expect(apiFetch).toHaveBeenLastCalledWith({
			path: '/wp/v2/modula-gallery/42',
			method: 'PUT',
			data: { title: 'Renamed', slug: 'renamed' },
		});
	});
	it('builds a CPT REST body for title, status, and slug', () => {
		expect(
			buildListingRowPostDocumentPayload({
				title: 'Renamed gallery',
				status: 'draft',
				slug: 'renamed-gallery',
			})
		).toEqual({
			title: 'Renamed gallery',
			status: 'draft',
			slug: 'renamed-gallery',
		});
	});

	it('rejects statuses outside the allowed set before any request', () => {
		expect(() =>
			buildListingRowPostDocumentPayload({
				title: 'X',
				status: 'pending',
				slug: 'x',
			})
		).toThrow(/status/i);
	});
});

describe('putListingRowPostDocument', () => {
	beforeEach(() => {
		apiFetch.mockReset();
	});

	it('PUTs title, status, and slug for a gallery listing row via CPT REST', async () => {
		apiFetch.mockResolvedValue({
			id: 42,
			title: { raw: 'Renamed gallery', rendered: 'Renamed gallery' },
			status: 'draft',
			slug: 'renamed-gallery',
		});

		const response = await putListingRowPostDocument(galleryRow(), {
			title: 'Renamed gallery',
			status: 'draft',
			slug: 'renamed-gallery',
		});

		expect(apiFetch).toHaveBeenCalledWith({
			path: '/wp/v2/modula-gallery/42',
			method: 'PUT',
			data: {
				title: 'Renamed gallery',
				status: 'draft',
				slug: 'renamed-gallery',
			},
		});
		expect(response).toEqual({
			id: 42,
			title: { raw: 'Renamed gallery', rendered: 'Renamed gallery' },
			status: 'draft',
			slug: 'renamed-gallery',
		});
	});

	it('PUTs title, status, and slug for an album listing row via CPT REST', async () => {
		apiFetch.mockResolvedValue({
			id: 7,
			title: { raw: 'Album rename', rendered: 'Album rename' },
			status: 'private',
			slug: 'album-rename',
		});

		await putListingRowPostDocument(albumRow(), {
			title: 'Album rename',
			status: 'private',
			slug: 'album-rename',
		});

		expect(apiFetch).toHaveBeenCalledWith({
			path: '/wp/v2/modula-album/7',
			method: 'PUT',
			data: {
				title: 'Album rename',
				status: 'private',
				slug: 'album-rename',
			},
		});
	});

	it('does not call CPT REST when status is outside the allowed set', async () => {
		await expect(
			putListingRowPostDocument(galleryRow(), {
				title: 'X',
				status: 'pending',
				slug: 'x',
			})
		).rejects.toThrow(/status/i);
		expect(apiFetch).not.toHaveBeenCalled();
	});
});

describe('listing row post document listing refresh contract', () => {
	it('invalidates the listing query key after a successful write', () => {
		expect(LISTING_ROW_POST_DOCUMENT_INVALIDATE).toEqual({
			queryKey: ['modula-listing'],
		});
	});
});
