const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { expectSaved, saveEditor, saveState } = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
// The shared Custom Grid gallery: its rows are read first and put back after
// each test, so later specs see the original catalog.
const gallery = catalog.galleries.betaCustomGrid;
const tileSelector =
	'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)';
// A 2 x 2 PNG, uploaded as a test-owned attachment and deleted afterwards.
const UPLOAD_PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP4z8DAAMIM/////w8AH+4F+7C4l8kAAAAASUVORK5CYII=',
	'base64'
);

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
 * Counts the gallery's item writes (every `upload/*` route) from now on. The
 * item-rows route is a GET outside `upload/`, so it is not one.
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

/**
 * A run attachment that is not in the gallery yet, with its Media Library
 * title (what the picker's search matches) and file name (what names its
 * picker tile).
 *
 * @param {import('@playwright/test').Page} page
 * @param {Object[]}                        rows Stored gallery rows.
 * @param {number}                          skip How many such attachments to pass over.
 * @return {Promise<{ id: number, title: string, fileName: string, fileStem: string }>} The attachment.
 */
async function attachmentOutsideGallery(page, rows, skip = 0) {
	const inGallery = new Set(rows.map((row) => Number(row.id)));
	const { id, url } = catalog.attachments.filter(
		(attachment) => !inGallery.has(Number(attachment.id))
	)[skip];
	const media = await page.evaluate(
		(attachmentId) =>
			window.wp.apiFetch({ path: `/wp/v2/media/${attachmentId}` }),
		id
	);
	const fileName = path.basename(url);
	// Every size of the file shares this stem (image-3.jpg, image-3-300x225.jpg).
	const fileStem = fileName.replace(/\.[a-z]+$/i, '');
	return { id, title: media.title.rendered, fileName, fileStem };
}

function addMediaDialog(page) {
	return page.getByRole('dialog', { name: 'Add images and videos' });
}

/*
 * Adding from the Media library, uploading and replacing show at once and are
 * stored only by the editor save (ADR 0059, explicit-save ticket 11). The
 * server builds the rows through the read-only item-rows route.
 */
test.describe('Add, upload and replace wait for the editor save (explicit-save 11)', () => {
	let originalRows = null;
	let uploadedId = 0;

	test.beforeEach(async ({ page }) => {
		await openEditor(page);
		originalRows = await catalogRows(page);
		uploadedId = 0;
	});

	test.afterEach(async ({ page }) => {
		if (originalRows) {
			await catalogRows(page, originalRows);
		}
		if (uploadedId) {
			await page.evaluate(
				(id) =>
					window.wp.apiFetch({
						path: `/wp/v2/media/${id}?force=true`,
						method: 'DELETE',
					}),
				uploadedId
			);
		}
	});

	test('adding from the Media library sends no gallery write until Save; Undo takes it out', async ({
		page,
		evidence,
	}) => {
		const tiles = page.locator(tileSelector);
		const writes = countItemWrites(page);
		const attachment = await attachmentOutsideGallery(page, originalRows);

		await page.getByRole('button', { name: 'Add', exact: true }).click();
		const dialog = addMediaDialog(page);
		await dialog
			.getByRole('searchbox', { name: 'Search media' })
			.fill(attachment.title);
		// Picker tiles are named by file, as on the canvas.
		await dialog
			.getByRole('checkbox', { name: attachment.fileName, exact: true })
			.click();
		const rowsRead = page.waitForResponse(
			(response) =>
				response
					.url()
					.includes(`/modula/v2/gallery/${gallery.id}/item-rows`) &&
				response.request().method() === 'GET'
		);
		await dialog
			.getByRole('button', { name: 'Add 1 image', exact: true })
			.click();
		expect((await rowsRead).ok()).toBe(true);
		await expect(dialog).toBeHidden();
		await expect(tiles).toHaveCount(7);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect(writes()).toBe(0);
		expect(await catalogRows(page)).toHaveLength(6);
		await evidence.capture(page, 'item-add-unsaved');

		await page.getByRole('button', { name: 'Undo: Add image' }).click();
		await expect(tiles).toHaveCount(6);
		await expectSaved(page);

		await page.getByRole('button', { name: 'Redo: Add image' }).click();
		await expect(tiles).toHaveCount(7);
		expect(writes()).toBe(0);

		await saveEditor(page);
		const stored = await catalogRows(page);
		expect(stored.map((row) => Number(row.id))).toContain(attachment.id);
		await page.reload();
		await expect(tiles).toHaveCount(7);
	});

	test('an uploaded file is in the Media Library at once and in the gallery only after Save', async ({
		page,
	}) => {
		const tiles = page.locator(tileSelector);
		const writes = countItemWrites(page);

		await page.getByRole('button', { name: 'Add', exact: true }).click();
		const dialog = addMediaDialog(page);
		await dialog.getByRole('tab', { name: 'Upload files' }).click();
		const created = page.waitForResponse(
			(response) =>
				response.url().includes('/wp/v2/media') &&
				response.request().method() === 'POST'
		);
		await dialog.locator('input[type="file"]').setInputFiles({
			name: 'explicit-save-upload.png',
			mimeType: 'image/png',
			buffer: UPLOAD_PNG,
		});
		uploadedId = Number((await (await created).json()).id);
		expect(uploadedId).toBeGreaterThan(0);

		await expect(dialog).toBeHidden();
		await expect(tiles).toHaveCount(7);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect(writes()).toBe(0);
		// In the Media Library, not in the stored gallery.
		const media = await page.evaluate(
			(id) => window.wp.apiFetch({ path: `/wp/v2/media/${id}` }),
			uploadedId
		);
		expect(Number(media.id)).toBe(uploadedId);
		expect(
			(await catalogRows(page)).map((row) => Number(row.id))
		).not.toContain(uploadedId);

		await saveEditor(page);
		expect(
			(await catalogRows(page)).map((row) => Number(row.id))
		).toContain(uploadedId);
	});

	test('replacing an image shows it at once and stores it only on Save; Undo restores the old one', async ({
		page,
	}) => {
		const tiles = page.locator(tileSelector);
		const writes = countItemWrites(page);
		const attachment = await attachmentOutsideGallery(
			page,
			originalRows,
			1
		);
		const replacedId = Number(originalRows[0].id);

		await tiles.nth(0).dblclick();
		await page
			.getByRole('button', { name: 'Replace', exact: true })
			.first()
			.click();
		const library = page.locator('.media-modal:visible');
		await expect(library).toBeVisible();
		await library.getByRole('tab', { name: 'Media Library' }).click();
		await library
			.locator(`li.attachment[data-id="${attachment.id}"]`)
			.click();
		await library
			.getByRole('button', { name: 'Replace', exact: true })
			.click();
		await expect(library).toBeHidden();

		await expect(tiles.nth(0).locator('img').first()).toHaveAttribute(
			'src',
			new RegExp(`/${attachment.fileStem}(-\\d+x\\d+)?\\.`)
		);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect(writes()).toBe(0);
		expect(Number((await catalogRows(page))[0].id)).toBe(replacedId);

		await page.getByRole('button', { name: 'Undo: Replace image' }).click();
		await expectSaved(page);
		await page.getByRole('button', { name: 'Redo: Replace image' }).click();

		await saveEditor(page);
		const stored = await catalogRows(page);
		expect(Number(stored[0].id)).toBe(attachment.id);
		expect(stored).toHaveLength(6);
	});
});
