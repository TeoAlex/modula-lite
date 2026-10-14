/**
 * Seam: the takeover empty drop state is only for a gallery with nothing to paint.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	isEmbeddedGalleryItemRow: (row) =>
		row?.itemKind === 'content_block' || row?.itemKind === 'shortcode',
	isVideoGalleryItem: (row) => Boolean(row?.video_url || row?.video_template),
}));

import { galleryHasPreviewContent } from './galleryPreviewContent';

describe('gallery preview content', () => {
	it('keeps the empty drop state when there are no rows', () => {
		expect(galleryHasPreviewContent([], 'freeform')).toBe(false);
		expect(galleryHasPreviewContent(null, 'grid')).toBe(false);
	});

	it('paints a gallery made only of content blocks', () => {
		expect(
			galleryHasPreviewContent(
				[
					{
						itemKind: 'content_block',
						embeddedId: 'm00',
						blockBackgroundColor: '#E63819',
					},
				],
				'freeform'
			)
		).toBe(true);
	});

	it('paints a gallery that has a photo', () => {
		expect(
			galleryHasPreviewContent(
				[{ id: 12, src: 'https://example.test/photo.jpg' }],
				'grid'
			)
		).toBe(true);
	});

	it('uses video rows for a video gallery', () => {
		expect(
			galleryHasPreviewContent(
				[{ itemKind: 'content_block', embeddedId: 'block' }],
				'video'
			)
		).toBe(false);
		expect(
			galleryHasPreviewContent(
				[{ video_url: 'https://example.test/clip.mp4' }],
				'video'
			)
		).toBe(true);
	});
});
