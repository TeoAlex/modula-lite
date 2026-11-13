const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { openNewBetaAlbum } = require('./album-editor.cjs');
const { saveButton, saveEditor, saveState } = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

const POST_FIELDS_FAILURE = 'E2E: title and status unavailable.';

/**
 * @param {string} url
 * @param {number} albumId
 * @return {string|null} Which write of this album the request is, or null.
 */
function albumWriteKind(url, albumId) {
	const decoded = decodeURIComponent(url);
	if (decoded.includes(`/wp/v2/modula-album/${albumId}`)) {
		return 'post-fields';
	}
	if (decoded.includes(`/modula/v2/album/${albumId}/members`)) {
		return 'members';
	}
	if (decoded.includes(`/modula/v2/album/${albumId}/sorting`)) {
		return 'sorting';
	}
	if (decoded.includes(`/modula/v2/album/${albumId}/settings`)) {
		return 'settings';
	}
	return null;
}

/**
 * @param {import('@playwright/test').Request} request
 * @return {boolean} The request reads (a GET without a method override).
 */
function isRead(request) {
	return (
		request.method() === 'GET' &&
		!request.headers()['x-http-method-override']
	);
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @return {Promise<{ status: string, title: string }>} The stored post status and raw title.
 */
async function readStoredAlbum(page, albumId) {
	return page.evaluate(async (id) => {
		const post = await window.wp.apiFetch({
			path: `/wp/v2/modula-album/${id}?context=edit&_fields=status,title`,
		});
		return { status: post.status, title: post.title.raw };
	}, albumId);
}

/**
 * Let every write of the album through, and read the stored post status
 * right after each one answers, before the editor sends the next.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @return {Promise<Array<{ kind: string, body: Object|null, storedStatus: string }>>} Writes in the order sent; filled as they happen.
 */
async function recordWrites(page, albumId) {
	const writes = [];
	await page.route(
		(url) => albumWriteKind(url.toString(), albumId) !== null,
		async (route) => {
			const request = route.request();
			if (isRead(request)) {
				return route.continue();
			}
			const response = await route.fetch();
			const stored = await readStoredAlbum(page, albumId);
			writes.push({
				kind: albumWriteKind(request.url(), albumId),
				body: request.postDataJSON(),
				storedStatus: stored.status,
			});
			return route.fulfill({ response });
		}
	);
	return writes;
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string}                          label
 */
async function chooseStatus(page, label) {
	const status = page.getByTestId('editor-document-status');
	await status.getByRole('button', { name: /Status/ }).click();
	await page
		.getByRole('menu', { name: 'Status' })
		.getByRole('menuitemradio', { name: label })
		.click();
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string}                          title
 */
async function rename(page, title) {
	await page
		.getByRole('banner')
		.getByRole('button', { name: 'Rename album' })
		.click();
	const field = page.getByRole('textbox', { name: 'Album title' });
	await field.fill(title);
	await field.press('Enter');
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {Promise<void>} After a Responsive change (a settings edit).
 */
async function toggleResponsive(page) {
	const toggle = page.getByRole('switch', { name: /^Responsive$/ });
	if (!(await toggle.isVisible())) {
		await page
			.getByRole('button', { name: 'Open Layout settings' })
			.click();
	}
	await toggle.click();
}

/**
 * Delete a test-owned album from a page that loads `wp.apiFetch`.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 */
async function deleteTestAlbum(page, albumId) {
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

/**
 * The Albums editor saves on an explicit Save through the shared shell
 * (ADR 0059, explicit-save ticket 08): the Save control, the save state,
 * Retry, and the first save of a new album, which writes title and status
 * before any content so an album saved as Draft is never public. Each test
 * runs on a test-owned Add New album, deleted afterwards; the album is an
 * auto-draft owned by the run's administrator, so runner cleanup removes it
 * if a test fails first.
 */
if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no album save status journey', async ({ page }) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	test.describe('Albums editor save (explicit-save 08)', () => {
		test('a new album left without a save stays an auto-draft', async ({
			page,
		}) => {
			const albumId = await openNewBetaAlbum(page);
			try {
				// The menu shows what the first save stores: Published for an administrator.
				await expect(
					page.getByTestId('editor-document-status')
				).toHaveAttribute('data-status', 'publish');
				await expect(saveButton(page)).toBeDisabled();
				await expect(saveState(page)).toHaveAttribute(
					'data-save-status',
					'saved'
				);
				// Nothing unsaved: leaving asks nothing.
				await page.goto('/wp-admin/edit.php?post_type=modula-album');
				expect((await readStoredAlbum(page, albumId)).status).toBe(
					'auto-draft'
				);
			} finally {
				await deleteTestAlbum(page, albumId);
			}
		});

		test('saved with Draft selected, the album is never published', async ({
			page,
			evidence,
		}) => {
			const albumId = await openNewBetaAlbum(page);
			try {
				const writes = await recordWrites(page, albumId);
				await chooseStatus(page, 'Draft');
				await rename(page, 'E2E album first save draft');
				await toggleResponsive(page);
				await expect(saveState(page)).toHaveAttribute(
					'data-save-status',
					'unsaved'
				);
				// Status, title and settings change only the editor.
				await page.waitForTimeout(1500);
				expect(writes).toEqual([]);
				expect((await readStoredAlbum(page, albumId)).status).toBe(
					'auto-draft'
				);
				await evidence.capture(page, 'album-unsaved-before-first-save');

				await saveEditor(page);

				expect(writes.map((write) => write.kind)).toEqual([
					'post-fields',
					'settings',
				]);
				expect(writes[0].body).toMatchObject({
					title: 'E2E album first save draft',
					status: 'draft',
				});
				for (const write of writes) {
					expect(
						write.storedStatus,
						`after the ${write.kind} write`
					).toBe('draft');
				}
				expect(await readStoredAlbum(page, albumId)).toEqual({
					status: 'draft',
					title: 'E2E album first save draft',
				});

				// Later saves use the normal order: content first, post fields last.
				await toggleResponsive(page);
				await chooseStatus(page, 'Published');
				await saveEditor(page);
				expect(writes.slice(2).map((write) => write.kind)).toEqual([
					'settings',
					'post-fields',
				]);
				expect(writes[3].body).toEqual({ status: 'publish' });
			} finally {
				await page.unrouteAll({ behavior: 'ignoreErrors' });
				await deleteTestAlbum(page, albumId);
			}
		});

		test('Cmd/Ctrl+S saves; a rename alone writes only the post', async ({
			page,
		}) => {
			const albumId = await openNewBetaAlbum(page);
			try {
				const writes = await recordWrites(page, albumId);
				await rename(page, 'E2E album keyboard save');
				await page.keyboard.press('ControlOrMeta+s');
				await expect(saveState(page)).toHaveAttribute(
					'data-save-status',
					'saved',
					{ timeout: 15000 }
				);
				// Title and status go through the core REST post write only (ADR 0053).
				expect(writes.map((write) => write.kind)).toEqual([
					'post-fields',
				]);
				expect(writes[0].body).toEqual({
					title: 'E2E album keyboard save',
					status: 'publish',
				});
			} finally {
				await page.unrouteAll({ behavior: 'ignoreErrors' });
				await deleteTestAlbum(page, albumId);
			}
		});

		test('a failed title and status write stores nothing else; Retry finishes the save', async ({
			page,
			evidence,
		}) => {
			const albumId = await openNewBetaAlbum(page);
			try {
				const contentWrites = [];
				page.on('request', (request) => {
					const kind = albumWriteKind(request.url(), albumId);
					if (kind && kind !== 'post-fields' && !isRead(request)) {
						contentWrites.push(kind);
					}
				});
				await page.route(
					(url) =>
						albumWriteKind(url.toString(), albumId) ===
						'post-fields',
					(route) =>
						route.fulfill({
							status: 503,
							contentType: 'application/json',
							body: JSON.stringify({
								code: 'e2e_save_failure',
								message: POST_FIELDS_FAILURE,
								data: { status: 503 },
							}),
						})
				);
				await chooseStatus(page, 'Draft');
				await toggleResponsive(page);
				await saveButton(page).click();
				await expect(saveState(page)).toHaveText(POST_FIELDS_FAILURE, {
					timeout: 15000,
				});
				await evidence.capture(page, 'album-first-save-failure');
				expect(contentWrites).toEqual([]);
				expect((await readStoredAlbum(page, albumId)).status).toBe(
					'auto-draft'
				);

				// Retry writes the post fields first, then the settings.
				await page.unrouteAll({ behavior: 'ignoreErrors' });
				const writes = await recordWrites(page, albumId);
				await page
					.getByRole('banner')
					.getByRole('button', { name: 'Retry', exact: true })
					.click();
				await expect(saveState(page)).toHaveAttribute(
					'data-save-status',
					'saved',
					{ timeout: 15000 }
				);
				expect(writes.map((write) => write.kind)).toEqual([
					'post-fields',
					'settings',
				]);
				expect(
					writes.every((write) => write.storedStatus === 'draft')
				).toBe(true);
			} finally {
				await page.unrouteAll({ behavior: 'ignoreErrors' });
				await deleteTestAlbum(page, albumId);
			}
		});
	});
}
