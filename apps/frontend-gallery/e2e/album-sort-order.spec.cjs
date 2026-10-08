const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

const saveStatus = '.modula-takeover__topbar-save-status';
const tileTitles = '.modula-album-takeover__member-tile-title';

async function openSortPanel(page) {
	await page
		.locator('.modula-takeover__canvas-toolbar')
		.getByRole('button', { name: 'Sort', exact: true })
		.click();
	const modes = page.getByRole('list', { name: 'Album sort mode' });
	// Modes load after the panel opens; one is selected once loaded.
	await expect(modes.locator('[aria-current="true"]')).toHaveCount(1, {
		timeout: 30000,
	});
	return modes;
}

async function openAlbum(page, album) {
	await page.goto(album.editor);
	await expect(page.locator(saveStatus)).toContainText('Saved', {
		timeout: 60000,
	});
	await expect(page.locator(tileTitles).first()).toBeVisible({
		timeout: 30000,
	});
}

/**
 * Albums editor Sort & order: choosing a sort mode reorders the members canvas,
 * persists the mode and order after reopen, and returns to drag-and-drop.
 * Uses the Beta merge album; its sort mode and member order are restored.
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
			}),
			album.id
		);
		const titles = await page.locator(tileTitles).allTextContents();
		expect(titles.length).toBeGreaterThan(1);
		const descending = [...titles].sort((a, b) => b.localeCompare(a));

		try {
			const modes = await openSortPanel(page);
			await modes.getByRole('button', { name: 'Title Z–A' }).click();
			await expect(
				modes.getByRole('button', { name: 'Title Z–A' })
			).toHaveAttribute('aria-current', 'true', { timeout: 15000 });
			await expect(page.locator(saveStatus)).toContainText('Saved', {
				timeout: 15000,
			});
			await expect(page.locator(tileTitles)).toHaveText(descending);
			await evidence.capture(page, 'album-sort-title-za');

			await openAlbum(page, album);
			await expect(page.locator(tileTitles)).toHaveText(descending);
			const reopened = await openSortPanel(page);
			await expect(
				reopened.getByRole('button', { name: 'Title Z–A' })
			).toHaveAttribute('aria-current', 'true');

			// Drag and drop opens the manual reorder list.
			await reopened
				.getByRole('button', { name: 'Drag and drop reorder' })
				.click();
			await expect(
				page.locator('.modula-album-takeover__reorder-list')
			).toBeVisible({ timeout: 15000 });
			await expect(page.locator(saveStatus)).toContainText('Saved', {
				timeout: 15000,
			});
		} finally {
			const restored = await page.evaluate(
				async ({ id, sorting, members }) => {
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
					return window.wp.apiFetch({
						path: `/modula/v2/album/${id}/sorting`,
					});
				},
				{ id: album.id, ...snapshot }
			);
			expect(restored.sorting).toBe(snapshot.sorting.sorting);
		}
	});
}
