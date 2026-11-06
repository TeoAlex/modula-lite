/*
 * Support 2026-11-06: a Uniform Grid whose text sits below the image collapsed
 * to 1px-tall images on phones. The image area measured itself before it was
 * laid out and locked that height. Each image area must stay square (the
 * gallery's 1 / 1 aspect) with its title under it, on a phone with cold or
 * late CSS and images, and after resizing between phone, tablet and desktop.
 */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const gallery = catalog.galleries.uniformCaptionBelow;
const rootSelector = `#modula-${gallery.id}`;
const phone = { width: 375, height: 812 };
const conditions = {
	cold: null,
	'delayed-css': '**/assets/css/front/*modula-gallery*.css*',
	'delayed-images': '**/wp-content/uploads/**',
};

/**
 * @param {import('@playwright/test').Page} page
 * @return {Promise<Array<{ width: number, height: number, titleBelow: boolean }>>} Each tile's image area and whether its title sits under it.
 */
function readTiles(page) {
	return page
		.locator(`${rootSelector} .modula-uniform-grid__media`)
		.evaluateAll((areas) =>
			areas.map((area) => {
				const rect = area.getBoundingClientRect();
				const titleRect = area
					.closest('.modula-item')
					?.querySelector('.modula-item-below-caption')
					?.getBoundingClientRect();
				return {
					width: Math.round(rect.width),
					height: Math.round(rect.height),
					titleBelow:
						!!titleRect &&
						titleRect.height > 0 &&
						titleRect.top >= rect.bottom - 1,
				};
			})
		);
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          columns Columns expected at this width.
 */
async function expectSquareTiles(page, columns) {
	await expect(
		page.locator(`${rootSelector}.modula-gallery-initialized`)
	).toHaveCount(1);
	// Each tile reads `ok`, or its measured box, so a failure shows the sizes.
	await expect
		.poll(async () =>
			(await readTiles(page)).map((tile) =>
				tile.width > 40 &&
				Math.abs(tile.height - tile.width) <= 2 &&
				tile.titleBelow
					? 'ok'
					: JSON.stringify(tile)
			)
		)
		.toEqual(Array(6).fill('ok'));
	const tiles = await readTiles(page);
	const rowTops = await page
		.locator(`${rootSelector} .modula-uniform-grid__media`)
		.evaluateAll((areas) =>
			areas.map((area) => Math.round(area.getBoundingClientRect().top))
		);
	expect(new Set(rowTops).size).toBe(Math.ceil(tiles.length / columns));
}

for (const [condition, delayedPattern] of Object.entries(conditions)) {
	test(`a Uniform Grid with its text below the image keeps square images on a phone: ${condition}`, async ({
		evidence,
	}) => {
		const visitor = await evidence.anonymous(phone, {
			deviceScaleFactor: 2,
			isMobile: true,
			hasTouch: true,
		});
		const page = await visitor.newPage();
		if (delayedPattern) {
			// Late CSS / images reorder first layout against the first measure.
			await page.route(delayedPattern, async (route) => {
				await new Promise((resolve) => setTimeout(resolve, 1000));
				await route.continue();
			});
		}
		await page.goto(catalog.pages.uniformCaptionBelow);
		await page.locator(rootSelector).scrollIntoViewIfNeeded();
		await expectSquareTiles(page, 1);
		await evidence.capture(page, `uniform-caption-below-${condition}`);

		if (condition !== 'cold') {
			return;
		}
		for (const [width, columns] of [
			[1350, 4],
			[820, 2],
			[375, 1],
		]) {
			await page.setViewportSize({ width, height: phone.height });
			await expectSquareTiles(page, columns);
		}
	});
}
