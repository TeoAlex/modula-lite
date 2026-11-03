/**
 * Seam: which galleries show PRO expired, and the `/listing` query whose
 * total the license expired banner shows.
 *
 * @jest-environment node
 */

import {
	getProExpiredTypeKeys,
	isProExpiredRow,
	proExpiredCountQuery,
} from './listingProExpired';

/**
 * @param {Object} [overrides]
 */
function config(overrides = {}) {
	return {
		isPro: true,
		licenseState: 'expired',
		proOnlyGalleryTypes: ['video', 'slider'],
		...overrides,
	};
}

describe('getProExpiredTypeKeys', () => {
	it('lists Pro’s gallery types as product type keys once the license expired', () => {
		expect(getProExpiredTypeKeys(config())).toEqual([
			'gallery:video',
			'gallery:slider',
		]);
	});

	it('lists them in renewal grace too', () => {
		expect(
			getProExpiredTypeKeys(config({ licenseState: 'renewal_grace' }))
		).toEqual(['gallery:video', 'gallery:slider']);
	});

	it.each(['active', 'none', 'inactive', ''])(
		'lists none while the license is %p',
		(licenseState) => {
			expect(getProExpiredTypeKeys(config({ licenseState }))).toEqual([]);
		}
	);

	it('lists none without Compatible Pro', () => {
		expect(getProExpiredTypeKeys(config({ isPro: false }))).toEqual([]);
	});

	it('lists none when Pro sent no Pro-only types', () => {
		expect(
			getProExpiredTypeKeys(config({ proOnlyGalleryTypes: [] }))
		).toEqual([]);
	});
});

describe('isProExpiredRow', () => {
	const keys = ['gallery:video'];

	it('marks a gallery of a listed type in any non-trash status', () => {
		for (const status of ['publish', 'draft', 'private', 'pending']) {
			expect(
				isProExpiredRow(
					{ type: 'gallery', status, productType: 'gallery:video' },
					keys
				)
			).toBe(true);
		}
	});

	it('leaves out trash, other types, albums and rows without a type', () => {
		expect(
			isProExpiredRow(
				{
					type: 'gallery',
					status: 'trash',
					productType: 'gallery:video',
				},
				keys
			)
		).toBe(false);
		expect(
			isProExpiredRow(
				{
					type: 'gallery',
					status: 'publish',
					productType: 'gallery:grid',
				},
				keys
			)
		).toBe(false);
		expect(
			isProExpiredRow(
				{
					type: 'album',
					status: 'publish',
					productType: 'album:video',
				},
				['album:video']
			)
		).toBe(false);
		expect(
			isProExpiredRow({ type: 'gallery', status: 'publish' }, keys)
		).toBe(false);
	});
});

describe('proExpiredCountQuery', () => {
	it('asks for every non-trash gallery of those types, one row per page', () => {
		expect(
			proExpiredCountQuery(['gallery:video', 'gallery:slider'])
		).toEqual({
			section: 'galleries',
			status: 'all',
			productType: 'gallery:video,gallery:slider',
			per_page: 1,
		});
	});
});
