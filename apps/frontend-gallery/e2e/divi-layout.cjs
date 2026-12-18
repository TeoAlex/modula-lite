/* Gallery layout as the author sees it: tile boxes relative to the gallery root, and its size. */

const { expect } = require('./evidence.cjs');

// Gallery entrance effects and transitions, off; the suite's contexts already prefer reduced motion.
const NO_GALLERY_MOTION =
	'.modula-gallery,.modula-gallery *{transition:none!important;animation:none!important}';

/**
 * Turn gallery motion off in every document the page or context loads, iframes included.
 *
 * @param {import('@playwright/test').Page|import('@playwright/test').BrowserContext} target Builder page or visitor context.
 * @return {Promise<void>}
 */
async function withoutGalleryMotion(target) {
	await target.addInitScript((css) => {
		document.addEventListener('DOMContentLoaded', () => {
			const style = document.createElement('style');
			style.textContent = css;
			document.head.append(style);
		});
	}, NO_GALLERY_MOTION);
}

/**
 * Scroll to the gallery as a visitor would. A Beta gallery mounts only near the viewport, and a
 * theme header (Twenty Twenty-Five's list of every page) can push it below the fold.
 *
 * @param {import('@playwright/test').Page|import('@playwright/test').Locator} scope        Page, or the Divi module in the builder frame.
 * @param {string}                                                             rootSelector Gallery root, starting with its `#id`.
 * @return {Promise<void>}
 */
async function scrollToGallery(scope, rootSelector) {
	const rootId = rootSelector.match(/^#[\w-]+/);
	if (!rootId) {
		throw new Error(`Gallery root selector has no #id: ${rootSelector}`);
	}
	const anchor = scope.locator(rootId[0]);
	await anchor.waitFor({ state: 'attached', timeout: 60000 });
	await anchor.evaluate((element) =>
		element.scrollIntoView({ block: 'center' })
	);
}

/**
 * The settled layout of one gallery: lazy images are made to load, then the layout is read until
 * every image shown has loaded and two reads in a row agree.
 *
 * @param {import('@playwright/test').Page|import('@playwright/test').Locator} scope        Page, or the Divi module in the builder frame.
 * @param {string}                                                             rootSelector Gallery root: `#jtg-<id>` (classic) or `#modula-<id>.modula-gallery-initialized` (Beta, once mounted).
 * @return {Promise<{width: number, height: number, tiles: Object[]}>} Layout.
 */
async function galleryLayout(scope, rootSelector) {
	await scrollToGallery(scope, rootSelector);
	const root = scope.locator(rootSelector);
	await expect(root).toBeVisible({ timeout: 60000 });
	await root.scrollIntoViewIfNeeded();
	const loadLazyImages = () =>
		root.evaluate((element) => {
			for (const image of element.querySelectorAll('img')) {
				if ('lazy' === image.loading) {
					image.loading = 'eager';
				}
				if (image.classList.contains('lazyload') && window.lazySizes) {
					window.lazySizes.loader.unveil(image);
				}
			}
		});
	const read = () =>
		root.evaluate((element) => {
			const box = element.getBoundingClientRect();
			const images = [...element.querySelectorAll('img')];
			// lazysizes keeps a placeholder src until it swaps the class to lazyloaded.
			const loaded = (image) =>
				image.complete &&
				image.naturalWidth > 0 &&
				!image.classList.contains('lazyload') &&
				!image.classList.contains('lazyloading');
			return {
				// Images not rendered (hidden pages, filtered out) are not part of the layout.
				imagesLoaded: images.every(
					(image) =>
						0 === image.getClientRects().length || loaded(image)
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
				// Before every read: the Beta renderer can mount images after the first one.
				await loadLazyImages();
				const reading = await read();
				layout = reading.layout;
				return (
					reading.imagesLoaded &&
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
		await withoutGalleryMotion(visitor);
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
 * @param {number} a Measured px.
 * @param {number} b Reference px.
 * @return {boolean} Within 2 px or 1% of the reference.
 */
const close = (a, b) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.01);

/**
 * Two layouts match: same tiles, each position and size within 2 px or 1%, same width and height.
 *
 * @param {{width: number, height: number, tiles: Object[]}} actual   Layout under test.
 * @param {{width: number, height: number, tiles: Object[]}} expected Reference layout.
 */
function expectSameLayout(actual, expected) {
	expect(
		close(actual.width, expected.width),
		`gallery width ${actual.width} vs ${expected.width}`
	).toBe(true);
	expect(actual.tiles).toHaveLength(expected.tiles.length);
	expect(
		close(actual.height, expected.height),
		`gallery height ${actual.height} vs ${expected.height} (width ${actual.width} vs ${expected.width})`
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

/**
 * Two layouts have the same width and the same number of tiles: for a layout whose tile order
 * and sizes follow the gallery's width to the pixel.
 *
 * @param {{width: number, tiles: Object[]}} actual   Layout under test.
 * @param {{width: number, tiles: Object[]}} expected Reference layout.
 */
function expectSameWidthAndTileCount(actual, expected) {
	expect(
		close(actual.width, expected.width),
		`gallery width ${actual.width} vs ${expected.width}`
	).toBe(true);
	expect(actual.tiles).toHaveLength(expected.tiles.length);
}

module.exports = {
	galleryLayout,
	visitorGalleryLayout,
	expectSameLayout,
	expectSameWidthAndTileCount,
	withoutGalleryMotion,
};
