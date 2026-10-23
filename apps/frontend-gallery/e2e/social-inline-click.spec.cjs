const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

/**
 * Record share popups instead of opening external networks (runs in the page).
 */
function recordShares() {
	window.__modulaShares = [];
	window.open = (url) => {
		window.__modulaShares.push(String(url));
		return null;
	};
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {Promise<string[]>} Share URLs opened so far.
 */
async function shares(page) {
	return page.evaluate(() => window.__modulaShares.slice());
}

/**
 * @param {import('@playwright/test').Page} page
 */
async function expectNoLightbox(page) {
	await page.waitForTimeout(400);
	await expect(page.locator('.modula-fancybox-container')).toHaveCount(0);
}

/**
 * Expect the lightbox open, then close it for the next step.
 *
 * @param {import('@playwright/test').Page} page
 */
async function expectLightbox(page) {
	await expect(page.locator('.modula-fancybox-container')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('.modula-fancybox-container')).toHaveCount(0);
}

/**
 * Click with the real pointer, whatever paints on top of the target.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} target
 * @param {{ x: number, y: number }}           [offset] From the top-left; centre when omitted.
 */
async function pointerClick(page, target, offset) {
	const box = await target.boundingBox();
	expect(box).not.toBeNull();
	await page.mouse.click(
		box.x + (offset ? offset.x : box.width / 2),
		box.y + (offset ? offset.y : box.height / 2)
	);
}

/**
 * @param {Object} evidence Evidence fixture.
 * @return {Promise<Object>} Visitor context and the sharing page.
 */
async function openPage(evidence) {
	const visitor = await evidence.anonymous();
	await visitor.addInitScript(recordShares);
	const page = await visitor.newPage();
	await page.goto(catalog.pages.socialSharing);
	return { visitor, page };
}

/**
 * First tile of a catalog gallery, scrolled in and hovered.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          name Catalog gallery name.
 * @return {Promise<import('@playwright/test').Locator>} The tile.
 */
async function hoveredTile(page, name) {
	const tile = page
		.locator(`#modula-${catalog.galleries[name].id} .modula-item`)
		.first();
	await tile.scrollIntoViewIfNeeded();
	await tile.hover();
	return tile;
}

// Captions below the image sit outside the lightbox link, so no caption click there.
for (const { name, captionOverImage } of [
	{ name: 'socialMasonry', captionOverImage: true },
	{ name: 'socialCreative', captionOverImage: true },
	{ name: 'socialBelow', captionOverImage: false },
	{ name: 'socialHoverBuilder', captionOverImage: true },
	{ name: 'socialStripFolded', captionOverImage: true },
]) {
	test(`${name}: inline share icons share without opening the lightbox`, async ({
		evidence,
	}) => {
		const { visitor, page } = await openPage(evidence);
		try {
			const tile = await hoveredTile(page, name);
			const icon = tile.locator(
				'.modula-item-content .modula-social a.modula-icon-facebook'
			);
			await expect(icon).toBeVisible();

			// Actionability fails if the lightbox link intercepts the pointer.
			await icon.click({ timeout: 5000 });
			expect(await shares(page)).toEqual([
				expect.stringContaining('facebook.com'),
			]);
			await expectNoLightbox(page);

			await icon.focus();
			await page.keyboard.press('Enter');
			expect(await shares(page)).toHaveLength(2);
			await expectNoLightbox(page);

			await pointerClick(page, tile.locator('.modula-item-link'), {
				x: 12,
				y: 12,
			});
			await expectLightbox(page);

			if (captionOverImage) {
				await tile.hover();
				const caption = tile.locator('.figc .jtg-description');
				await expect(caption).toBeVisible();
				await pointerClick(page, caption);
				await expectLightbox(page);
			}
			expect(await shares(page)).toHaveLength(2);
		} finally {
			await evidence.closeVisitor(visitor);
		}
	});
}

test('Social strip shows its icon row along the bottom although the bar is folded', async ({
	evidence,
}) => {
	const { visitor, page } = await openPage(evidence);
	try {
		const tile = await hoveredTile(page, 'socialStripFolded');
		await expect(
			tile.locator('.modula-social-desktop-collapsed')
		).toHaveCount(0);
		const tileBox = await tile.boundingBox();
		// The row itself has no height (ticket 09's grid); its icons do.
		const icon = tile.locator(
			'.modula-item-content .modula-social a.modula-icon-facebook'
		);
		await expect(icon).toBeVisible();
		// The preset puts the row at 88% of the tile height; it slides up into place.
		await expect
			.poll(async () => {
				const box = await icon.boundingBox();
				return (box.y + box.height / 2 - tileBox.y) / tileBox.height;
			})
			.toBeGreaterThan(0.75);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('folded share bar still shares without opening the lightbox', async ({
	evidence,
}) => {
	const { visitor, page } = await openPage(evidence);
	try {
		const tile = await hoveredTile(page, 'socialFolded');
		await expect(
			tile.locator('.modula-item-content .modula-social')
		).toHaveCount(0);
		await tile.locator('.modula-social-expandable').click();
		await tile
			.locator(
				'.modula-social-expandable-icons.modula-show-socials a.modula-icon-facebook'
			)
			.click({ timeout: 5000 });
		expect(await shares(page)).toEqual([
			expect.stringContaining('facebook.com'),
		]);
		await expectNoLightbox(page);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
