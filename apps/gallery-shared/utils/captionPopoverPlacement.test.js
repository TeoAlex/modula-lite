/**
 * Seam: where the compact caption popover panel goes next to the pointer.
 */

import { placeCaptionPanel } from './captionPopoverPlacement';

const VIEWPORT = { width: 1000, height: 800 };
const SIZE = { width: 200, height: 100 };

describe('placeCaptionPanel', () => {
	it('sits below and right of the pointer when there is room', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 100, y: 100 },
				size: SIZE,
				viewport: VIEWPORT,
			})
		).toEqual({ left: 114, top: 114 });
	});

	it('flips left and above near the bottom-right corner', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 900, y: 750 },
				size: SIZE,
				viewport: VIEWPORT,
			})
		).toEqual({ left: 686, top: 636 });
	});

	it('takes the next corner when the first would cover the share button', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 500, y: 400 },
				size: SIZE,
				viewport: VIEWPORT,
				avoid: [{ left: 600, top: 450, right: 632, bottom: 482 }],
			})
		).toEqual({ left: 286, top: 414 });
	});

	it('keeps the first corner that fits when every corner covers the share button', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 500, y: 400 },
				size: SIZE,
				viewport: VIEWPORT,
				avoid: [{ left: 0, top: 0, right: 1000, bottom: 800 }],
			})
		).toEqual({ left: 514, top: 414 });
	});

	it('shifts inside the viewport when no corner around the pointer fits', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 100, y: 300 },
				size: { width: 200, height: 500 },
				viewport: { width: 1000, height: 600 },
			})
		).toEqual({ left: 114, top: 92 });
	});

	it('still flips to the side that fits while shifting vertically', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 900, y: 300 },
				size: { width: 200, height: 500 },
				viewport: { width: 1000, height: 600 },
			})
		).toEqual({ left: 686, top: 92 });
	});

	it('pins a panel wider than the viewport to the left margin', () => {
		expect(
			placeCaptionPanel({
				pointer: { x: 150, y: 100 },
				size: { width: 320, height: 100 },
				viewport: { width: 300, height: 800 },
			})
		).toEqual({ left: 8, top: 114 });
	});
});
