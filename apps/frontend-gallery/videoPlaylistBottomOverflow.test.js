/**
 * Seam: Beta Video playlist_bottom CSS must contain horizontal overflow
 * inside the strip (page must not gain horizontal scroll at width 100%).
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';

const videoGalleryScss = fs.readFileSync(
	path.join(__dirname, '_video-gallery.scss'),
	'utf8'
);

describe('Beta Video playlist_bottom overflow containment', () => {
	it('keeps the bottom player wrap within the gallery root width', () => {
		expect(videoGalleryScss).toMatch(
			/\.modula-video-player-wrap\.playlist_bottom\s*\{[^}]*max-width:\s*100%[^}]*min-width:\s*0/s
		);
	});

	it('lets overflow thumbs scroll inside the bottom strip, not widen the page', () => {
		const itemsRule =
			/\.modula-video-player-wrap\.playlist_bottom \.modula-video-items\s*\{[^}]+\}/s;
		expect(videoGalleryScss).toMatch(itemsRule);
		const itemsBody = videoGalleryScss.match(itemsRule)[0];
		expect(itemsBody).toMatch(/overflow-x:\s*auto/);
		expect(itemsBody).toMatch(/min-width:\s*0/);
		expect(itemsBody).toMatch(/max-width:\s*100%/);

		// Shared `.modula-video-items .modula-video-item { width: 100% }` is for
		// the side column; bottom row items must not inherit that width.
		const itemRule =
			/\.modula-video-player-wrap\.playlist_bottom \.modula-video-item\s*\{[^}]+\}/s;
		expect(videoGalleryScss).toMatch(itemRule);
		const itemBody = videoGalleryScss.match(itemRule)[0];
		expect(itemBody).toMatch(/width:\s*auto/);
		expect(itemBody).toMatch(/min-width:\s*0/);
	});

	it('leaves playlist_right as a side column with absolute overflowing thumbs', () => {
		expect(videoGalleryScss).toMatch(
			/\.modula-video-player-wrap\.playlist_right \.modula-video-items\s*\{[^}]*position:\s*absolute[^}]*overflow-y:\s*auto/s
		);
	});
});
