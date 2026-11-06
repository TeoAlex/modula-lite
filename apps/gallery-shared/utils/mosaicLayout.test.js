/**
 * Seam: the Creative gallery's mosaic engine mirrors Jetpack Tiled Gallery.
 * `mosaicLayout.parity.json` carries Jetpack's own fixture and snapshot, so
 * "same as Jetpack" is checked, not assumed.
 */

import {
	buildMosaicRows,
	layoutMosaic,
	roundConstrained,
	sizeMosaicRow,
} from './mosaicLayout';
import parity from './mosaicLayout.parity.json';

const LANDSCAPE = 1.5;
const PORTRAIT = 0.75;
const PANORAMIC = 2.5;

/**
 * @param {number[][]} rows
 * @return {number} Images the rows account for.
 */
function imagesIn(rows) {
	return rows.flat().reduce((sum, size) => sum + size, 0);
}

describe('buildMosaicRows parity with Jetpack', () => {
	it('returns the shapes of Jetpack’s ratios.js snapshot', () => {
		expect(buildMosaicRows(parity.jetpack.ratios)).toEqual(
			parity.jetpack.rows
		);
	});

	it('places every image exactly once', () => {
		const rows = buildMosaicRows(parity.jetpack.ratios);
		expect(imagesIn(rows)).toBe(parity.jetpack.ratios.length);
	});
});

describe('buildMosaicRows shapes', () => {
	it('treats missing or invalid ratios as squares (landscape class)', () => {
		expect(buildMosaicRows([null, undefined, 0, NaN, 'x'])).toEqual(
			buildMosaicRows([1, 1, 1, 1, 1])
		);
		expect(buildMosaicRows(undefined)).toEqual([]);
		expect(buildMosaicRows([])).toEqual([]);
	});

	it('uses the symmetric rows only when wide and more than 15 images remain', () => {
		const reverseSymmetric = [
			LANDSCAPE,
			LANDSCAPE,
			PORTRAIT,
			LANDSCAPE,
			LANDSCAPE,
		];
		const ratios = [...reverseSymmetric, ...new Array(11).fill(PANORAMIC)];
		expect(ratios).toHaveLength(16);
		expect(buildMosaicRows(ratios, { wide: true })[0]).toEqual([2, 1, 2]);
		expect(buildMosaicRows(ratios, { wide: false })[0]).toEqual([2, 1, 2]);

		const tooShort = ratios.slice(0, 15);
		expect(buildMosaicRows(tooShort, { wide: true })[0]).not.toEqual([
			2, 1, 2,
		]);
	});

	it('Five needs wide, a sum under 5 and 5 or (not 10 and) more than 6 remaining', () => {
		const five = new Array(5).fill(PORTRAIT);
		expect(buildMosaicRows(five, { wide: true })).toEqual([
			[1, 1, 1, 1, 1],
		]);
		expect(buildMosaicRows(five, { wide: false })[0]).not.toEqual([
			1, 1, 1, 1, 1,
		]);

		const ten = new Array(10).fill(PORTRAIT);
		expect(buildMosaicRows(ten, { wide: true })[0]).not.toEqual([
			1, 1, 1, 1, 1,
		]);
		const seven = new Array(7).fill(PORTRAIT);
		expect(buildMosaicRows(seven, { wide: true })[0]).toEqual([
			1, 1, 1, 1, 1,
		]);
	});

	it('Four: long-gallery alternative honours recency, the last-row alternative does not', () => {
		// 8 portraits, narrow: Four (sum 3 < 3.5, 8 left), then not Four again (recent), then Four as exactly 4 left.
		const eight = new Array(8).fill(PORTRAIT);
		const rows = buildMosaicRows(eight);
		expect(rows[0]).toEqual([1, 1, 1, 1]);
		expect(rows[1]).toEqual([1, 1, 1, 1]);
		// Exactly 4 left ignores recency; here the sum (3) is also under 7.
		expect(imagesIn(rows)).toBe(8);

		// 9 portraits: Four, then with 5 left Four is refused (needs > 5 and not recent).
		const nine = buildMosaicRows(new Array(9).fill(PORTRAIT));
		expect(nine[0]).toEqual([1, 1, 1, 1]);
		expect(nine[1]).not.toEqual([1, 1, 1, 1]);
	});

	it('Three refuses exactly 4 or 6 remaining', () => {
		// 0.8 sits under the stacked-pair band, so One_Two / Two_One stay out of the way.
		const narrowPortrait = 0.8;
		expect(buildMosaicRows(new Array(3).fill(narrowPortrait))).toEqual([
			[1, 1, 1],
		]);
		expect(
			buildMosaicRows(new Array(4).fill(narrowPortrait))[0]
		).not.toEqual([1, 1, 1]);
		expect(
			buildMosaicRows(new Array(6).fill(narrowPortrait))[0]
		).not.toEqual([1, 1, 1]);
	});

	it('Three allows a sum under 5 when the outer ratios are equal, or anything when wide', () => {
		const tail = [PANORAMIC, PANORAMIC];
		const symmetric = [1.6, 1.6, 1.6, ...tail];
		expect(buildMosaicRows(symmetric)[0]).toEqual([1, 1, 1]);
		const asymmetric = [1.6, 1.6, 1.7, ...tail];
		expect(buildMosaicRows(asymmetric)[0]).toEqual([1, 1]);
		expect(buildMosaicRows(asymmetric, { wide: true })[0]).toEqual([
			1, 1, 1,
		]);
	});

	it('Symmetric_Row refuses exactly 5 remaining', () => {
		const pattern = [PORTRAIT, LANDSCAPE, LANDSCAPE, PORTRAIT];
		expect(buildMosaicRows([...pattern, PANORAMIC, PANORAMIC])[0]).toEqual([
			1, 2, 1,
		]);
		expect(buildMosaicRows([...pattern, PANORAMIC])[0]).not.toEqual([
			1, 2, 1,
		]);
	});

	it('recency forces a different shape: One_Two cannot repeat within 3 rows', () => {
		const oneTwo = [1.3, 1.5, 1.5];
		const rows = buildMosaicRows([...oneTwo, ...oneTwo]);
		expect(rows[0]).toEqual([1, 2]);
		expect(rows[1]).toEqual([2, 1]);
	});

	it('tails: 1, 2 and 3 leftover images become one row of single columns', () => {
		expect(buildMosaicRows([3.5])).toEqual([[1]]);
		expect(buildMosaicRows([0.5])).toEqual([[1]]);
		expect(buildMosaicRows([0.5, 3.5])).toEqual([[1, 1]]);
		expect(buildMosaicRows([0.5, 3.5, 0.5])).toEqual([[1, 1, 1]]);
	});

	it('falls back to [1, 1] while more than 3 remain and nothing fits', () => {
		// 0.8 is under the stacked-pair band, 3.6 is not landscape: nothing fits.
		const rows = buildMosaicRows([0.8, 3.6, 0.8, 3.6, 0.8]);
		expect(rows[0]).toEqual([1, 1]);
		expect(imagesIn(rows)).toBe(5);
	});

	it('a lone panoramic image is its own row', () => {
		expect(buildMosaicRows([PANORAMIC, 1.3, 1.5])).toEqual([[1], [1, 1]]);
	});

	it('Four as the last row beats Panoramic: exactly 4 left with a sum under 7', () => {
		expect(buildMosaicRows([PANORAMIC, 1.3, 1.5, 1.6])).toEqual([
			[1, 1, 1, 1],
		]);
	});
});

describe('roundConstrained', () => {
	it('gives the missing pixels to the largest fractions, in input order', () => {
		expect(roundConstrained([317.07, 182.93], 500)).toEqual([317, 183]);
		expect(roundConstrained([10.4, 10.4, 10.2], 32)).toEqual([11, 11, 10]);
	});

	it('wraps around when more pixels are missing than entries', () => {
		expect(roundConstrained([1.5, 1.5], 6)).toEqual([3, 3]);
	});

	it('falls back to the values’ own sum when the target is below the floors', () => {
		expect(roundConstrained([2.5, 2.5], 3)).toEqual([3, 2]);
	});
});

describe('sizeMosaicRow parity with Jetpack’s legacy PHP math', () => {
	const example = parity.legacyRow;
	const sized = sizeMosaicRow(example.columns, {
		width: example.jetpackWidth - example.margin,
		gutter: example.margin,
	});

	it('reproduces the image sizes of the research example', () => {
		expect(sized.columns.map((column) => column.width)).toEqual(
			example.imageWidths
		);
		expect(sized.columns[1].images.map((image) => image.height)).toEqual(
			example.secondColumnImageHeights
		);
		expect(sized.height).toBe(example.jetpackRowHeight - example.margin);
	});

	it('column widths plus the gutters between them sum to the row width', () => {
		const widths = sized.columns.map((column) => column.width);
		expect(widths[0] + example.margin + widths[1]).toBe(
			example.jetpackWidth - example.margin
		);
		expect(
			sized.columns.map((column) => column.width + example.margin)
		).toEqual(example.jetpackColumnWidths);
	});

	it('each column’s image heights plus the gutters between them sum to the row height', () => {
		for (const column of sized.columns) {
			const heights = column.images.reduce(
				(sum, image) => sum + image.height,
				0
			);
			expect(heights + example.margin * (column.images.length - 1)).toBe(
				sized.height
			);
		}
	});
});

describe('sizeMosaicRow', () => {
	it.each([0, 20])('fills the width exactly with gutter %d', (gutter) => {
		const columns = [[1.5], [0.75, 1.2], [2.1, 0.9, 1.0]];
		const width = 1000;
		const sized = sizeMosaicRow(columns, { width, gutter });
		const sumWidths = sized.columns.reduce(
			(sum, column) => sum + column.width,
			0
		);
		expect(sumWidths + gutter * (columns.length - 1)).toBe(width);
		for (const column of sized.columns) {
			const sumHeights = column.images.reduce(
				(sum, image) => sum + image.height,
				0
			);
			expect(sumHeights + gutter * (column.images.length - 1)).toBe(
				sized.height
			);
			expect(Number.isInteger(column.width)).toBe(true);
			for (const image of column.images) {
				expect(Number.isInteger(image.height)).toBe(true);
			}
		}
	});

	it('positions columns and stacked images with one gutter between neighbours', () => {
		const sized = sizeMosaicRow([[1], [1, 1]], { width: 310, gutter: 10 });
		expect(sized.columns[0].left).toBe(0);
		expect(sized.columns[1].left).toBe(sized.columns[0].width + 10);
		expect(sized.columns[1].images[0].top).toBe(0);
		expect(sized.columns[1].images[1].top).toBe(
			sized.columns[1].images[0].height + 10
		);
	});

	it('a lone panoramic image spans the full width at its own ratio', () => {
		const sized = sizeMosaicRow([[2.5]], { width: 1000, gutter: 4 });
		expect(sized.columns[0].width).toBe(1000);
		expect(sized.height).toBe(400);
		expect(sized.columns[0].images[0].height).toBe(400);
	});
});

describe('layoutMosaic', () => {
	it('returns nothing for an empty gallery or an unmeasured container', () => {
		expect(layoutMosaic([], { containerWidth: 800 })).toEqual({
			height: 0,
			rows: [],
			tiles: [],
		});
		expect(layoutMosaic([{ ratio: 1 }], { containerWidth: 0 })).toEqual({
			height: 0,
			rows: [],
			tiles: [],
		});
	});

	it('reads a ratio, else width/height, else a square', () => {
		const layout = layoutMosaic(
			[{ ratio: 2.5 }, { width: 2000, height: 800 }, {}],
			{ containerWidth: 1000, gutter: 0 }
		);
		expect(layout.rows.map((row) => row.shape)).toEqual([[1], [1], [1]]);
		expect(layout.tiles[2].height).toBe(1000);
	});

	it('stacks rows with one gutter between them and keeps tiles in item order', () => {
		const items = parity.jetpack.ratios.map((ratio) => ({ ratio }));
		const gutter = 8;
		const layout = layoutMosaic(items, { containerWidth: 1000, gutter });

		expect(layout.rows.map((row) => row.shape)).toEqual(
			parity.jetpack.rows
		);
		expect(layout.tiles.map((tile) => tile.index)).toEqual(
			items.map((_, i) => i)
		);
		for (let i = 1; i < layout.rows.length; i++) {
			const previous = layout.rows[i - 1];
			expect(layout.rows[i].top).toBe(
				previous.top + previous.height + gutter
			);
		}
		const last = layout.rows[layout.rows.length - 1];
		expect(layout.height).toBe(last.top + last.height);

		// The [1, 2] row: tile 8 alone, tiles 9 and 10 stacked in the second column.
		const oneTwo = layout.tiles.filter((tile) => tile.rowIndex === 4);
		expect(oneTwo.map((tile) => tile.columnIndex)).toEqual([0, 1, 1]);
		expect(oneTwo[2].top).toBe(oneTwo[1].top + oneTwo[1].height + gutter);
		expect(oneTwo[1].left).toBe(oneTwo[0].width + gutter);
	});

	it('wide unlocks the symmetric rows through the same option', () => {
		const items = [
			LANDSCAPE,
			LANDSCAPE,
			PORTRAIT,
			LANDSCAPE,
			LANDSCAPE,
			...new Array(11).fill(PANORAMIC),
		].map((ratio) => ({ ratio }));
		expect(
			layoutMosaic(items, { containerWidth: 1200, wide: true }).rows[0]
				.shape
		).toEqual([2, 1, 2]);
	});
});
