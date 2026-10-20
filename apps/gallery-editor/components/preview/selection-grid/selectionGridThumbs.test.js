/**
 * Seam: selection mode lists one checkbox thumbnail per image, in gallery
 * order, keyed by store index.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
}));

import { buildSelectionGridThumbs } from './selectionGridThumbs';

describe('selection grid thumbnails', () => {
	it('lists images with their store index, thumbnail and name', () => {
		expect(
			buildSelectionGridThumbs([
				{
					id: 11,
					title: 'Alps',
					thumbnail: 'alps-300.jpg',
					src: 'a.jpg',
				},
				{ itemKind: 'content_block', embeddedId: 'b1' },
				{ id: 12, title: '', alt: 'A red car', src: 'car.jpg' },
			])
		).toEqual([
			{ storeIndex: 0, src: 'alps-300.jpg', name: 'Alps' },
			{ storeIndex: 2, src: 'car.jpg', name: 'A red car' },
		]);
	});

	it('names an untitled image by its position', () => {
		expect(
			buildSelectionGridThumbs([{ id: 13, url: 'x.jpg' }])[0].name
		).toBe('Image 1');
	});

	it('reads a title given as rendered text', () => {
		expect(
			buildSelectionGridThumbs([
				{ id: 14, title: { rendered: 'Flowers' }, src: 'f.jpg' },
			])[0].name
		).toBe('Flowers');
	});

	it('lists nothing without items', () => {
		expect(buildSelectionGridThumbs(undefined)).toEqual([]);
	});
});
