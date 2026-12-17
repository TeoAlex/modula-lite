/* Gallery layout as the author sees it: tile boxes relative to the gallery root, and its size. */

const { expect } = require('./evidence.cjs');

/**
 * The settled layout of one gallery: read until the images in view have loaded and two reads in
 * a row agree.
 *
 * @param {import('@playwright/test').Page|import('@playwright/test').Locator} scope        Page, or the Divi module in the builder frame.
 * @param {string}                                                             rootSelector Gallery root: `#jtg-<id>` (classic) or `#modula-<id>` (Beta).
 * @return {Promise<{width: number, height: number, tiles: Object[]}>} Layout.
 */
async function galleryLayout(scope, rootSelector) {
	const root = scope.locator(rootSelector);
	await expect(root).toBeVisible({ timeout: 60000 });
	await root.scrollIntoViewIfNeeded();
	const read = () =>
		root.evaluate((element) => {
			const box = element.getBoundingClientRect();
			const inView = (rect) =>
				rect.bottom > 0 &&
				rect.top < window.innerHeight &&
				rect.right > 0 &&
				rect.left < window.innerWidth;
			// lazysizes keeps a placeholder src until it swaps the class to lazyloaded.
			const loaded = (image) =>
				image.complete &&
				image.naturalWidth > 0 &&
				!image.classList.contains('lazyload') &&
				!image.classList.contains('lazyloading');
			return {
				imagesInViewLoaded: [...element.querySelectorAll('img')].every(
					(image) =>
						!inView(image.getBoundingClientRect()) || loaded(image)
				),
				layout: {
					width: Math.round(box.width),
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
				},
			};
		});
	let previous = null;
	let layout = null;
	await expect
		.poll(
			async () => {
				previous = layout;
				const reading = await read();
				layout = reading.layout;
				return (
					reading.imagesInViewLoaded &&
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
 * The gallery layout an anonymous visitor sees on a page, with a screenshot as evidence.
 *
 * @param {Object} evidence     Evidence fixture.
 * @param {string} url          Page permalink.
 * @param {string} rootSelector Gallery root, as for galleryLayout().
 * @param {string} name         Screenshot name.
 * @param {Object} [viewport]   Visitor viewport; the evidence fixture's default when left out.
 * @return {Promise<{width: number, height: number, tiles: Object[]}>} Layout.
 */
async function visitorGalleryLayout(
	evidence,
	url,
	rootSelector,
	name,
	viewport
) {
	const visitor = await evidence.anonymous(viewport);
	try {
		const page = await visitor.newPage();
		await page.goto(url);
		const layout = await galleryLayout(page, rootSelector);
		await evidence.capture(page, name);
		return layout;
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

/**
 * Two layouts match: same tiles, each position and size within 2 px or 1%, same width and height.
 *
 * @param {{width: number, height: number, tiles: Object[]}} actual   Layout under test.
 * @param {{width: number, height: number, tiles: Object[]}} expected Reference layout.
 */
function expectSameLayout(actual, expected) {
	const close = (a, b) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.01);
	expect(
		close(actual.width, expected.width),
		`gallery width ${actual.width} vs ${expected.width}`
	).toBe(true);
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

module.exports = { galleryLayout, visitorGalleryLayout, expectSameLayout };
