/**
 * Seam: the color of the text outside the image (under it, or a Slider's
 * caption outside the slide), at the visitor and on the editor canvas.
 */

import {
	resolveBelowImagePreviewTextColor,
	resolveBelowImageTextColor,
} from './captionPlacement';

describe('text outside the image', () => {
	it("reads the stage's ink on the editor canvas in both appearances, the page's ink as fallback (ticket 104)", () => {
		expect(resolveBelowImagePreviewTextColor('#ffffff', 'title')).toBe(
			'var(--modula-takeover-stage-ink, #1e1e1e)'
		);
		expect(resolveBelowImagePreviewTextColor('', 'caption')).toBe(
			'var(--modula-takeover-stage-ink-muted, #50575e)'
		);
	});

	it('keeps a picked color on the editor canvas', () => {
		expect(resolveBelowImagePreviewTextColor(' #ff0000 ', 'title')).toBe(
			'#ff0000'
		);
		expect(resolveBelowImagePreviewTextColor('#000000', 'caption')).toBe(
			'#000000'
		);
	});

	it("prints the page's ink at the visitor", () => {
		expect(resolveBelowImageTextColor('#fff', '#1e1e1e')).toBe('#1e1e1e');
		expect(resolveBelowImageTextColor('white', '#50575e')).toBe('#50575e');
		expect(resolveBelowImageTextColor('#123456', '#1e1e1e')).toBe(
			'#123456'
		);
	});
});
