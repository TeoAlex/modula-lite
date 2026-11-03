import { placeTooltip, TOOLTIP_GAP } from './placeTooltip';

const VIEWPORT = { width: 1200, height: 800 };
const SIZE = { width: 200, height: 60 };

/**
 * @param {number} left
 * @param {number} top
 * @return {{ top: number, bottom: number, left: number, right: number }} A 20px trigger's rect.
 */
const triggerAt = (left, top) => ({
	top,
	bottom: top + 20,
	left,
	right: left + 20,
});

describe('placeTooltip', () => {
	it('centres the tip under its trigger', () => {
		expect(placeTooltip(triggerAt(500, 100), SIZE, VIEWPORT)).toEqual({
			top: 120 + TOOLTIP_GAP,
			left: 410,
		});
	});

	it('opens above a trigger at the window foot', () => {
		expect(placeTooltip(triggerAt(500, 760), SIZE, VIEWPORT)).toEqual({
			top: 760 - TOOLTIP_GAP - 60,
			left: 410,
		});
	});

	it('stays inside the window at either edge', () => {
		expect(placeTooltip(triggerAt(0, 100), SIZE, VIEWPORT).left).toBe(8);
		expect(placeTooltip(triggerAt(1180, 100), SIZE, VIEWPORT).left).toBe(
			1200 - 8 - 200
		);
	});
});
