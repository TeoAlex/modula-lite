/**
 * Listing row → stacked thumbnail URLs.
 *
 * @jest-environment node
 */

import { getListingThumbnailUrls } from './getListingThumbnailUrls';

describe('getListingThumbnailUrls', () => {
	it('prefers thumbnailUrls and caps at 3 unique urls', () => {
		expect(
			getListingThumbnailUrls({
				thumbnailUrls: [
					'https://a.test/1.jpg',
					'https://a.test/2.jpg',
					'https://a.test/3.jpg',
					'https://a.test/4.jpg',
				],
				thumbnailUrl: 'https://a.test/ignored.jpg',
			})
		).toEqual([
			'https://a.test/1.jpg',
			'https://a.test/2.jpg',
			'https://a.test/3.jpg',
		]);
	});

	it('falls back to thumbnailUrl when thumbnailUrls is empty', () => {
		expect(
			getListingThumbnailUrls({
				thumbnailUrls: [],
				thumbnailUrl: 'https://a.test/only.jpg',
			})
		).toEqual(['https://a.test/only.jpg']);
	});

	it('returns empty when no thumbnails exist', () => {
		expect(getListingThumbnailUrls({})).toEqual([]);
		expect(
			getListingThumbnailUrls({
				thumbnailUrls: ['', '  '],
				thumbnailUrl: '',
			})
		).toEqual([]);
	});

	it('dedupes duplicate urls', () => {
		expect(
			getListingThumbnailUrls({
				thumbnailUrls: [
					'https://a.test/1.jpg',
					'https://a.test/1.jpg',
					'https://a.test/2.jpg',
				],
			})
		).toEqual(['https://a.test/1.jpg', 'https://a.test/2.jpg']);
	});
});
