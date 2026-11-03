import { placePopover } from './placePopover';

/** A 1440×900 window with nothing cutting it down. */
const WINDOW = { top: 0, left: 0, right: 1440, bottom: 900 };

/** The settings panel's scroll area, under the 125px of top bar and search. */
const SETTINGS_SCROLL = { top: 125, left: 112, right: 511, bottom: 900 };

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
			placePopover(trigger(100, 300), { width: 220, height: 300 }, WINDOW)
		).toEqual({
			top: 138,
			left: 300,
			maxHeight: 754,
			side: 'bottom',
			hidden: false,
		});
	});

	it('lines up the end edges with align end', () => {
		const placement = placePopover(
			trigger(100, 300),
			{ width: 220, height: 300 },
			WINDOW,
			{ align: 'end' }
		);

		expect(placement.left).toBe(270);
	});

	it('flips above when only the top has room for it', () => {
		expect(
			placePopover(trigger(700, 300), { width: 220, height: 400 }, WINDOW)
		).toMatchObject({ top: 294, maxHeight: 686, side: 'top' });
	});

	it('opens the Hover effect menu above its trigger, below the top bar', () => {
		// 614px tall, its trigger at 649px: 205px below, 510px above the
		// settings panel's scroll area, so it opens up and scrolls inside.
		expect(
			placePopover(
				trigger(649, 287),
				{ width: 220, height: 614 },
				SETTINGS_SCROLL
			)
		).toEqual({
			top: 133,
			left: 283,
			maxHeight: 510,
			side: 'top',
			hidden: false,
		});
	});

	it('takes the roomier side and scrolls inside when neither side fits', () => {
		expect(
			placePopover(
				trigger(649, 287),
				{ width: 220, height: 1000 },
				WINDOW
			)
		).toMatchObject({ top: 8, maxHeight: 635, side: 'top' });
	});

	it('stays below and scrolls when below is the roomier side', () => {
		expect(
			placePopover(trigger(200, 300), { width: 220, height: 900 }, WINDOW)
		).toMatchObject({ top: 238, maxHeight: 654, side: 'bottom' });
	});

	it('keeps a side=top panel above when it fits there', () => {
		expect(
			placePopover(
				trigger(840, 20),
				{ width: 220, height: 120 },
				WINDOW,
				{ side: 'top' }
			)
		).toMatchObject({ top: 714, maxHeight: 826, side: 'top' });
	});

	it('stays inside its bounds at their edges', () => {
		expect(
			placePopover(
				trigger(100, 1350),
				{ width: 220, height: 100 },
				WINDOW
			).left
		).toBe(1212);
		expect(
			placePopover(trigger(100, 0), { width: 220, height: 100 }, WINDOW, {
				align: 'end',
			}).left
		).toBe(8);
	});

	it('starts at the left margin when it is wider than its bounds', () => {
		expect(
			placePopover(
				trigger(100, 150),
				{ width: 600, height: 100 },
				SETTINGS_SCROLL
			).left
		).toBe(120);
	});

	it('hides while its trigger is scrolled out of its bounds', () => {
		expect(
			placePopover(
				trigger(60, 287),
				{ width: 220, height: 200 },
				SETTINGS_SCROLL
			).hidden
		).toBe(true);
		expect(
			placePopover(
				trigger(110, 287),
				{ width: 220, height: 200 },
				SETTINGS_SCROLL
			).hidden
		).toBe(false);
	});

	it('has no room on a side its trigger touches', () => {
		expect(
			placePopover(
				trigger(868, 20),
				{ width: 220, height: 100 },
				WINDOW,
				{ side: 'bottom' }
			)
		).toMatchObject({ side: 'top', maxHeight: 854 });
	});
});
