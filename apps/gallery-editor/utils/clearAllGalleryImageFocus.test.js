/*
 * Seam: clearing every image's focus (Fit grid, the gallery-type
 * confirmation) changes the preview store at once and sends nothing; the
 * editor save stores it (explicit-save ticket 04).
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/utils/previewStoreFactory'),
	...jest.requireActual('gallery-shared/utils/commitPreviewCatalog'),
	...jest.requireActual('gallery-shared/utils/galleryItemImage'),
	...jest.requireActual('gallery-shared/utils/customGridTileImageFit'),
}));
// The full entry also loads every component; nothing here needs them.
jest.mock('editor-shell', () => ({}));
// Any request fails the test: nothing here may write.
jest.mock('@wordpress/api-fetch', () =>
	jest.fn(() => {
		throw new Error('unexpected request');
	})
);

import { createPreviewStore } from 'gallery-shared/utils/previewStoreFactory';
import { clearAllGalleryImageFocus } from './clearAllGalleryImageFocus';

function openStore(items) {
	return createPreviewStore({
		bootstrap: { items, metadata: {} },
		groupedSettings: { general: { type: 'grid' } },
		previewViewport: 'desktop',
	});
}

describe('clear all image focus', () => {
	it('clears the focus of every image in the store and leaves the others as they are', () => {
		const plain = { id: 2, title: 'Plain' };
		const store = openStore([
			{
				id: 1,
				focal_x: 0.2,
				focal_y: 0.8,
				focal_crop_x: 0.1,
				focal_crop_y: 0.1,
				focal_crop_w: 0.5,
				focal_crop_h: 0.5,
				tile_image_fit: 'contain',
				imgAttributes: { 'data-focal-x': '0.2', alt: 'One' },
			},
			plain,
		]);

		clearAllGalleryImageFocus({ galleryId: 7, store });

		const [first, second] = store.getState().items.items;
		expect(first).toMatchObject({
			id: 1,
			focal_x: '',
			focal_y: '',
			focal_crop_x: '',
			focal_crop_y: '',
			focal_crop_w: '',
			focal_crop_h: '',
			tile_image_fit: '',
			imgAttributes: { alt: 'One' },
		});
		expect(first.imgAttributes).not.toHaveProperty('data-focal-x');
		expect(second).toEqual(plain);
	});
});
