/**
 * Seam: listing row → table field labels (badges, shortcode, items).
 *
 * @jest-environment node
 */

import { decodeListingTitle, listingRowToFields } from './listingRowToFields';

/**
 * @param {Partial<import('./listingRowToFields').ListingRow>} [overrides]
 */
function galleryRow(overrides = {}) {
	return {
		id: 1975,
		type: 'gallery',
		title: 'Autumn engagement',
		status: 'publish',
		isBeta: false,
		hasPassword: false,
		hasProofing: false,
		inAlbum: false,
		thumbnailUrl: '',
		layoutLabel: 'Masonry',
		items: { images: 24, videos: 0, galleries: 0, total: 24 },
		shortcode: '[modula id="1975"]',
		updatedAt: '2026-08-01T12:00:00Z',
		createdAt: '2026-07-01T12:00:00Z',
		author: { name: 'Admin', initials: 'A' },
		editUrl: '/wp-admin/post.php?post=1975&action=edit',
		viewUrl: 'https://example.com/?p=1975',
		...overrides,
	};
}

describe('decodeListingTitle', () => {
	it('decodes WordPress title entities to authored characters', () => {
		expect(decodeListingTitle('Photos &#8211; Wedding')).toBe(
			'Photos \u2013 Wedding'
		);
		expect(decodeListingTitle('O&#8217;Brien')).toBe('O\u2019Brien');
	});

	it('uses the no-title fallback when the title is empty', () => {
		expect(decodeListingTitle('')).toBe('(no title)');
		expect(decodeListingTitle('   ')).toBe('(no title)');
		expect(decodeListingTitle(null)).toBe('(no title)');
	});
});

describe('listingRowToFields', () => {
	it('exposes a decoded listing row title', () => {
		expect(
			listingRowToFields(galleryRow({ title: 'Photos &#8211; Wedding' }))
				.title
		).toBe('Photos \u2013 Wedding');
	});

	it('uses the no-title fallback for an empty album title', () => {
		expect(
			listingRowToFields(galleryRow({ type: 'album', title: '' })).title
		).toBe('(no title)');
	});

	it('returns the shortcode from the listing row', () => {
		expect(listingRowToFields(galleryRow()).shortcode).toBe(
			'[modula id="1975"]'
		);
	});

	it('returns album shortcode when the row is an album', () => {
		const fields = listingRowToFields(
			galleryRow({
				type: 'album',
				shortcode: '[modula-album id="88"]',
			})
		);
		expect(fields.shortcode).toBe('[modula-album id="88"]');
	});

	it('omits all badges when flags are false', () => {
		expect(listingRowToFields(galleryRow()).badges).toEqual([]);
	});

	it('includes v3 badge only when isBeta', () => {
		expect(listingRowToFields(galleryRow({ isBeta: true })).badges).toEqual(
			['beta']
		);
		expect(
			listingRowToFields(galleryRow({ isBeta: false })).badges
		).not.toContain('beta');
	});

	it('includes album badge when the row is an album', () => {
		expect(
			listingRowToFields(galleryRow({ type: 'album' })).badges
		).toEqual(['album']);
	});

	it('adds the Draft badge last on draft rows', () => {
		expect(
			listingRowToFields(galleryRow({ status: 'draft', isBeta: true }))
				.badges
		).toEqual(['beta', 'draft']);
		expect(
			listingRowToFields(galleryRow({ status: 'private' })).badges
		).toEqual([]);
	});

	it('puts PRO expired first on a gallery of a lapsed Pro-only type', () => {
		const options = { proExpiredTypeKeys: ['gallery:video'] };
		expect(
			listingRowToFields(
				galleryRow({ productType: 'gallery:video', isBeta: true }),
				options
			).badges
		).toEqual(['proExpired', 'beta']);
		expect(
			listingRowToFields(
				galleryRow({ productType: 'gallery:grid' }),
				options
			).badges
		).toEqual([]);
		expect(
			listingRowToFields(galleryRow({ productType: 'gallery:video' }))
				.badges
		).toEqual([]);
	});

	it('includes proofing and inAlbum badges only when true', () => {
		expect(
			listingRowToFields(
				galleryRow({
					hasProofing: true,
					hasPassword: true,
					inAlbum: true,
				})
			).badges
		).toEqual(['proofing', 'inAlbum']);

		expect(
			listingRowToFields(
				galleryRow({
					hasProofing: false,
					hasPassword: true,
					inAlbum: false,
				})
			).badges
		).toEqual([]);
	});

	it('formats items primary as photo count when only images', () => {
		const fields = listingRowToFields(
			galleryRow({
				items: { images: 24, videos: 0, galleries: 0, total: 24 },
			})
		);
		expect(fields.itemsPrimary).toBe('24 photos');
		expect(fields.itemsSecondary).toBe('');
	});

	it('formats items as photos and videos on one line when both exist', () => {
		const fields = listingRowToFields(
			galleryRow({
				items: { images: 44, videos: 4, galleries: 0, total: 48 },
			})
		);
		expect(fields.itemsPrimary).toBe('44 photos · 4 videos');
		expect(fields.itemsSecondary).toBe('');
	});

	it('names content blocks and shortcodes as their own kinds', () => {
		const line = (items) =>
			listingRowToFields(galleryRow({ items })).itemsPrimary;

		expect(
			line({ images: 0, videos: 0, blocks: 78, galleries: 0, total: 78 })
		).toBe('78 blocks');
		expect(
			line({ images: 12, videos: 0, blocks: 3, galleries: 0, total: 15 })
		).toBe('12 photos · 3 blocks');
		expect(
			line({
				images: 2,
				videos: 1,
				blocks: 1,
				shortcodes: 2,
				galleries: 0,
				total: 6,
			})
		).toBe('2 photos · 1 video · 1 block · 2 shortcodes');
	});

	it('reads an empty gallery as items', () => {
		expect(
			listingRowToFields(
				galleryRow({
					items: { images: 0, videos: 0, galleries: 0, total: 0 },
				})
			).itemsPrimary
		).toBe('0 items');
	});

	it('formats album gallery count as primary when galleries > 0', () => {
		const fields = listingRowToFields(
			galleryRow({
				type: 'album',
				items: { images: 0, videos: 0, galleries: 3, total: 3 },
			})
		);
		expect(fields.itemsPrimary).toBe('3 galleries');
		expect(fields.itemsSecondary).toBe('');
	});

	it('uses singular labels for one photo or one video', () => {
		expect(
			listingRowToFields(
				galleryRow({
					items: { images: 1, videos: 0, galleries: 0, total: 1 },
				})
			).itemsPrimary
		).toBe('1 photo');

		expect(
			listingRowToFields(
				galleryRow({
					items: { images: 0, videos: 1, galleries: 0, total: 1 },
				})
			).itemsPrimary
		).toBe('1 video');
	});

	it('exposes status for the status column', () => {
		expect(listingRowToFields(galleryRow({ status: 'draft' })).status).toBe(
			'draft'
		);
	});

	it('uses shortcodes.rows[0].code as primary when rows exist', () => {
		const fields = listingRowToFields(
			galleryRow({
				shortcode: '[modula id="stale"]',
				shortcodes: {
					rows: [
						{
							id: 'modula',
							label: 'Embed gallery',
							code: '[modula id="1975"]',
						},
						{
							id: 'modula_link',
							label: 'Link or image trigger',
							code: '[modula-link id="1975"]',
						},
					],
				},
			})
		);
		expect(fields.shortcode).toBe('[modula id="1975"]');
		expect(fields.shortcodeRows).toHaveLength(2);
		expect(fields.shortcodeRows[1].code).toBe('[modula-link id="1975"]');
		expect(fields.hasExtraShortcodes).toBe(true);
	});

	it('falls back to shortcode string when shortcodes.rows is empty', () => {
		const fields = listingRowToFields(
			galleryRow({
				shortcode: '[modula-album id="88"]',
				shortcodes: { rows: [] },
			})
		);
		expect(fields.shortcode).toBe('[modula-album id="88"]');
		expect(fields.shortcodeRows).toEqual([
			{
				id: 'primary',
				label: '',
				code: '[modula-album id="88"]',
			},
		]);
		expect(fields.hasExtraShortcodes).toBe(false);
	});
});
