/**
 * Seam: where the upsell popover sits next to the row or pill that opened it.
 */
import { placeUpsellPopover } from './placeUpsellPopover';

const VIEWPORT = { width: 1280, height: 800 };
const SIZE = { width: 400, height: 120 };

/**
 * @param {number} left
 * @param {number} top
 * @return {{ top: number, bottom: number, left: number, right: number }} A 40×20 pill.
 */
const pill = (left, top) => ({
	top,
	bottom: top + 20,
	left,
	right: left + 40,
});

describe('placeUpsellPopover', () => {
	it('opens under the anchor, right edges lined up', () => {
		expect(placeUpsellPopover(pill(600, 200), SIZE, VIEWPORT)).toEqual({
			top: 228,
			left: 240,
		});
	});

	it('opens above the anchor near the window foot', () => {
		expect(placeUpsellPopover(pill(600, 700), SIZE, VIEWPORT)).toEqual({
			top: 572,
			left: 240,
		});
	});

	it('stays inside the window beside an anchor at its left edge', () => {
		expect(placeUpsellPopover(pill(20, 200), SIZE, VIEWPORT).left).toBe(16);
	});

	it('centres in the window without an anchor', () => {
		expect(placeUpsellPopover(null, SIZE, VIEWPORT)).toEqual({
			top: 340,
			left: 440,
		});
	});
});
