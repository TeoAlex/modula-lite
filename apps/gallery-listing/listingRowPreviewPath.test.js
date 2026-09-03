/**
 * @jest-environment node
 */

import {
	canShowListingRowPreview,
	listingRowPreviewPath,
} from './listingRowPreviewPath';

describe('listingRowPreviewPath', () => {
	it('builds gallery preview paths', () => {
		expect(listingRowPreviewPath({ id: 12, type: 'gallery' })).toBe(
			'/modula/v2/listing/12/preview?type=gallery'
		);
	});

	it('builds album preview paths', () => {
		expect(listingRowPreviewPath({ id: 7, type: 'album' })).toBe(
			'/modula/v2/listing/7/preview?type=album'
		);
	});
});

describe('canShowListingRowPreview', () => {
	it('allows live gallery and album rows', () => {
		expect(
			canShowListingRowPreview({ type: 'gallery', status: 'publish' })
		).toBe(true);
		expect(
			canShowListingRowPreview({ type: 'album', status: 'draft' })
		).toBe(true);
	});

	it('blocks trash rows', () => {
		expect(
			canShowListingRowPreview({ type: 'gallery', status: 'trash' })
		).toBe(false);
	});
});
