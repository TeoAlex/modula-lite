const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	pressSave,
	saveButton,
	saveEditor,
	saveState,
} = require('./editor-save.cjs');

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
 * @return {Promise<{ x: number, y: number }>} Pointer position.
 */
async function beginSlowResize(page, tile) {
	const handle = tile.locator('.react-resizable-handle-se');
	const box = await handle.boundingBox();
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	for (let step = 1; step <= 6; step++) {
		await page.mouse.move(x + step * 15, y + step * 12);
		await page.waitForTimeout(150);
	}
	return { x: x + 90, y: y + 72 };
}

/**
 * Counts the gallery's items writes from now on.
 *
 * @param {import('@playwright/test').Page} page
 * @return {() => number} How many were sent so far.
 */
function countItemsSaves(page) {
	let saves = 0;
	page.on('request', (request) => {
		if (isItemsSave(request)) {
			saves++;
		}
	});
	return () => saves;
}

/**
 * The stored first row: still locked at 4×3 means nothing was stored.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<{ width: number, height: number, locked: boolean }>} Its cell.
 */
async function storedFirstCell(page) {
	const [first] = await catalogRows(page);
	return {
		width: Number(first.width),
		height: Number(first.height),
		locked: Number(first.gridLocked) === 1,
	};
}

async function expectSavedSize(page, tiles, resized) {
	await saveEditor(page);
	const stored = await storedFirstCell(page);
	expect(stored.width > 4 || stored.height > 3).toBe(true);
	expect(stored.locked).toBe(false);
	await page.unrouteAll({ behavior: 'wait' });
	await page.reload();
	await expect(tiles).toHaveCount(6);
	await expect.poll(() => tileSize(tiles.first())).toEqual(resized);
}

/*
 * The editor saves only on Save (ADR 0059): a Custom grid unlock and resize
 * are unsaved changes, and a save started mid-gesture never cancels it.
 */
test.describe('Custom Grid gestures and the editor save (ticket 75, explicit-save 03)', () => {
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

	test('an unlock and a resize send nothing and are not stored before Save', async ({
		page,
	}) => {
		const tiles = await openEditor(page);
		const guide = page.locator('[data-modula-grid-guide]');
		const before = await tileSize(tiles.first());
		const itemsSaves = countItemsSaves(page);

		await unlock(tiles.first());
		const pointer = await beginSlowResize(page, tiles.first());
		await page.mouse.move(pointer.x + 15, pointer.y + 12);
		await page.mouse.up();
		await expect(guide).toHaveCount(0);
		const resized = await tileSize(tiles.first());
		expect(resized.w).toBeGreaterThan(before.w);

		// Past the old 1.2s autosave debounce: nothing was sent or stored.
		await page.waitForTimeout(2000);
		expect(itemsSaves()).toBe(0);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect(await storedFirstCell(page)).toEqual({
			width: 4,
			height: 3,
			locked: true,
		});

		await expectSavedSize(page, tiles, resized);
		expect(itemsSaves()).toBe(1);
	});

	test('Cmd/Ctrl+S during a held resize stores the state before it and does not cancel it', async ({
		page,
		evidence,
	}) => {
		const tiles = await openEditor(page);
		const guide = page.locator('[data-modula-grid-guide]');
		const before = await tileSize(tiles.first());

		await unlock(tiles.first());
		const pointer = await beginSlowResize(page, tiles.first());
		await expect(guide).toBeVisible();
		const unlockResponse = page.waitForResponse((response) =>
			isItemsSave(response.request())
		);
		await pressSave(page, { shortcut: true });
		await unlockResponse;
		// Give the response time to land; the gesture is still held.
		await page.waitForTimeout(500);
		await expect(guide).toBeVisible();
		await page.mouse.move(pointer.x + 15, pointer.y + 12);
		await evidence.capture(page, 'custom-grid-resize-after-save-landed');
		await page.mouse.up();
		await expect(guide).toHaveCount(0);

		const resized = await tileSize(tiles.first());
		expect(resized.w).toBeGreaterThan(before.w);
		expect(resized.h).toBeGreaterThan(before.h);
		// The save stored the unlock only; the resize is still unsaved.
		expect(await storedFirstCell(page)).toEqual({
			width: 4,
			height: 3,
			locked: false,
		});
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await expect(saveButton(page)).toBeEnabled();
		await expectSavedSize(page, tiles, resized);
	});
});
