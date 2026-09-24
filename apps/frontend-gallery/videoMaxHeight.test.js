/**
 * Seam: Beta Video wrap max-height CSS — cap player+playlist; shrink player when
 * playlist is below so the strip stays inside the capped wrap.
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';

const videoGalleryScss = fs.readFileSync(
	path.join(__dirname, '_video-gallery.scss'),
	'utf8'
);

describe('Beta Video gallery max-height', () => {
	it('caps the player+playlist wrap via CSS variable (default 100vh)', () => {
		expect(videoGalleryScss).toMatch(
			/\.modula-video-player-wrap\s*\{[^}]*max-height:\s*var\(--modula-video-max-height,\s*100vh\)/s
		);
		expect(videoGalleryScss).toMatch(
			/\.modula-video-player-wrap\s*\{[^}]*overflow:\s*hidden/s
		);
	});

	it('lets the main player shrink when the playlist is below', () => {
		const mainRule =
			/\.modula-video-player-wrap\.playlist_bottom \.modula-video-main-item\s*\{[^}]+\}/s;
		expect(videoGalleryScss).toMatch(mainRule);
		const mainBody = videoGalleryScss.match(mainRule)[0];
		expect(mainBody).toMatch(/flex:\s*1\s+1\s+auto/);
		expect(mainBody).toMatch(/min-height:\s*0/);

		const aspectRule =
			/\.modula-video-player-wrap\.playlist_bottom \.modula-video-main-item-aspect\s*\{[^}]+\}/s;
		expect(videoGalleryScss).toMatch(aspectRule);
		const aspectBody = videoGalleryScss.match(aspectRule)[0];
		expect(aspectBody).toMatch(/padding-top:\s*0/);
		expect(aspectBody).toMatch(/max-height:\s*100%/);
		expect(aspectBody).toMatch(/aspect-ratio:\s*16\s*\/\s*9/);

		const itemsWrapRule =
			/\.modula-video-player-wrap\.playlist_bottom \.modula-video-items-wrap\s*\{[^}]*flex:\s*0\s+0\s+auto/s;
		expect(videoGalleryScss).toMatch(itemsWrapRule);
	});

	it('keeps playlist_right side thumbs scrollable inside the capped wrap', () => {
		expect(videoGalleryScss).toMatch(
			/\.modula-video-player-wrap\.playlist_right \.modula-video-main-item\s*\{[^}]*max-height:\s*100%/s
		);
		expect(videoGalleryScss).toMatch(
			/\.modula-video-player-wrap\.playlist_right \.modula-video-items\s*\{[^}]*overflow-y:\s*auto/s
		);
	});
});
