const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
// The shared Custom Grid gallery: its rows are read first and put back after
// each test, so the visitor checks in later specs see the original spans.
const gallery = catalog.galleries.betaCustomGrid;
// Long enough that the save is still in flight while the tile is resized.
const SAVE_DELAY_MS = 4000;
const tileSelector =
	'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)';

function isItemsSave(request) {
	return (
		request.method() === 'POST' &&
		decodeURIComponent(request.url()).includes('/upload/save-merged-items')
	);
}

async function catalogRows(page, rows) {
	return page.evaluate(
		async ({ id, items }) => {
			if (items) {
				await window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/upload/save-merged-items`,
					method: 'POST',
					data: { items },
				});
			}
			return window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/images`,
			});
		},
		{ id: gallery.id, items: rows }
	);
}

async function openEditor(page) {
	await page.goto(gallery.editor);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
	const tiles = page.locator(tileSelector);
	await expect(tiles).toHaveCount(6);
	return tiles;
}

/**
 * Explicit 4×3 cells on a 12-column grid, the first tile locked: the starting
 * point of the maintainer's report (unlock a tile, then resize it).
 *
 * @param {Object[]} rows Stored rows.
 * @return {Object[]} Rows to save.
 */
function lockedFirstTile(rows) {
	return rows.map((row, index) => ({
		...row,
		width: 4,
		height: 3,
		gridX: (index % 3) * 4,
		gridY: Math.floor(index / 3) * 3,
		gridLocked: 0 === index ? 1 : 0,
	}));
}

async function tileSize(tile) {
	return tile.evaluate((node) => {
		const r = node.getBoundingClientRect();
		return { w: Math.round(r.width), h: Math.round(r.height) };
	});
}

async function unlock(tile) {
	await tile.hover();
	const badge = tile.getByRole('button', { name: 'Unlock position' });
	const box = await badge.boundingBox();
	// The hovered tile's north-west resize handle covers the badge's top-left.
	await badge.click({
		position: { x: box.width * 0.85, y: box.height * 0.85 },
	});
	await expect(
		tile.getByRole('button', { name: 'Lock position' })
	).toBeVisible();
}

/**
 * Presses the tile's south-east resize handle and drags it slowly, the way a
 * person does, leaving the button held.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} tile
 * @return {Promise<{ x: number, y: number, pressedAt: number }>} Pointer position and press time.
 */
async function beginSlowResize(page, tile) {
	const handle = tile.locator('.react-resizable-handle-se');
	const box = await handle.boundingBox();
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	const pressedAt = Date.now();
	await page.mouse.down();
	for (let step = 1; step <= 6; step++) {
		await page.mouse.move(x + step * 15, y + step * 12);
		await page.waitForTimeout(150);
	}
	return { x: x + 90, y: y + 72, pressedAt };
}

async function expectSavedSize(page, tiles, resized) {
	const indicator = page.locator('.modula-takeover__topbar-save-status');
	await expect(indicator).toHaveAttribute('data-save-status', 'saved', {
		timeout: 30000,
	});
	const [first] = await catalogRows(page);
	expect(Number(first.width) > 4 || Number(first.height) > 3).toBe(true);
	expect(Number(first.gridLocked) || 0).toBe(0);
	await page.unrouteAll({ behavior: 'wait' });
	await page.reload();
	await expect(tiles).toHaveCount(6);
	await expect.poll(() => tileSize(tiles.first())).toEqual(resized);
}

test.describe('Custom Grid resize during a slow save (ticket 75)', () => {
	let originalRows = null;

	test.beforeEach(async ({ page }) => {
		await page.goto(gallery.editor);
		originalRows = await catalogRows(page);
		await catalogRows(page, lockedFirstTile(originalRows));
		await page.route(
			(url) =>
				decodeURIComponent(url.href).includes(
					'/upload/save-merged-items'
				),
			async (route) => {
				await new Promise((resolve) =>
					setTimeout(resolve, SAVE_DELAY_MS)
				);
				await route.continue();
			}
		);
	});

	test.afterEach(async ({ page }) => {
		await page.unrouteAll({ behavior: 'wait' });
		if (originalRows) {
			await catalogRows(page, originalRows);
		}
	});

	test('a save in flight when the resize starts lands without undoing it', async ({
		page,
		evidence,
	}) => {
		const tiles = await openEditor(page);
		const guide = page.locator('[data-modula-grid-guide]');
		const before = await tileSize(tiles.first());

		const unlockSave = page.waitForRequest(isItemsSave);
		await unlock(tiles.first());
		await unlockSave;
		const unlockResponse = page.waitForResponse((response) =>
			isItemsSave(response.request())
		);
		const pointer = await beginSlowResize(page, tiles.first());
		await expect(guide).toBeVisible();
		await unlockResponse;
		// Give the response's cache patch and re-render time to land.
		await page.waitForTimeout(500);
		await expect(guide).toBeVisible();
		await page.mouse.move(pointer.x + 15, pointer.y + 12);
		await evidence.capture(page, 'custom-grid-resize-after-save-landed');
		await page.mouse.up();
		await expect(guide).toHaveCount(0);

		const resized = await tileSize(tiles.first());
		expect(resized.w).toBeGreaterThan(before.w);
		expect(resized.h).toBeGreaterThan(before.h);
		await expectSavedSize(page, tiles, resized);
	});

	test('a save scheduled before the resize waits for it and then saves both changes', async ({
		page,
	}) => {
		const tiles = await openEditor(page);
		const guide = page.locator('[data-modula-grid-guide]');
		const before = await tileSize(tiles.first());
		const saveTimes = [];
		page.on('request', (request) => {
			if (isItemsSave(request)) {
				saveTimes.push(Date.now());
			}
		});
		const savesSince = (time) =>
			saveTimes.filter((savedAt) => savedAt >= time).length;

		await unlock(tiles.first());
		const pointer = await beginSlowResize(page, tiles.first());
		// Hold past the autosave debounce (1.2s) that the unlock armed. A slow
		// runner may start that save before the press; none may start after it.
		await page.waitForTimeout(2000);
		expect(savesSince(pointer.pressedAt)).toBe(0);
		await expect(guide).toBeVisible();
		await page.mouse.move(pointer.x + 15, pointer.y + 12);
		const releasedAt = Date.now();
		await page.mouse.up();
		await expect(guide).toHaveCount(0);

		const resized = await tileSize(tiles.first());
		expect(resized.w).toBeGreaterThan(before.w);
		await expect
			.poll(() => savesSince(releasedAt), { timeout: 10000 })
			.toBe(1);
		// The commit's own debounce passes without a second save.
		await page.waitForTimeout(1500);
		expect(savesSince(releasedAt)).toBe(1);
		await expectSavedSize(page, tiles, resized);
	});
});
