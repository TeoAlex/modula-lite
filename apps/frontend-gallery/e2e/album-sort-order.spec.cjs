const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { openNewBetaAlbum } = require('./album-editor.cjs');
const {
	expectSaveStatus,
	expectSaved,
	saveEditor,
} = require('./editor-save.cjs');
const {
	sortButton,
	sortPopover,
	reorderDialog,
} = require('./gallery-reorder.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

// The canvas draws the visitor's tiles (album-frontend ticket 13).
const tileTitles = '.modula-album-takeover__members-frame .modula-title';

/**
 * Open the toolbar Sort popover, shared with the gallery (album 1:1 ticket 07).
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<import('@playwright/test').Locator>} Its "Sort by" modes.
 */
async function openSortPopover(page) {
	// The button reads "Sort · <mode>" once the stored mode has loaded.
	await sortButton(page).click({ timeout: 30000 });
	const modes = sortPopover(page).getByRole('radiogroup', {
		name: 'Sort by',
	});
	await expect(modes.getByRole('radio', { checked: true })).toHaveCount(1);
	return modes;
}

async function openAlbum(page, album) {
	await page.goto(album.editor);
	await expectSaved(page, 60000);
	await expect(page.locator(tileTitles).first()).toBeVisible({
		timeout: 30000,
	});
}

/**
 * Albums editor Sort: choosing a sort mode reorders the members canvas; the
 * mode, member order and New items position persist after reopen; Drag and
 * drop opens the Reorder dialog (album 1:1 ticket 08). Uses the Beta merge
 * album (sort mode, member order and New items position restored and
 * verified), plus a test-owned empty album that applies a mode once its
 * stored mode has loaded.
 */
if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no album sort order journey', async ({ page }) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	test('album sort mode reorders members and persists after reopen', async ({
		page,
		evidence,
	}) => {
		const album = catalog.albums?.betaMerge;
		expect(album?.id).toBeTruthy();
		await openAlbum(page, album);

		const snapshot = await page.evaluate(
			async (id) => ({
				sorting: await window.wp.apiFetch({
					path: `/modula/v2/album/${id}/sorting`,
				}),
				members: await window.wp.apiFetch({
					path: `/modula/v2/album/${id}/members`,
				}),
				settings: await window.wp.apiFetch({
					path: `/modula/v2/album/${id}/settings`,
				}),
			}),
			album.id
		);
		const originalPosition =
			snapshot.settings?.general?.uploadPosition === 'start'
				? 'start'
				: 'end';
		const otherPosition = originalPosition === 'start' ? 'end' : 'start';
		const positionLabel = { start: 'Start', end: 'End' };
		const titles = await page.locator(tileTitles).allTextContents();
		expect(titles.length).toBeGreaterThan(1);
		const descending = [...titles].sort((a, b) => b.localeCompare(a));

		try {
			const modes = await openSortPopover(page);
			// New items position is a setting; it is stored by Save with the mode.
			await page
				.getByRole('group', {
					name: 'Where to add new items in the album',
				})
				.getByRole('button', { name: positionLabel[otherPosition] })
				.click();
			await modes.getByRole('radio', { name: 'Title Z–A' }).click();
			await expect(
				modes.getByRole('radio', { name: 'Title Z–A' })
			).toBeChecked({ timeout: 15000 });
			await expect(page.locator(tileTitles)).toHaveText(descending);
			await expectSaveStatus(page, 'unsaved');
			await page.keyboard.press('Escape');
			await saveEditor(page);
			await evidence.capture(page, 'album-sort-title-za');

			await openAlbum(page, album);
			await expect(page.locator(tileTitles)).toHaveText(descending);
			const reopened = await openSortPopover(page);
			await expect(
				reopened.getByRole('radio', { name: 'Title Z–A' })
			).toBeChecked();
			await expect(
				page
					.getByRole('group', {
						name: 'Where to add new items in the album',
					})
					.getByRole('button', { name: positionLabel[otherPosition] })
			).toHaveAttribute('aria-pressed', 'true');

			// Drag and drop opens the Reorder dialog; Cancel keeps the order.
			await reopened
				.getByRole('radio', { name: 'Drag and drop reorder' })
				.click();
			const dialog = reorderDialog(page);
			await expect(dialog).toBeVisible({ timeout: 15000 });
			await expect(dialog.getByRole('listitem').first()).toBeVisible();
			// Whatever the mode change leaves unsaved stays unsaved: the test
			// ends on this page and `finally` restores the stored album.
			await dialog.getByRole('button', { name: 'Cancel' }).click();
			await expect(dialog).toBeHidden();
		} finally {
			const restored = await page.evaluate(
				async ({ id, sorting, members, position }) => {
					await window.wp.apiFetch({
						path: `/modula/v2/album/${id}/sorting`,
						method: 'PUT',
						data: { sorting: sorting.sorting },
					});
					await window.wp.apiFetch({
						path: `/modula/v2/album/${id}/members`,
						method: 'PUT',
						data: members,
					});
					await window.wp.apiFetch({
						path: `/modula/v2/album/${id}/settings`,
						method: 'PATCH',
						data: { general: { uploadPosition: position } },
					});
					return {
						sorting: await window.wp.apiFetch({
							path: `/modula/v2/album/${id}/sorting`,
						}),
						members: await window.wp.apiFetch({
							path: `/modula/v2/album/${id}/members`,
						}),
						settings: await window.wp.apiFetch({
							path: `/modula/v2/album/${id}/settings`,
						}),
					};
				},
				{ id: album.id, ...snapshot, position: originalPosition }
			);
			expect(restored.members.members.map((m) => m.id)).toEqual(
				snapshot.members.members.map((m) => m.id)
			);
			expect(restored.settings.general.uploadPosition).toBe(
				snapshot.settings.general.uploadPosition
			);
			expect(restored.sorting.sorting).toBe(snapshot.sorting.sorting);
		}
	});

	test('a new album without members applies a sort mode once loaded', async ({
		page,
	}) => {
		const albumId = await openNewBetaAlbum(page);
		await expectSaved(page, 60000);
		try {
			const modes = await openSortPopover(page);
			await modes.getByRole('radio', { name: 'Title A–Z' }).click();
			await expect(
				modes.getByRole('radio', { name: 'Title A–Z' })
			).toBeChecked({ timeout: 15000 });
			// The first save stores title and status, then the sort mode.
			await page.keyboard.press('Escape');
			await saveEditor(page);
			const saved = await page.evaluate(
				(id) =>
					window.wp.apiFetch({
						path: `/modula/v2/album/${id}/sorting`,
					}),
				albumId
			);
			expect(saved.sorting).toBe('titleAZ');
		} finally {
			const removal = await page.evaluate(async (id) => {
				try {
					await window.wp.apiFetch({
						path: `/wp/v2/modula-album/${id}?force=true`,
						method: 'DELETE',
					});
					return 'deleted';
				} catch (error) {
					return JSON.stringify(error);
				}
			}, albumId);
			expect(removal, 'test-owned album removal').toBe('deleted');
		}
	});
}
