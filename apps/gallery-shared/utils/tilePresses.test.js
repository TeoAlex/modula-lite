/*
 * Seam: a tile's presses decide whether a double-click opens its panel.
 * Only two presses that each stayed put count; a press that moved the tile
 * (drag, resize) or ended off the tile does not.
 */
import {
	INITIAL_TILE_PRESSES,
	TILE_CLICK_SLOP_PX,
	isStillDoubleClick,
	tilePressDown,
	tilePressUp,
} from './tilePresses';

const at = (clientX, clientY) => ({ clientX, clientY });

/**
 * @param {Object} presses Tracker state.
 * @param {Object} down    Pointer down point.
 * @param {Object} up      Pointer up point.
 * @return {Object} State after the press.
 */
function press(presses, down, up = down) {
	return tilePressUp(tilePressDown(presses, down), up);
}

describe('tile presses', () => {
	it('a double-click of two presses that stayed put opens', () => {
		let presses = press(INITIAL_TILE_PRESSES, at(10, 10));
		presses = press(presses, at(11, 10));

		expect(isStillDoubleClick(presses, {})).toBe(true);
	});

	it('a press within the slop still counts as staying put', () => {
		let presses = press(INITIAL_TILE_PRESSES, at(10, 10));
		presses = press(presses, at(10, 10), at(10 + TILE_CLICK_SLOP_PX, 10));

		expect(isStillDoubleClick(presses, {})).toBe(true);
	});

	it('a drag as either press of the pair does not open', () => {
		const dragged = press(INITIAL_TILE_PRESSES, at(10, 10), at(60, 40));
		expect(isStillDoubleClick(press(dragged, at(60, 40)), {})).toBe(false);

		const still = press(INITIAL_TILE_PRESSES, at(10, 10));
		expect(
			isStillDoubleClick(press(still, at(10, 10), at(10, 30)), {})
		).toBe(false);
	});

	it('earlier still presses do not make up for a drag in the pair', () => {
		let presses = press(INITIAL_TILE_PRESSES, at(10, 10));
		presses = press(presses, at(10, 10));
		presses = press(presses, at(10, 10), at(80, 10));
		presses = press(presses, at(80, 10));

		expect(isStillDoubleClick(presses, {})).toBe(false);
	});

	it('a press released off the tile, or cancelled, does not count', () => {
		const releasedElsewhere = tilePressDown(
			press(INITIAL_TILE_PRESSES, at(10, 10)),
			at(10, 10)
		);
		expect(
			isStillDoubleClick(press(releasedElsewhere, at(10, 10)), {})
		).toBe(false);

		// The tile resets to the initial presses on `pointercancel`.
		expect(
			isStillDoubleClick(press(INITIAL_TILE_PRESSES, at(10, 10)), {})
		).toBe(false);
	});

	it('a modified double-click is left to multi-select', () => {
		let presses = press(INITIAL_TILE_PRESSES, at(10, 10));
		presses = press(presses, at(10, 10));

		expect(isStillDoubleClick(presses, { shiftKey: true })).toBe(false);
		expect(isStillDoubleClick(presses, { metaKey: true })).toBe(false);
		expect(isStillDoubleClick(presses, { ctrlKey: true })).toBe(false);
	});
});
