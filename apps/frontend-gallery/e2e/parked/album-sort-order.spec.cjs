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
 * Albums editor Sort & order: choosing a sort mode reorders the members canvas;
 * the mode, member order and New items position persist after reopen; Drag and
 * drop opens the manual list. Uses the Beta merge album (sort mode, member
 * order and New items position restored and verified), plus a test-owned empty
 * album that applies a mode once the panel has loaded.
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
			const modes = await openSortPanel(page);
			// New items position is a settings write; it persists like the mode.
			await page
				.getByRole('group', {
					name: 'Where to add new items in the album',
				})
				.getByRole('button', { name: positionLabel[otherPosition] })
				.click();
			await expect(page.locator(saveStatus)).toContainText('Saved', {
				timeout: 15000,
			});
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
			await expect(
				page
					.getByRole('group', {
						name: 'Where to add new items in the album',
					})
					.getByRole('button', { name: positionLabel[otherPosition] })
			).toHaveAttribute('aria-pressed', 'true');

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
		await page.goto('/wp-admin/post-new.php?post_type=modula-album');
		await expect(page.locator(saveStatus)).toContainText('Saved', {
			timeout: 60000,
		});
		const albumId = Number(await page.locator('#post_ID').inputValue());
		expect(albumId).toBeGreaterThan(0);
		try {
			const modes = await openSortPanel(page);
			await modes.getByRole('button', { name: 'Title A–Z' }).click();
			await expect(
				modes.getByRole('button', { name: 'Title A–Z' })
			).toHaveAttribute('aria-current', 'true', { timeout: 15000 });
			await expect(page.locator(saveStatus)).toContainText('Saved', {
				timeout: 15000,
			});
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
