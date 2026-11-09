/**
 * Seam: the Bento layout engine (spec .scratch/bento-gallery, testing seam 1).
 * Everything is asserted through `layoutBento`, the module's one entry point:
 * where each tile sits and how many cells it spans.
 */

import { layoutBento } from './bentoLayout';

const SQUARE = 1;
const LANDSCAPE = 1.5;
const PORTRAIT = 0.6;

/**
 * @param {number} ratio
 * @return {{ kind: string, ratio: number }} An image item.
 */
function image(ratio) {
	return { kind: 'image', ratio };
}

/**
 * @param {number} count
 * @return {Array<{ kind: string, ratio: number }>} Square images.
 */
function squares(count) {
	return Array.from({ length: count }, () => image(SQUARE));
}

/**
 * The spans of one tile, with enough square items after it that the grid
 * closes far below it (closing only reshapes the last rows).
 *
 * @param {Object[]} leading   Items up to and including the one under test.
 * @param {number}   [columns]
 * @return {{ colSpan: number, rowSpan: number }} Spans of the last leading item.
 */
function spansOfLast(leading, columns = 6) {
	const { tiles } = layoutBento([...leading, ...squares(30)], { columns });
	const { colSpan, rowSpan } = tiles[leading.length - 1];
	return { colSpan, rowSpan };
}

const SMALL = { colSpan: 1, rowSpan: 1 };
const WIDE = { colSpan: 2, rowSpan: 1 };
const TALL = { colSpan: 1, rowSpan: 2 };
const LARGE = { colSpan: 2, rowSpan: 2 };

describe('layoutBento wanted shapes', () => {
	it('makes the first item large whatever its ratio', () => {
		expect(spansOfLast([image(SQUARE)])).toEqual(LARGE);
		expect(spansOfLast([image(LANDSCAPE)])).toEqual(LARGE);
		expect(spansOfLast([image(PORTRAIT)])).toEqual(LARGE);
	});

	it('makes every sixth item large (indexes 6 and 12)', () => {
		expect(spansOfLast(squares(7))).toEqual(LARGE);
		expect(spansOfLast(squares(13))).toEqual(LARGE);
		expect(spansOfLast(squares(8))).toEqual(SMALL);
	});

	it('makes a landscape image wide from a ratio of 1.3', () => {
		expect(spansOfLast([image(SQUARE), image(1.3)])).toEqual(WIDE);
		expect(spansOfLast([image(SQUARE), image(LANDSCAPE)])).toEqual(WIDE);
		expect(spansOfLast([image(SQUARE), image(1.29)])).toEqual(SMALL);
	});

	it('makes a portrait image tall up to a ratio of 0.77', () => {
		expect(spansOfLast([image(SQUARE), image(0.77)])).toEqual(TALL);
		expect(spansOfLast([image(SQUARE), image(PORTRAIT)])).toEqual(TALL);
		expect(spansOfLast([image(SQUARE), image(0.78)])).toEqual(SMALL);
	});

	it('makes a near-square image small', () => {
		expect(spansOfLast([image(SQUARE), image(SQUARE)])).toEqual(SMALL);
	});

	it('counts an unknown ratio as square', () => {
		[undefined, null, 0, -2, NaN, Infinity, 'wide'].forEach((ratio) => {
			expect(spansOfLast([image(SQUARE), image(ratio)])).toEqual(SMALL);
		});
		expect(spansOfLast([image(SQUARE), { kind: 'image' }])).toEqual(SMALL);
	});

	it('shapes a video from its poster ratio like an image', () => {
		const video = (ratio) => ({ kind: 'video', ratio });
		expect(spansOfLast([image(SQUARE), video(LANDSCAPE)])).toEqual(WIDE);
		expect(spansOfLast([image(SQUARE), video(PORTRAIT)])).toEqual(TALL);
	});

	it('makes a content block or shortcode wide, also on the rhythm', () => {
		const block = { kind: 'content_block', ratio: PORTRAIT };
		const shortcode = { kind: 'shortcode' };
		expect(spansOfLast([image(SQUARE), block])).toEqual(WIDE);
		expect(spansOfLast([image(SQUARE), shortcode])).toEqual(WIDE);
		expect(spansOfLast([block])).toEqual(WIDE);
		expect(spansOfLast([...squares(6), shortcode])).toEqual(WIDE);
	});
});

describe('layoutBento fitting', () => {
	it('places tiles row-major at the first free cell', () => {
		const { tiles } = layoutBento(
			[image(SQUARE), image(PORTRAIT), image(SQUARE), ...squares(20)],
			{ columns: 4 }
		);
		expect(tiles.slice(0, 4)).toEqual([
			{ column: 0, row: 0, ...LARGE },
			{ column: 2, row: 0, ...TALL },
			{ column: 3, row: 0, ...SMALL },
			{ column: 3, row: 1, ...SMALL },
		]);
	});

	it('shrinks a wide tile that would leave the grid to small', () => {
		const { tiles } = layoutBento(
			[image(SQUARE), image(LANDSCAPE), ...squares(20)],
			{ columns: 3 }
		);
		expect(tiles[1]).toEqual({ column: 2, row: 0, ...SMALL });
	});

	it('shrinks a large tile in the last track to tall', () => {
		// 3 tracks: large, small, small, wide, small, wide, then index 6 lands
		// in the last track.
		const leading = [
			image(SQUARE),
			image(SQUARE),
			image(SQUARE),
			image(LANDSCAPE),
			image(SQUARE),
			image(LANDSCAPE),
			image(SQUARE),
		];
		const { tiles } = layoutBento([...leading, ...squares(20)], {
			columns: 3,
		});
		expect(tiles[5]).toEqual({ column: 0, row: 3, ...WIDE });
		expect(tiles[6]).toEqual({ column: 2, row: 3, ...TALL });
	});

	it('shrinks a large tile blocked by a tall tile hanging from the row above to tall', () => {
		// 4 tracks: index 4 is tall in the last track, index 6 lands beside it.
		const leading = [
			image(SQUARE),
			image(SQUARE),
			image(SQUARE),
			image(SQUARE),
			image(PORTRAIT),
			image(LANDSCAPE),
			image(SQUARE),
		];
		const { tiles } = layoutBento([...leading, ...squares(20)], {
			columns: 4,
		});
		expect(tiles[4]).toEqual({ column: 3, row: 1, ...TALL });
		expect(tiles[6]).toEqual({ column: 2, row: 2, ...TALL });
	});

	it('shrinks a content block that would leave the grid to small', () => {
		const block = { kind: 'content_block' };
		const { tiles } = layoutBento([image(SQUARE), block, ...squares(20)], {
			columns: 3,
		});
		expect(tiles[1]).toEqual({ column: 2, row: 0, ...SMALL });
	});

	it('returns no tiles and no rows for no items', () => {
		expect(layoutBento([], { columns: 4 })).toEqual({ tiles: [], rows: 0 });
		expect(layoutBento(undefined, { columns: 4 })).toEqual({
			tiles: [],
			rows: 0,
		});
	});

	it('uses at least two tracks', () => {
		[undefined, 0, 1, -3, NaN, '1'].forEach((columns) => {
			expect(layoutBento(squares(12), { columns })).toEqual(
				layoutBento(squares(12), { columns: 2 })
			);
		});
		expect(layoutBento(squares(12))).toEqual(
			layoutBento(squares(12), { columns: 2 })
		);
	});
});

/**
 * Deterministic pseudo-random ratios (fixed-seed LCG), so the sets are mixed
 * but identical on every run.
 *
 * @param {number} count
 * @param {number} seed
 * @return {number[]} Ratios in [0.4, 2.5).
 */
function seededRatios(count, seed) {
	let state = seed;
	return Array.from({ length: count }, () => {
		state = (state * 1103515245 + 12345) % 2147483648;
		return 0.4 + (state / 2147483648) * 2.1;
	});
}

const MAX_ITEMS = 40;
const RATIO_CYCLE = [1.5, 0.6, 1, 2.2, 0.7, 1.1, 1.35, 0.5, 0.9];

/** Item sets the invariants run over, each `MAX_ITEMS` long. */
const ITEM_SETS = {
	'mixed ratios with blocks and shortcodes': Array.from(
		{ length: MAX_ITEMS },
		(_, i) => {
			if (i % 7 === 3) {
				return { kind: 'content_block' };
			}
			if (i % 11 === 5) {
				return { kind: 'shortcode' };
			}
			return image(RATIO_CYCLE[i % RATIO_CYCLE.length]);
		}
	),
	'seeded ratios (seed 7)': seededRatios(MAX_ITEMS, 7).map(image),
	'seeded ratios (seed 2026)': seededRatios(MAX_ITEMS, 2026).map(image),
	'all landscape': Array.from({ length: MAX_ITEMS }, () => image(LANDSCAPE)),
	'all portrait': Array.from({ length: MAX_ITEMS }, () => image(PORTRAIT)),
	'all square': squares(MAX_ITEMS),
	'only content blocks': Array.from({ length: MAX_ITEMS }, () => ({
		kind: 'content_block',
	})),
};

const TRACK_COUNTS = [2, 3, 4, 5, 6];

/**
 * Problems with a layout as a closed bento grid, as readable strings.
 *
 * @param {{ tiles: Object[], rows: number }} layout
 * @param {number}                            columns
 * @return {string[]} Empty when every cell of columns × rows is covered once.
 */
function closedGridProblems({ tiles, rows }, columns) {
	const coverage = Array.from({ length: rows * columns }, () => 0);
	const problems = [];
	tiles.forEach((tile, index) => {
		const inside =
			tile.column >= 0 &&
			tile.row >= 0 &&
			tile.colSpan >= 1 &&
			tile.rowSpan >= 1 &&
			tile.column + tile.colSpan <= columns &&
			tile.row + tile.rowSpan <= rows;
		if (!inside) {
			problems.push(`tile ${index} leaves the grid`);
			return;
		}
		for (let r = tile.row; r < tile.row + tile.rowSpan; r++) {
			for (let c = tile.column; c < tile.column + tile.colSpan; c++) {
				coverage[r * columns + c]++;
			}
		}
	});
	coverage.forEach((count, cell) => {
		if (count !== 1) {
			problems.push(`cell ${cell} covered ${count} times`);
		}
	});
	return problems;
}

/**
 * @param {Object[]} tiles
 * @param {number}   columns
 * @return {boolean} Whether tile origins increase row-major in input order.
 */
function originsFollowInputOrder(tiles, columns) {
	const origins = tiles.map((tile) => tile.row * columns + tile.column);
	return origins.every((origin, i) => i === 0 || origin > origins[i - 1]);
}

describe.each(Object.entries(ITEM_SETS))(
	'layoutBento invariants: %s',
	(_, set) => {
		it.each(TRACK_COUNTS)(
			'closes the grid in input order for 1..40 items on %i tracks',
			(columns) => {
				for (let count = 1; count <= MAX_ITEMS; count++) {
					const layout = layoutBento(set.slice(0, count), {
						columns,
					});
					expect({
						count,
						problems: closedGridProblems(layout, columns),
					}).toEqual({
						count,
						problems: [],
					});
					expect(layout.tiles).toHaveLength(count);
					expect({
						count,
						inOrder: originsFollowInputOrder(layout.tiles, columns),
					}).toEqual({ count, inOrder: true });
				}
			}
		);

		it.each(TRACK_COUNTS)(
			'changes only tiles in the last two rows when items are appended, on %i tracks',
			(columns) => {
				const layouts = [];
				for (let count = 1; count <= MAX_ITEMS; count++) {
					layouts.push(layoutBento(set.slice(0, count), { columns }));
				}
				layouts.forEach((before, i) => {
					// Origins run in input order, so the tiles above the last two
					// rows are a prefix of the tiles.
					const kept = before.tiles.filter(
						(tile) => tile.row < before.rows - 2
					);
					layouts.slice(i + 1).forEach((after) => {
						expect(after.tiles.slice(0, kept.length)).toEqual(kept);
					});
				});
			}
		);

		it('gives the same layout on every call', () => {
			expect(layoutBento(set, { columns: 4 })).toEqual(
				layoutBento(set, { columns: 4 })
			);
		});
	}
);

describe('layoutBento short galleries keep the large tile', () => {
	it('widens a single item across the tracks and keeps it two rows high', () => {
		expect(layoutBento([image(LANDSCAPE)], { columns: 4 })).toEqual({
			tiles: [{ column: 0, row: 0, colSpan: 4, rowSpan: 2 }],
			rows: 2,
		});
		expect(layoutBento([image(PORTRAIT)], { columns: 2 })).toEqual({
			tiles: [{ column: 0, row: 0, ...LARGE }],
			rows: 2,
		});
	});

	it('closes two items on 4 tracks as two large tiles', () => {
		[SQUARE, LANDSCAPE, PORTRAIT].forEach((ratio) => {
			expect(
				layoutBento([image(SQUARE), image(ratio)], { columns: 4 })
			).toEqual({
				tiles: [
					{ column: 0, row: 0, ...LARGE },
					{ column: 2, row: 0, ...LARGE },
				],
				rows: 2,
			});
		});
	});

	it('closes three items on 4 tracks in two rows', () => {
		expect(layoutBento(squares(3), { columns: 4 })).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...TALL },
				{ column: 3, row: 0, ...TALL },
			],
			rows: 2,
		});
		expect(
			layoutBento([image(SQUARE), image(PORTRAIT), image(LANDSCAPE)], {
				columns: 4,
			})
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...TALL },
				{ column: 3, row: 0, ...TALL },
			],
			rows: 2,
		});
		// The wide tile under it would hang below the large one's rows, so the
		// tall last tile is shortened and widens instead.
		expect(
			layoutBento([image(SQUARE), image(LANDSCAPE), image(PORTRAIT)], {
				columns: 4,
			})
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...WIDE },
				{ column: 2, row: 1, ...WIDE },
			],
			rows: 2,
		});
	});

	it('closes four items on 4 tracks in two rows', () => {
		expect(
			layoutBento(
				[
					image(LANDSCAPE),
					image(SQUARE),
					image(PORTRAIT),
					image(SQUARE),
				],
				{ columns: 4 }
			)
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...SMALL },
				{ column: 3, row: 0, ...TALL },
				{ column: 2, row: 1, ...SMALL },
			],
			rows: 2,
		});
		expect(
			layoutBento(
				[image(SQUARE), image(SQUARE), image(SQUARE), image(LANDSCAPE)],
				{ columns: 4 }
			)
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...SMALL },
				{ column: 3, row: 0, ...SMALL },
				{ column: 2, row: 1, ...WIDE },
			],
			rows: 2,
		});
	});

	it('closes two and three items on 3 tracks in two rows', () => {
		expect(
			layoutBento([image(SQUARE), image(LANDSCAPE)], { columns: 3 })
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...TALL },
			],
			rows: 2,
		});
		expect(
			layoutBento([image(PORTRAIT), image(SQUARE), image(LANDSCAPE)], {
				columns: 3,
			})
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...SMALL },
				{ column: 2, row: 1, ...SMALL },
			],
			rows: 2,
		});
	});

	it('keeps the large tile on 2 tracks, where it takes the whole first two rows', () => {
		expect(
			layoutBento([image(SQUARE), image(SQUARE)], { columns: 2 })
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 0, row: 2, ...WIDE },
			],
			rows: 3,
		});
		expect(
			layoutBento([image(SQUARE), image(PORTRAIT), image(SQUARE)], {
				columns: 2,
			})
		).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 0, row: 2, ...TALL },
				{ column: 1, row: 2, ...TALL },
			],
			rows: 4,
		});
	});

	it('still makes a lone content block a one-row strip, since it is never large', () => {
		expect(
			layoutBento([{ kind: 'content_block' }], { columns: 4 })
		).toEqual({
			tiles: [{ column: 0, row: 0, colSpan: 4, rowSpan: 1 }],
			rows: 1,
		});
	});
});

describe('layoutBento closing the grid', () => {
	it('widens the last tile to the end of its row', () => {
		expect(layoutBento(squares(2), { columns: 2 })).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 0, row: 2, colSpan: 2, rowSpan: 1 },
			],
			rows: 3,
		});
		expect(layoutBento(squares(4), { columns: 4 })).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...SMALL },
				{ column: 3, row: 0, ...SMALL },
				{ column: 2, row: 1, colSpan: 2, rowSpan: 1 },
			],
			rows: 2,
		});
	});

	it('shortens tall tiles onto the last row when growth alone cannot close', () => {
		// 3 tracks: index 4 is tall beside the last item; the last item is tall
		// too. Closing on its bottom row would leave a hole under index 4, which
		// starts above the last two rows, so the last item's row becomes the
		// last row: both tall tiles end on it and the last tile widens.
		const items = [
			image(SQUARE),
			image(PORTRAIT),
			image(SQUARE),
			image(SQUARE),
			image(PORTRAIT),
			image(PORTRAIT),
		];
		expect(layoutBento(items, { columns: 3 })).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...TALL },
				{ column: 0, row: 2, ...SMALL },
				{ column: 1, row: 2, ...SMALL },
				{ column: 2, row: 2, ...SMALL },
				{ column: 0, row: 3, colSpan: 3, rowSpan: 1 },
			],
			rows: 4,
		});
	});

	it('keeps a tall tile left of the last tile and shortens a large last tile', () => {
		// 3 tracks: index 3 is tall in the first track; index 6 is large beside it.
		const items = [
			image(SQUARE),
			image(SQUARE),
			image(SQUARE),
			image(PORTRAIT),
			image(SQUARE),
			image(SQUARE),
			image(SQUARE),
		];
		expect(layoutBento(items, { columns: 3 })).toEqual({
			tiles: [
				{ column: 0, row: 0, ...LARGE },
				{ column: 2, row: 0, ...SMALL },
				{ column: 2, row: 1, ...SMALL },
				{ column: 0, row: 2, ...TALL },
				{ column: 1, row: 2, ...SMALL },
				{ column: 2, row: 2, ...SMALL },
				{ column: 1, row: 3, ...WIDE },
			],
			rows: 4,
		});
	});
});
