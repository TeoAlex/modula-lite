/**
 * Seam: custom-grid span floor — gallery default 2×2; callers may lower via config.
 *
 * @package
 */

import {
	CUSTOM_GRID_MIN_TILE_H,
	CUSTOM_GRID_MIN_TILE_W,
	buildCustomGridRglLayout,
	finalizeCustomGridRglCell,
	getItemGridSpan,
} from './customGridLayout';

describe('customGridLayout min tile', () => {
	it('defaults floor to gallery 2×2', () => {
		expect(CUSTOM_GRID_MIN_TILE_W).toBe(2);
		expect(CUSTOM_GRID_MIN_TILE_H).toBe(2);
		expect(getItemGridSpan({ width: 1, height: 1 }, 12)).toEqual({
			w: 2,
			h: 2,
		});
		const cell = finalizeCustomGridRglCell(
			{ i: 'a', x: 0, y: 0, w: 1, h: 1 },
			12
		);
		expect(cell.w).toBe(2);
		expect(cell.h).toBe(2);
		expect(cell.minW).toBe(2);
		expect(cell.minH).toBe(2);
	});

	it('honours config minTileW/minTileH of 1 for albums-style floors', () => {
		const min = { minTileW: 1, minTileH: 1 };
		expect(getItemGridSpan({ width: 1, height: 1 }, 3, min)).toEqual({
			w: 1,
			h: 1,
		});
		const cell = finalizeCustomGridRglCell(
			{ i: 'a', x: 0, y: 0, w: 1, h: 1 },
			3,
			min
		);
		expect(cell.w).toBe(1);
		expect(cell.h).toBe(1);
		expect(cell.minW).toBe(1);
		expect(cell.minH).toBe(1);
	});

	it('buildCustomGridRglLayout places two 1×1 members on one 3-column row', () => {
		const members = [
			{ id: 10, width: 1, height: 1, gridX: 0, gridY: 0 },
			{ id: 11, width: 1, height: 1, gridX: 1, gridY: 0 },
		];
		const { layout } = buildCustomGridRglLayout(members, 600, {
			columns: 3,
			gutter: 10,
			minTileW: 1,
			minTileH: 1,
		});
		expect(layout).toHaveLength(2);
		expect(layout[0]).toMatchObject({
			x: 0,
			y: 0,
			w: 1,
			h: 1,
			minW: 1,
			minH: 1,
		});
		expect(layout[1]).toMatchObject({
			x: 1,
			y: 0,
			w: 1,
			h: 1,
			minW: 1,
			minH: 1,
		});
	});

	it('buildCustomGridRglLayout without minTile still refuses spans below 2×2', () => {
		const members = [
			{ id: 10, width: 1, height: 1, gridX: 0, gridY: 0 },
		];
		const { layout } = buildCustomGridRglLayout(members, 600, {
			columns: 12,
			gutter: 10,
		});
		expect(layout[0]).toMatchObject({ w: 2, h: 2, minW: 2, minH: 2 });
	});
});
