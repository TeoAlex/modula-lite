import { placePopover } from './placePopover';

const VIEWPORT = { width: 1440, height: 900 };

/**
 * @param {number} top
 * @param {number} left
 * @return {{ top: number, bottom: number, left: number, right: number }} A 32×190 trigger's rect.
 */
const trigger = (top, left) => ({
	top,
	bottom: top + 32,
	left,
	right: left + 190,
});

describe('popover placement', () => {
	it('opens under the trigger, start edges lined up, when it fits', () => {
		expect(
			placePopover(
				trigger(100, 300),
				{ width: 220, height: 300 },
				VIEWPORT
			)
		).toEqual({ top: 138, left: 300, maxHeight: 754, side: 'bottom' });
	});

	it('lines up the end edges with align end', () => {
		const placement = placePopover(
			trigger(100, 300),
			{ width: 220, height: 300 },
			VIEWPORT,
			{ align: 'end' }
		);

		expect(placement.left).toBe(270);
	});

	it('flips above when only the top has room for it', () => {
		expect(
			placePopover(
				trigger(700, 300),
				{ width: 220, height: 400 },
				VIEWPORT
			)
		).toEqual({ top: 294, left: 300, maxHeight: 686, side: 'top' });
	});

	it('opens the Hover effect menu above its trigger near the foot', () => {
		// 614px tall, its trigger at 649px: 205px below, 635px above.
		expect(
			placePopover(
				trigger(649, 287),
				{ width: 220, height: 614 },
				VIEWPORT
			)
		).toEqual({ top: 29, left: 287, maxHeight: 635, side: 'top' });
	});

	it('takes the roomier side and scrolls inside when neither side fits', () => {
		expect(
			placePopover(
				trigger(649, 287),
				{ width: 220, height: 1000 },
				VIEWPORT
			)
		).toEqual({ top: 8, left: 287, maxHeight: 635, side: 'top' });
	});

	it('stays below and scrolls when below is the roomier side', () => {
		expect(
			placePopover(
				trigger(200, 300),
				{ width: 220, height: 900 },
				VIEWPORT
			)
		).toEqual({ top: 238, left: 300, maxHeight: 654, side: 'bottom' });
	});

	it('keeps a side=top panel above when it fits there', () => {
		expect(
			placePopover(
				trigger(840, 20),
				{ width: 220, height: 120 },
				VIEWPORT,
				{ side: 'top' }
			)
		).toEqual({ top: 714, left: 20, maxHeight: 826, side: 'top' });
	});

	it('stays inside the window at its edges', () => {
		expect(
			placePopover(
				trigger(100, 1350),
				{ width: 220, height: 100 },
				VIEWPORT
			).left
		).toBe(1212);
		expect(
			placePopover(
				trigger(100, 0),
				{ width: 220, height: 100 },
				VIEWPORT,
				{ align: 'end' }
			).left
		).toBe(8);
	});
});
