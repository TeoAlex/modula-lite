/**
 * CPT REST path for a listing row.
 *
 * @jest-environment node
 */

import { listingRowRestPath } from './listingRowRestPath';

describe('listingRowRestPath', () => {
	it('maps gallery rows to modula-gallery CPT REST', () => {
		expect(listingRowRestPath({ id: 12, type: 'gallery' })).toBe(
			'/wp/v2/modula-gallery/12'
		);
	});

	it('maps album rows to modula-album CPT REST', () => {
		expect(listingRowRestPath({ id: 7, type: 'album' })).toBe(
			'/wp/v2/modula-album/7'
		);
	});

	it('defaults unknown types to gallery CPT REST', () => {
		expect(listingRowRestPath({ id: 3 })).toBe('/wp/v2/modula-gallery/3');
	});
});
