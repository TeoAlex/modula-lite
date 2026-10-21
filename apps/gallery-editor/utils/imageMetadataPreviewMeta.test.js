/**
 * Seam: the file name chip of the image panel and the media summary.
 *
 * @jest-environment node
 */

import { buildImageMetadataPreviewChips } from './imageMetadataPreviewMeta';

describe('buildImageMetadataPreviewChips filename', () => {
	it('shows only the base name of the uploads-relative media file', () => {
		const media = {
			media_details: { file: '2026/07/image-3.jpg' },
			source_url:
				'https://example.test/wp-content/uploads/2026/07/other.jpg',
		};

		expect(buildImageMetadataPreviewChips(null, media).filename).toBe(
			'image-3.jpg'
		);
	});

	it('keeps a media file without folders as it is', () => {
		const media = { media_details: { file: 'image-3.jpg' } };

		expect(buildImageMetadataPreviewChips(null, media).filename).toBe(
			'image-3.jpg'
		);
	});

	it('falls back to the source URL when the media file is empty', () => {
		const media = {
			media_details: { file: '' },
			source_url: 'https://example.test/wp-content/uploads/2026/07/b.jpg',
		};

		expect(buildImageMetadataPreviewChips(null, media).filename).toBe(
			'b.jpg'
		);
	});

	it('falls back to the source URL, then the item URLs', () => {
		const media = {
			media_details: {},
			source_url:
				'https://example.test/wp-content/uploads/2026/07/a%20b.jpg',
		};

		expect(buildImageMetadataPreviewChips(null, media).filename).toBe(
			'a b.jpg'
		);
		expect(
			buildImageMetadataPreviewChips(
				{ url: 'https://example.test/uploads/2026/07/item.jpg' },
				null
			).filename
		).toBe('item.jpg');
	});
});
