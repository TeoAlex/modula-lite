/* Gallery layout as the author sees it: tile boxes relative to the gallery root, and its height. */

const { expect } = require('./evidence.cjs');

/**
 * The settled layout of one gallery: read until two reads in a row agree.
 *
 * @param {import('@playwright/test').Page|import('@playwright/test').FrameLocator} scope     Page or builder frame.
 * @param {number}                                                                  galleryId Gallery ID.
 * @return {Promise<{height: number, tiles: Object[]}>} Layout.
 */
async function galleryLayout(scope, galleryId) {
	const root = scope.locator(`#jtg-${galleryId}`);
	await expect(root).toBeVisible({ timeout: 60000 });
	await root.scrollIntoViewIfNeeded();
	const read = () =>
		root.evaluate((element) => {
			const box = element.getBoundingClientRect();
			return {
				height: Math.round(box.height),
				tiles: [...element.querySelectorAll('.modula-item')].map(
					(tile) => {
						const rect = tile.getBoundingClientRect();
						return {
							x: Math.round(rect.left - box.left),
							y: Math.round(rect.top - box.top),
							width: Math.round(rect.width),
							height: Math.round(rect.height),
						};
					}
				),
			};
		});
	let previous = null;
	let layout = null;
	await expect
		.poll(
			async () => {
				previous = layout;
				layout = await read();
				return (
					layout.tiles.length > 0 &&
					JSON.stringify(layout) === JSON.stringify(previous)
				);
			},
			{ timeout: 30000, intervals: [500] }
		)
		.toBe(true);
	return layout;
}

/**
 * Two layouts match: same tiles, each position and size within 2 px or 1%, same height.
 *
 * @param {{height: number, tiles: Object[]}} actual   Layout under test.
 * @param {{height: number, tiles: Object[]}} expected Reference layout.
 */
function expectSameLayout(actual, expected) {
	const close = (a, b) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.01);
	expect(actual.tiles).toHaveLength(expected.tiles.length);
	expect(
		close(actual.height, expected.height),
		`gallery height ${actual.height} vs ${expected.height}`
	).toBe(true);
	expected.tiles.forEach((tile, index) => {
		for (const key of ['x', 'y', 'width', 'height']) {
			expect(
				close(actual.tiles[index][key], tile[key]),
				`tile ${index} ${key}: ${actual.tiles[index][key]} vs ${tile[key]}`
			).toBe(true);
		}
	});
}

module.exports = { galleryLayout, expectSameLayout };
