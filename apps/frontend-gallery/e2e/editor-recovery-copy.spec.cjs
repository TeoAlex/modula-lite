// The recovery copy (ADR 0059, explicit-save ticket 07): unsaved changes are
// kept in this browser; reopening the editor offers them with Restore or
// Discard, and warns when the gallery was saved elsewhere since. The shared
// Custom Grid gallery's rows, settings and title are read first and put back
// after each test; the copy lives in the run's browser context only.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { saveEditor, saveState } = require('./editor-save.cjs');
const { openSpacingSlider } = require('./settings-panel.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const gallery = catalog.galleries.betaCustomGrid;
const tileSelector =
	'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)';

/**
 * The stored gallery: rows, settings and title. With `restore`, writes those
 * back first (cleanup).
 *
 * @param {import('@playwright/test').Page} page
 * @param {Object|null}                     [restore]
 * @return {Promise<{ rows: Object[], settings: Object, title: string }>} What is stored.
 */
async function storedGallery(page, restore = null) {
	return page.evaluate(
		async ({ id, previous }) => {
			if (previous) {
				await window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/upload/save-merged-items`,
					method: 'POST',
					data: { items: previous.rows },
				});
				await window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
					method: 'PATCH',
					data: {
						layout: { gutter: previous.settings.layout.gutter },
					},
				});
				await window.wp.apiFetch({
					path: `/wp/v2/modula-gallery/${id}`,
					method: 'PUT',
					data: { title: previous.title },
				});
			}
			const [rows, settings, post] = await Promise.all([
				window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/images` }),
				window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
				}),
				window.wp.apiFetch({
					path: `/wp/v2/modula-gallery/${id}?context=edit&_fields=title`,
				}),
			]);
			return { rows, settings, title: post.title.raw };
		},
		{ id: gallery.id, previous: restore }
	);
}

async function openEditor(page) {
	await page.goto(gallery.editor);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
	await expect(page.locator(tileSelector)).toHaveCount(6);
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The recovery copy's offer.
 */
function recoveryNotice(page) {
	return page.getByRole('region', { name: 'Unsaved changes found' });
}

/**
 * Unsaved changes in every part: a Spacing change, a removed tile and a rename.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          gutter The Spacing to set.
 */
async function makeUnsavedChanges(page, gutter) {
	const slider = await openSpacingSlider(page);
	await slider.fill(String(gutter));
	await slider.press('Tab');
	const tiles = page.locator(tileSelector);
	await tiles
		.nth(1)
		.locator('.modula-gallery-preview-item-admin__select-hit')
		.click();
	await page
		.getByRole('button', { name: 'Remove from gallery', exact: true })
		.click();
	await expect(tiles).toHaveCount(5);
	await page.getByRole('button', { name: 'Rename gallery' }).click();
	await page.keyboard.press('ControlOrMeta+a');
	await page.keyboard.type('E2E recovery copy');
	await page.keyboard.press('Enter');
	await expect(saveState(page)).toHaveAttribute(
		'data-save-status',
		'unsaved'
	);
	// Longer than the copy's quiet time (1 s); leaving also writes it.
	await page.waitForTimeout(1500);
}

/**
 * Leave the editor with unsaved changes, accepting the leave confirmation.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url  Where to go.
 */
async function leaveAccepting(page, url) {
	const accept = (dialog) => dialog.accept();
	page.on('dialog', accept);
	await page.goto(url);
	page.off('dialog', accept);
}

test.describe('Recovery copy and the Restore / Discard notice (explicit-save 07)', () => {
	let original = null;

	test.beforeEach(async ({ page }) => {
		await page.goto(gallery.editor);
		original = await storedGallery(page);
	});

	test.afterEach(async ({ page }) => {
		if (original) {
			await storedGallery(page, original);
		}
		// The copy is per browser: clear it so no later spec sees the offer.
		await page.evaluate(() => window.localStorage.clear());
	});

	test('reopening offers the unsaved changes; Restore shows them as unsaved and Save stores them', async ({
		page,
		evidence,
	}) => {
		await openEditor(page);
		const gutter = Number(original.settings.layout.gutter) + 4;
		await makeUnsavedChanges(page, gutter);

		await leaveAccepting(page, gallery.editor);
		await expect(
			page.getByRole('navigation', { name: 'Settings sections' })
		).toBeVisible();
		const notice = recoveryNotice(page);
		await expect(notice).toBeVisible();
		await expect(notice).not.toContainText('saved elsewhere');
		await evidence.capture(page, 'recovery-copy-offered');
		// Nothing is restored without a choice: the editor shows the saved state.
		await expect(page.locator(tileSelector)).toHaveCount(6);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'saved'
		);

		await notice.getByRole('button', { name: 'Restore' }).click();
		await expect(notice).toBeHidden();
		await expect(page.locator(tileSelector)).toHaveCount(5);
		await expect(await openSpacingSlider(page)).toHaveValue(String(gutter));
		await expect(page.getByRole('banner')).toContainText(
			'E2E recovery copy'
		);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		// Restore stored nothing.
		const before = await storedGallery(page);
		expect(before.rows).toHaveLength(6);
		expect(before.title).toBe(original.title);

		await saveEditor(page);
		const stored = await storedGallery(page);
		expect(stored.rows).toHaveLength(5);
		expect(Number(stored.settings.layout.gutter)).toBe(gutter);
		expect(stored.title).toBe('E2E recovery copy');

		// A save that stored everything removes the copy: no offer on reload.
		await page.reload();
		await expect(
			page.getByRole('navigation', { name: 'Settings sections' })
		).toBeVisible();
		await expect(page.locator(tileSelector)).toHaveCount(5);
		await expect(recoveryNotice(page)).toHaveCount(0);
	});

	test('Discard removes the copy and leaves the saved gallery', async ({
		page,
	}) => {
		await openEditor(page);
		await makeUnsavedChanges(
			page,
			Number(original.settings.layout.gutter) + 4
		);

		await leaveAccepting(page, gallery.editor);
		const notice = recoveryNotice(page);
		await notice.getByRole('button', { name: 'Discard' }).click();
		await expect(notice).toBeHidden();
		await expect(page.locator(tileSelector)).toHaveCount(6);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'saved'
		);

		await page.reload();
		await expect(page.locator(tileSelector)).toHaveCount(6);
		await expect(recoveryNotice(page)).toHaveCount(0);
		const stored = await storedGallery(page);
		expect(stored.rows).toHaveLength(6);
		expect(stored.settings.layout.gutter).toEqual(
			original.settings.layout.gutter
		);
		expect(stored.title).toBe(original.title);
	});

	test('a gallery saved elsewhere since the copy was made is offered with a warning', async ({
		page,
		evidence,
	}) => {
		await openEditor(page);
		await makeUnsavedChanges(
			page,
			Number(original.settings.layout.gutter) + 4
		);

		// Leave, then save the gallery from another path (the REST API, as
		// an agent or another tab would).
		await leaveAccepting(
			page,
			'/wp-admin/edit.php?post_type=modula-gallery'
		);
		await page.evaluate(
			async ({ id, gutter }) =>
				window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
					method: 'PATCH',
					data: { layout: { gutter } },
				}),
			{
				id: gallery.id,
				gutter: Number(original.settings.layout.gutter) + 8,
			}
		);

		await openEditor(page);
		const notice = recoveryNotice(page);
		await expect(notice).toContainText(
			'This was saved elsewhere since then. Restore will overwrite those changes.'
		);
		await expect(
			notice.getByRole('button', { name: 'Restore' })
		).toBeVisible();
		await evidence.capture(page, 'recovery-copy-saved-elsewhere');
		await notice.getByRole('button', { name: 'Discard' }).click();
		await expect(notice).toBeHidden();
	});
});
