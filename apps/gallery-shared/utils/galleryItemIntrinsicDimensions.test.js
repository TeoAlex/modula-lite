/* eslint-env jest */
import {
	resolveGalleryItemIntrinsicDimensions,
	resolveGalleryItemLoadedFileDimensions,
} from './galleryItemIntrinsicDimensions';

// A Showcase / Template / Story / Video bootstrap row: full file, no width or
// height, only the editor-only original size.
const showcaseRow = {
	id: 7,
	url: 'https://example.test/wide.jpg',
	imgAttributes: {},
	fullImageSize: { width: 1920, height: 1080 },
};

describe('resolveGalleryItemIntrinsicDimensions', () => {
	it('prefers the img attributes of the loaded file', () => {
		expect(
			resolveGalleryItemIntrinsicDimensions(
				{
					imgAttributes: { width: 800, height: 450 },
					fullImageSize: { width: 1920, height: 1080 },
				},
				{ type: 'masonry' }
			)
		).toEqual({ width: 800, height: 450 });
	});

	it('falls back to the original size when the row has no dimensions', () => {
		for (const type of [
			'masonry',
			'justified',
			'parallax-masonry',
			'polaroid',
			'custom-grid',
		]) {
			expect(
				resolveGalleryItemIntrinsicDimensions(showcaseRow, { type })
			).toEqual({ width: 1920, height: 1080 });
		}
	});

	it('ignores grid spans and uses the original size instead', () => {
		expect(
			resolveGalleryItemIntrinsicDimensions(
				{ ...showcaseRow, width: 2, height: 2 },
				{ type: 'masonry' }
			)
		).toEqual({ width: 1920, height: 1080 });
	});

	it('stays unknown without dimensions or an original size', () => {
		expect(
			resolveGalleryItemIntrinsicDimensions(
				{ imgAttributes: {}, fullImageSize: { width: 1920 } },
				{ type: 'masonry' }
			)
		).toEqual({ width: undefined, height: undefined });
	});
});

describe('resolveGalleryItemLoadedFileDimensions', () => {
	it('does not stand the original size in for the loaded file', () => {
		expect(
			resolveGalleryItemLoadedFileDimensions(showcaseRow, {
				type: 'slider',
			})
		).toEqual({ width: undefined, height: undefined });
	});
});
