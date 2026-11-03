/**
 * Seam: "Start playing by itself" on grid tiles follows Preview on hover;
 * the Video gallery's main player keeps its own autoplay.
 *
 * @jest-environment node
 */

import {
	normalizeVideoGalleryItem,
	resolveTileAutoplayThumbnail,
} from './videoGalleryModel';

const hostedVideo = { video_url: 'https://example.com/clip.mp4' };

describe('resolveTileAutoplayThumbnail', () => {
	it('plays the tile when hover preview and autoplay are on', () => {
		expect(
			resolveTileAutoplayThumbnail(hostedVideo, {
				previewVideo: true,
				autoplayThumbnail: true,
			})
		).toBe(true);
	});

	it('does not play the tile while hover preview is off', () => {
		expect(
			resolveTileAutoplayThumbnail(hostedVideo, {
				previewVideo: false,
				autoplayThumbnail: true,
			})
		).toBe(false);
	});

	it('ignores a per-image override while hover preview is off', () => {
		expect(
			resolveTileAutoplayThumbnail(
				{ ...hostedVideo, autoplay_thumbnail: '1' },
				{ previewVideo: false, autoplayThumbnail: false }
			)
		).toBe(false);
	});

	it('keeps per-image overrides while hover preview is on', () => {
		const settings = { previewVideo: true, autoplayThumbnail: false };
		expect(
			resolveTileAutoplayThumbnail(
				{ ...hostedVideo, autoplay_thumbnail: '1' },
				settings
			)
		).toBe(true);
		expect(
			resolveTileAutoplayThumbnail(
				{ ...hostedVideo, autoplay_thumbnail: '0' },
				{ ...settings, autoplayThumbnail: true }
			)
		).toBe(false);
	});
});

describe('Video gallery main player', () => {
	it('autoplays without hover preview', () => {
		const video = normalizeVideoGalleryItem(hostedVideo, {
			video: { previewVideo: false, autoplayThumbnail: true },
		});
		expect(video.autoplayThumbnail).toBe(true);
	});
});
