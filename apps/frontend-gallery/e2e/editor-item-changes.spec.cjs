const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { expectSaved, saveEditor, saveState } = require('./editor-save.cjs');
const { selectedItemToolbar } = require('./item-editor.cjs');
const { openSpacingSlider } = require('./settings-panel.cjs');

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

/**
 * Opens the editor and waits until its canvas shows the gallery's tiles. Each
 * beforeEach opens it this way: navigating again while the canvas still loads
 * its lazy chunks leaves their served bytes unverifiable (evidence.cjs).
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<import('@playwright/test').Locator>} The canvas tiles.
 */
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
		await openEditor(page);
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
		const tiles = page.locator(tileSelector);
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
		await expectSaved(page);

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
		const tiles = page.locator(tileSelector);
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
		await dialog
			.getByRole('button', { name: 'Close', exact: true })
			.click();
		await expect(dialog).toHaveCount(0);
		await expect(tiles).toHaveCount(5);
		expect(writes()).toBe(0);
		expect(await catalogRows(page)).toHaveLength(6);

		await saveEditor(page);
		const stored = await catalogRows(page);
		expect(stored).toHaveLength(5);
		expect(stored[0].title).toBe('Bulk edited title');
	});
});

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          id   Attachment ID.
 * @return {Promise<{ title: string, alt: string, caption: string }>} The attachment's raw text in the Media Library.
 */
async function mediaText(page, id) {
	const media = await page.evaluate(
		(attachmentId) =>
			window.wp.apiFetch({
				path: `/wp/v2/media/${attachmentId}?context=edit`,
			}),
		id
	);
	return {
		title: media.title.raw,
		alt: media.alt_text,
		caption: media.caption.raw,
	};
}

/**
 * Writes the attachment's text straight to the Media Library (test setup and
 * cleanup; core REST, not the editor).
 *
 * @param {import('@playwright/test').Page}                    page
 * @param {number}                                             id
 * @param {{ title?: string, alt?: string, caption?: string }} text
 */
async function setMediaText(page, id, text) {
	const data = {};
	if (text.title !== undefined) {
		data.title = text.title;
	}
	if (text.alt !== undefined) {
		data.alt_text = text.alt;
	}
	if (text.caption !== undefined) {
		data.caption = text.caption;
	}
	await page.evaluate(
		({ attachmentId, body }) =>
			window.wp.apiFetch({
				path: `/wp/v2/media/${attachmentId}`,
				method: 'POST',
				data: body,
			}),
		{ attachmentId: id, body: data }
	);
}

/**
 * Opens the Image panel of a tile from its toolbar.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} tile
 * @return {Promise<import('@playwright/test').Locator>} The panel.
 */
async function openImagePanel(page, tile) {
	await selectTile(tile);
	await selectedItemToolbar(page)
		.getByRole('button', { name: /^Edit / })
		.click();
	const panel = page.locator('.modula-gallery-item-edit-panel');
	await expect(panel).toBeVisible();
	return panel;
}

/**
 * Empties the caption in the classic caption editor's Code tab, once TinyMCE
 * has started (it resets the content on init; see beta-caption-albums).
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} panel
 */
async function clearCaption(page, panel) {
	await page.waitForFunction(() => {
		const textarea = document.querySelector(
			'textarea[id^="modula-img-meta-caption-"]'
		);
		return Boolean(
			textarea && window.tinymce?.get(textarea.id)?.initialized
		);
	});
	await page.evaluate(
		() => new Promise((resolve) => window.setTimeout(resolve, 0))
	);
	const wrap = panel.locator(
		'.wp-editor-wrap[id^="wp-modula-img-meta-caption-"]'
	);
	await wrap.locator('.wp-switch-editor.switch-html').click();
	await expect(wrap).toHaveClass(/html-active/);
	const code = wrap.locator('textarea[id^="modula-img-meta-caption-"]');
	await code.click();
	await code.press('ControlOrMeta+a');
	await code.press('Delete');
	await expect(code).toHaveValue('');
}

/*
 * Item text and metadata edited in the Image panel change the canvas at once
 * and are stored, with the attachment's Media Library text, only by the
 * editor save (ADR 0059, explicit-save ticket 05). Written 2026-11-13, not
 * run yet.
 */
test.describe('Item metadata waits for the editor save (explicit-save 05)', () => {
	let originalRows = null;
	let originalMedia = null;
	let originalGutter = null;

	test.beforeEach(async ({ page }) => {
		await openEditor(page);
		originalRows = await catalogRows(page);
		originalMedia = await mediaText(page, Number(originalRows[0].id));
		originalGutter = await page.evaluate(
			async (id) =>
				(
					await window.wp.apiFetch({
						path: `/modula/v2/gallery/${id}/settings`,
					})
				).layout?.gutter,
			gallery.id
		);
	});

	test.afterEach(async ({ page }) => {
		if (originalRows) {
			// Empty text is never written to the Media Library by a gallery
			// save, so put the attachment's own text back first.
			await setMediaText(page, Number(originalRows[0].id), originalMedia);
			await catalogRows(page, originalRows);
		}
		if (originalGutter !== null && originalGutter !== undefined) {
			await page.evaluate(
				({ id, gutter }) =>
					window.wp.apiFetch({
						path: `/modula/v2/gallery/${id}/settings`,
						method: 'PATCH',
						data: { layout: { gutter } },
					}),
				{ id: gallery.id, gutter: originalGutter }
			);
		}
	});

	test('title and alt show on the canvas at once and reach the Media Library only on Save', async ({
		page,
		evidence,
	}) => {
		const attachmentId = Number(originalRows[0].id);
		const tiles = page.locator(tileSelector);
		const writes = countItemWrites(page);
		const panel = await openImagePanel(page, tiles.nth(0));
		const title = `Panel title ${process.env.MODULA_E2E_MODE}`;
		const alt = `Panel alt ${process.env.MODULA_E2E_MODE}`;

		await panel
			.getByRole('textbox', { name: 'Title', exact: true })
			.fill(title);
		await panel
			.getByRole('textbox', { name: 'Alt text', exact: true })
			.fill(alt);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		// The canvas tile shows the new alt before anything is stored.
		await expect(tiles.nth(0).locator('img').first()).toHaveAttribute(
			'alt',
			alt
		);
		// Longer than the former 1000 ms metadata autosave.
		await page.waitForTimeout(1500);
		expect(writes()).toBe(0);
		// Every gallery using the attachment still reads its old text.
		expect(await mediaText(page, attachmentId)).toEqual(originalMedia);
		expect((await catalogRows(page))[0].title).toBe(originalRows[0].title);
		await evidence.capture(page, 'item-metadata-unsaved');

		await saveEditor(page);
		const media = await mediaText(page, attachmentId);
		expect(media.title).toBe(title);
		expect(media.alt).toBe(alt);
		const stored = await catalogRows(page);
		expect(stored[0].title).toBe(title);
		expect(stored[0].alt).toBe(alt);
		await page.reload();
		await expectSaved(page);
	});

	test('a row-only caption cleared and saved with a settings change does not come back', async ({
		page,
		evidence,
	}) => {
		const attachmentId = Number(originalRows[0].id);
		const rowOnly = `Row only caption ${process.env.MODULA_E2E_MODE}`;
		// A row-only caption: on the gallery row, while the Media Library
		// Caption is empty. Every editor save would move it into that Caption.
		await catalogRows(
			page,
			originalRows.map((row, index) =>
				index === 0 ? { ...row, description: rowOnly } : row
			)
		);
		await setMediaText(page, attachmentId, { caption: '' });
		expect((await mediaText(page, attachmentId)).caption).toBe('');

		const tiles = await openEditor(page);
		const panel = await openImagePanel(page, tiles.nth(0));
		await clearCaption(page, panel);
		await page
			.getByRole('button', { name: 'Back to settings', exact: true })
			.click();
		const gutter = await openSpacingSlider(page);
		await gutter.fill(String((Number(originalGutter) || 0) + 1));
		await gutter.press('Tab');
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await evidence.capture(page, 'item-metadata-cleared-caption-unsaved');

		// Items are stored before settings (spec decision 8): the settings
		// write re-reads the stored rows, which no longer hold the caption.
		const itemsSaved = page.waitForResponse((response) =>
			response.url().includes('save-merged-items')
		);
		const settingsSaved = page.waitForResponse(
			(response) =>
				response
					.url()
					.includes(`/modula/v2/gallery/${gallery.id}/settings`) &&
				response.request().method() !== 'GET'
		);
		await saveEditor(page);
		const [items, settings] = await Promise.all([
			itemsSaved,
			settingsSaved,
		]);
		expect(items.ok()).toBe(true);
		expect(settings.ok()).toBe(true);

		expect((await catalogRows(page))[0].description).toBe('');
		expect((await mediaText(page, attachmentId)).caption).toBe('');
		await page.reload();
		const reopened = await openImagePanel(
			page,
			page.locator(tileSelector).nth(0)
		);
		await expect(
			reopened.locator('textarea[id^="modula-img-meta-caption-"]')
		).toHaveValue('');
	});
});
