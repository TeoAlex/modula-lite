const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { saveEditor, saveState } = require('./editor-save.cjs');
const { selectedItemToolbar } = require('./item-editor.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
// The shared Custom Grid gallery: its rows are read first and put back after
// each test, so later specs see the original catalog.
const gallery = catalog.galleries.betaCustomGrid;
const tileSelector =
	'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)';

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
 * Counts the gallery's item writes (every `upload/*` route) from now on.
 *
 * @param {import('@playwright/test').Page} page
 * @return {() => number} How many were sent so far.
 */
function countItemWrites(page) {
	let writes = 0;
	page.on('request', (request) => {
		if (
			request.method() === 'POST' &&
			decodeURIComponent(request.url()).includes(
				`/modula/v2/gallery/${gallery.id}/upload/`
			)
		) {
			writes++;
		}
	});
	return () => writes;
}

async function selectTile(tile) {
	await tile
		.locator('.modula-gallery-preview-item-admin__select-hit')
		.click();
}

/*
 * Removing an item and bulk edits change the canvas at once and are stored
 * only by the editor save (ADR 0059, explicit-save ticket 04).
 */
test.describe('Item changes wait for the editor save (explicit-save 04)', () => {
	let originalRows = null;

	test.beforeEach(async ({ page }) => {
		await page.goto(gallery.editor);
		originalRows = await catalogRows(page);
	});

	test.afterEach(async ({ page }) => {
		if (originalRows) {
			await catalogRows(page, originalRows);
		}
	});

	test('a removal sends nothing until Save; Undo puts the item back and reads saved', async ({
		page,
		evidence,
	}) => {
		const tiles = await openEditor(page);
		const writes = countItemWrites(page);

		await selectTile(tiles.nth(1));
		await selectedItemToolbar(page)
			.getByRole('button', { name: 'Remove from gallery', exact: true })
			.click();
		await expect(tiles).toHaveCount(5);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect(writes()).toBe(0);
		expect(await catalogRows(page)).toHaveLength(6);

		await page.getByRole('button', { name: 'Undo: Remove image' }).click();
		await expect(tiles).toHaveCount(6);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'saved'
		);

		await page.getByRole('button', { name: 'Redo: Remove image' }).click();
		await expect(tiles).toHaveCount(5);
		await evidence.capture(page, 'item-removal-unsaved');
		expect(writes()).toBe(0);

		await saveEditor(page);
		const stored = await catalogRows(page);
		expect(stored.map((row) => Number(row.id))).toEqual(
			originalRows
				.filter((_, index) => index !== 1)
				.map((row) => Number(row.id))
		);
		await page.reload();
		await expect(tiles).toHaveCount(5);
	});

	test('a bulk edit and a bulk delete apply to the canvas and are stored by Save', async ({
		page,
	}) => {
		test.skip(
			process.env.MODULA_E2E_MODE !== 'pro',
			'Bulk edit is a Pro feature.'
		);
		const tiles = await openEditor(page);
		const writes = countItemWrites(page);
		const bulkEdit = page.getByRole('button', {
			name: 'Bulk edit',
			exact: true,
		});

		await bulkEdit.click();
		const dialog = page.getByRole('dialog', { name: /^Bulk edit/ });
		await expect(dialog).toBeVisible();
		const titles = dialog.getByRole('textbox', {
			name: 'Title',
			exact: true,
		});
		await titles.first().fill('Bulk edited title');
		await dialog
			.getByRole('button', { name: 'Save all and close', exact: true })
			.click();
		await expect(dialog).toHaveCount(0);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect(writes()).toBe(0);
		expect((await catalogRows(page))[0].title).toBe(originalRows[0].title);

		await bulkEdit.click();
		// The last image; the first one keeps its edited title.
		await dialog.getByRole('checkbox').last().check();
		await dialog.getByRole('button', { name: /^Delete selected/ }).click();
		await page.getByRole('button', { name: /^(Delete|Hide)$/ }).click();
		await dialog.getByRole('button', { name: 'Close' }).click();
		await expect(tiles).toHaveCount(5);
		expect(writes()).toBe(0);
		expect(await catalogRows(page)).toHaveLength(6);

		await saveEditor(page);
		const stored = await catalogRows(page);
		expect(stored).toHaveLength(5);
		expect(stored[0].title).toBe('Bulk edited title');
	});
});
