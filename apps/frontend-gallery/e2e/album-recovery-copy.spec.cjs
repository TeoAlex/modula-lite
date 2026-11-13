// The Albums editor's recovery copy (ADR 0059, explicit-save ticket 08, as
// ticket 07 for galleries): unsaved changes are kept in this browser;
// reopening the editor offers them with Restore or Discard, and warns when the
// album was saved elsewhere since. Restore without a save stores nothing, the
// Beta flag included (ADR 0053): no write is sent until Save. Uses the run's
// own Custom grid members album; its members, Spacing and title are read first
// and put back after each test, and the copy lives in the run's browser only.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { customGridTile, dragCustomGridTile } = require('./album-editor.cjs');
const { settingsPanel } = require('./settings-panel.cjs');
const { saveEditor, saveState } = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no Albums editor recovery copy', async ({ page }) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	const album = catalog.albums?.autosaveMembers;

	test.describe('Albums editor recovery copy and the Restore / Discard notice (explicit-save 08)', () => {
		let original = null;

		test.beforeEach(async ({ page }) => {
			expect(album?.id).toBeTruthy();
			await page.goto(album.editor);
			original = await storedAlbum(page);
		});

		test.afterEach(async ({ page }) => {
			if (original) {
				await storedAlbum(page, original);
			}
			// The copy is per browser: clear it so no later spec sees the offer.
			await page.evaluate(() => window.localStorage.clear());
		});

		test('reopening offers the unsaved changes; Restore stores nothing, shows them as unsaved, and Save stores them', async ({
			page,
			evidence,
		}) => {
			await openEditor(page);
			const gutter = otherGutter(original);
			await makeUnsavedChanges(page, gutter);

			await leaveAccepting(page, album.editor);
			await openEditor(page);
			const notice = recoveryNotice(page);
			await expect(notice).toBeVisible();
			await expect(notice).not.toContainText('saved elsewhere');
			await evidence.capture(page, 'album-recovery-copy-offered');
			// Nothing is restored without a choice: the editor shows the saved album.
			await expect(saveState(page)).toHaveAttribute(
				'data-save-status',
				'saved'
			);

			const writes = countAlbumWrites(page, album.id);
			await notice.getByRole('button', { name: 'Restore' }).click();
			await expect(notice).toBeHidden();
			await expect(gutterControl(page)).toHaveValue(String(gutter), {
				timeout: 15000,
			});
			await expect(page.getByRole('banner')).toContainText(
				'E2E album recovery copy'
			);
			await expect(saveState(page)).toHaveAttribute(
				'data-save-status',
				'unsaved'
			);
			await evidence.capture(page, 'album-recovery-copy-restored');

			// Restore stored nothing: no write, the album as it was.
			await page.waitForTimeout(1500);
			expect(writes.count()).toBe(0);
			const afterRestore = await storedAlbum(page);
			expect(afterRestore.gutter).toEqual(original.gutter);
			expect(afterRestore.title).toBe(original.title);
			expect(cellFor(afterRestore.members, album.galleryA)).toEqual(
				cellFor(original.members, album.galleryA)
			);

			await saveEditor(page);
			const stored = await storedAlbum(page);
			expect(Number(stored.gutter)).toBe(gutter);
			expect(stored.title).toBe('E2E album recovery copy');
			// The restored Custom grid move is what Save stored.
			expect(cellFor(stored.members, album.galleryA)).not.toEqual(
				cellFor(original.members, album.galleryA)
			);

			// A save that stored everything removes the copy: no offer on reload.
			await page.reload();
			await openEditor(page);
			await expect(recoveryNotice(page)).toHaveCount(0);
		});

		test('Discard removes the copy and leaves the saved album', async ({
			page,
		}) => {
			await openEditor(page);
			await makeUnsavedChanges(page, otherGutter(original));

			await leaveAccepting(page, album.editor);
			await openEditor(page);
			const notice = recoveryNotice(page);
			const writes = countAlbumWrites(page, album.id);
			await notice.getByRole('button', { name: 'Discard' }).click();
			await expect(notice).toBeHidden();
			await expect(saveState(page)).toHaveAttribute(
				'data-save-status',
				'saved'
			);

			await page.reload();
			await openEditor(page);
			await expect(recoveryNotice(page)).toHaveCount(0);
			expect(writes.count()).toBe(0);
			const stored = await storedAlbum(page);
			expect(stored.gutter).toEqual(original.gutter);
			expect(stored.title).toBe(original.title);
			expect(cellFor(stored.members, album.galleryA)).toEqual(
				cellFor(original.members, album.galleryA)
			);
		});

		test('an album saved elsewhere since the copy was made is offered with a warning', async ({
			page,
			evidence,
		}) => {
			await openEditor(page);
			await makeUnsavedChanges(page, otherGutter(original));

			// Leave, then save the album from another path (the REST API, as
			// an agent or another tab would).
			await leaveAccepting(
				page,
				'/wp-admin/edit.php?post_type=modula-album'
			);
			await page.evaluate(
				async ({ id, gutter }) =>
					window.wp.apiFetch({
						path: `/modula/v2/album/${id}/settings`,
						method: 'PATCH',
						data: { layout: { gutter } },
					}),
				{ id: album.id, gutter: otherGutter(original) + 2 }
			);

			await openEditor(page);
			const notice = recoveryNotice(page);
			await expect(notice).toContainText(
				'This was saved elsewhere since then. Restore will overwrite those changes.'
			);
			await expect(
				notice.getByRole('button', { name: 'Restore' })
			).toBeVisible();
			await evidence.capture(page, 'album-recovery-copy-saved-elsewhere');
			await notice.getByRole('button', { name: 'Discard' }).click();
			await expect(notice).toBeHidden();
		});
	});

	/**
	 * The stored album: members, Spacing and title. With `restore`, writes
	 * those back first (cleanup).
	 *
	 * @param {import('@playwright/test').Page} page
	 * @param {Object|null}                     [restore]
	 * @return {Promise<{ members: Object, gutter: unknown, title: string }>} What is stored.
	 */
	async function storedAlbum(page, restore = null) {
		return page.evaluate(
			async ({ id, previous }) => {
				if (previous) {
					await window.wp.apiFetch({
						path: `/modula/v2/album/${id}/members`,
						method: 'PUT',
						data: { members: previous.members.members },
					});
					await window.wp.apiFetch({
						path: `/modula/v2/album/${id}/settings`,
						method: 'PATCH',
						data: { layout: { gutter: previous.gutter } },
					});
					await window.wp.apiFetch({
						path: `/wp/v2/modula-album/${id}`,
						method: 'PUT',
						data: { title: previous.title },
					});
				}
				const [members, settings, post] = await Promise.all([
					window.wp.apiFetch({
						path: `/modula/v2/album/${id}/members`,
					}),
					window.wp.apiFetch({
						path: `/modula/v2/album/${id}/settings`,
					}),
					window.wp.apiFetch({
						path: `/wp/v2/modula-album/${id}?context=edit&_fields=title`,
					}),
				]);
				return {
					members,
					gutter: settings.layout.gutter,
					title: post.title.raw,
				};
			},
			{ id: album.id, previous: restore }
		);
	}

	/**
	 * Open the Albums editor and wait for its Custom grid members.
	 *
	 * @param {import('@playwright/test').Page} page
	 */
	async function openEditor(page) {
		if (!page.url().includes(`post=${album.id}`)) {
			await page.goto(album.editor);
		}
		await expect(
			page.locator('.modula-album-takeover__shell').first()
		).toBeVisible({ timeout: 60000 });
		await expect(page.locator(customGridTile).first()).toBeVisible({
			timeout: 60000,
		});
	}

	/**
	 * @param {{ gutter: unknown }} stored
	 * @return {number} A Spacing other than the stored one.
	 */
	function otherGutter(stored) {
		return Number(stored.gutter) === 22 ? 24 : 22;
	}

	/**
	 * Unsaved changes in every album part: a Spacing change, a Custom grid
	 * move and a rename.
	 *
	 * @param {import('@playwright/test').Page} page
	 * @param {number}                          gutter The Spacing to set.
	 */
	async function makeUnsavedChanges(page, gutter) {
		await page
			.getByRole('button', { name: 'Open Layout settings' })
			.click();
		const slider = gutterControl(page);
		await expect(slider).toBeVisible({ timeout: 15000 });
		await slider.fill(String(gutter));
		await slider.press('Tab');

		const tile = page
			.locator(customGridTile)
			.filter({
				has: page.locator(`[data-modula-image-id="${album.galleryA}"]`),
			})
			.first();
		await dragCustomGridTile(page, tile, 140, 50);

		await page
			.getByRole('banner')
			.getByRole('button', { name: 'Rename album' })
			.click();
		const field = page.getByRole('textbox', { name: 'Album title' });
		await field.fill('E2E album recovery copy');
		await field.press('Enter');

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

	/**
	 * @param {import('@playwright/test').Page} page
	 * @return {import('@playwright/test').Locator} The recovery copy's offer.
	 */
	function recoveryNotice(page) {
		return page.getByRole('region', { name: 'Unsaved changes found' });
	}

	/**
	 * Count the album's writes from now on: members, sorting and settings
	 * (the v2 routes that mark the album Beta) and the core title/status write.
	 *
	 * @param {import('@playwright/test').Page} page
	 * @param {number}                          albumId
	 * @return {{ count: () => number }} Writes counter.
	 */
	function countAlbumWrites(page, albumId) {
		const routes = [
			`/modula/v2/album/${albumId}/`,
			`/wp/v2/modula-album/${albumId}`,
		];
		let writes = 0;
		page.on('request', (request) => {
			const method =
				request.headers()['x-http-method-override'] || request.method();
			if (
				method !== 'GET' &&
				routes.some((route) => request.url().includes(route))
			) {
				writes++;
			}
		});
		return { count: () => writes };
	}

	/**
	 * The desktop Spacing slider (as `album-autosave-recovery`).
	 *
	 * @param {import('@playwright/test').Page} page
	 * @return {import('@playwright/test').Locator} The slider.
	 */
	function gutterControl(page) {
		return settingsPanel(page)
			.locator('.modula-albums-editor__field-row--device-tabs')
			.filter({ hasText: 'Spacing' })
			.getByRole('slider')
			.first();
	}

	/**
	 * @param {{ members?: Object[] }} doc      Members document.
	 * @param {number}                 memberId
	 * @return {Object|null} The member's Custom grid cell.
	 */
	function cellFor(doc, memberId) {
		const row = (doc?.members || []).find(
			(entry) => Number(entry.id) === Number(memberId)
		);
		if (!row) {
			return null;
		}
		return {
			gridX: row.gridX,
			gridY: row.gridY,
			width: row.width,
			height: row.height,
		};
	}
}
