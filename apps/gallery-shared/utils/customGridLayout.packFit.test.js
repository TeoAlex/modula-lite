/**
 * Seam: the custom-grid packer keeps a row that fits exactly. Tile widths stay
 * exact floats, so the last tile's left + width can land a hair over the
 * container (1000.0000000000001 at 1000px) and must not wrap.
 *
 * @package
 */

import {
	buildCustomGridPackedTiles,
	buildCustomGridRglLayout,
	packCustomGrid,
} from './customGridLayout';

const CONFIG = { columns: 12, gutter: 10 };

function unplacedTiles(count) {
	return Array.from({ length: count }, (_, idx) => ({
		id: idx + 1,
		width: 2,
		height: 2,
	}));
}

describe('customGridLayout pack fit', () => {
	it.each([1000, 1001, 1200])(
		'packs six unplaced 2×2 tiles on the first row at %ipx',
		(containerWidth) => {
			const { layout } = buildCustomGridRglLayout(
				unplacedTiles(6),
				containerWidth,
				CONFIG
			);
			expect(layout.map(({ x, y }) => [x, y])).toEqual([
				[0, 0],
				[2, 0],
				[4, 0],
				[6, 0],
				[8, 0],
				[10, 0],
			]);
		}
	);

	it('fills rows of six for sixteen unplaced 2×2 tiles at 1000px', () => {
		const { layout } = buildCustomGridRglLayout(
			unplacedTiles(16),
			1000,
			CONFIG
		);
		const tilesPerRow = layout.reduce((rows, { y }) => {
			rows[y] = (rows[y] || 0) + 1;
			return rows;
		}, {});
		expect(tilesPerRow).toEqual({ 0: 6, 2: 6, 4: 4 });
	});

	it('keeps the visitor tiles of a full row inside the container', () => {
		const { tiles } = buildCustomGridPackedTiles(
			unplacedTiles(6),
			1000,
			CONFIG
		);
		expect(tiles.every(({ top }) => top === 0)).toBe(true);
		const last = tiles[tiles.length - 1];
		expect(last.left + last.width).toBeCloseTo(1000, 6);
	});

	it('still wraps a tile that overflows the row by a pixel', () => {
		const [first, second] = packCustomGrid(
			1000,
			[
				{ width: 500, height: 100 },
				{ width: 501, height: 100 },
			],
			0
		);
		expect(first).toMatchObject({ left: 0, top: 0 });
		expect(second).toMatchObject({ left: 0, top: 100 });
	});
});
