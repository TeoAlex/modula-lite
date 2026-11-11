import { visibleBounds } from './visibleBounds';

/** A 1440×1000 window. */
const doc = {
	documentElement: { clientWidth: 1440, clientHeight: 1000 },
};

/**
 * A scroll container as `visibleBounds` measures it.
 *
 * @param {{ top: number, bottom: number, left: number, right: number }} box
 * @param {{ scrollHeight: number, clientHeight: number }}               content
 * @return {Object} The container stand-in.
 */
const container = (box, content) => ({
	getBoundingClientRect: () => box,
	...content,
});

describe('popover visible bounds', () => {
	it('is the window when the trigger has no scroll container', () => {
		expect(visibleBounds([], doc)).toEqual({
			top: 0,
			left: 0,
			right: 1440,
			bottom: 1000,
		});
	});

	it('is cut down to a container that scrolls up and down', () => {
		// The settings panel's scroll area, taller content than its box.
		const settingsScroll = container(
			{ top: 125, left: 112, right: 511, bottom: 1000 },
			{ scrollHeight: 2400, clientHeight: 875 }
		);

		expect(visibleBounds([settingsScroll], doc)).toEqual({
			top: 125,
			left: 112,
			right: 511,
			bottom: 1000,
		});
	});

	it('keeps the window height for a container that only scrolls sideways', () => {
		// The Content listing's table, two rows tall: `overflow-x: auto`
		// makes it a scroll container on both axes, but nothing in it can
		// scroll up or down, so the ⋮ menu may open past its foot.
		const listingTable = container(
			{ top: 300, left: 180, right: 1400, bottom: 460 },
			{ scrollHeight: 160, clientHeight: 160 }
		);

		expect(visibleBounds([listingTable], doc)).toEqual({
			top: 0,
			left: 180,
			right: 1400,
			bottom: 1000,
		});
	});

	it('takes the height from the nearest container that scrolls up and down', () => {
		const listingTable = container(
			{ top: 300, left: 180, right: 1400, bottom: 460 },
			{ scrollHeight: 160, clientHeight: 160 }
		);
		const dialogBody = container(
			{ top: 100, left: 160, right: 1420, bottom: 800 },
			{ scrollHeight: 1200, clientHeight: 700 }
		);

		expect(visibleBounds([listingTable, dialogBody], doc)).toEqual({
			top: 100,
			left: 180,
			right: 1400,
			bottom: 800,
		});
	});
});
