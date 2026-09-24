/**
 * Seam: Beta Video playlist CSS hides the native scrollbar when the
 * scrollbar-hidden modifier is present (side and bottom overflow strips).
 *
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';

const videoGalleryScss = fs.readFileSync(
	path.join(__dirname, '_video-gallery.scss'),
	'utf8'
);

describe('Beta Video playlist scrollbar chrome CSS', () => {
	it('hides native scrollbars on the scrollbar-hidden playlist strip', () => {
		const rule =
			/\.modula-video-items--scrollbar-hidden\s*\{[^}]+\}/s;
		expect(videoGalleryScss).toMatch(rule);
		const body = videoGalleryScss.match(rule)[0];
		expect(body).toMatch(/scrollbar-width:\s*none/);
	});

	it('hides webkit scrollbars for the scrollbar-hidden modifier', () => {
		expect(videoGalleryScss).toMatch(
			/\.modula-video-items--scrollbar-hidden::-webkit-scrollbar\s*\{[^}]*display:\s*none/s
		);
	});
});
