// A new gallery stays an auto-draft until its first editor save, which writes
// the title and status first, then the content (ADR 0059, explicit-save
// ticket 06). Each test creates its own gallery through the bare Add New
// screen's editor choice and deletes it; the gallery is an auto-draft owned by
// the run's administrator, so runner cleanup removes it if a test fails first.
const { test, expect } = require('./evidence.cjs');
const {
	expectSaved,
	pressSave,
	retrySave,
	saveEditor,
	saveState,
} = require('./editor-save.cjs');
const { openSpacingSlider } = require('./settings-panel.cjs');

/**
 * Open a new gallery in the new editor.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<number>} The new gallery's id.
 */
async function openNewGallery(page) {
	await page.goto('/wp-admin/post-new.php?post_type=modula-gallery');
	const dialog = page.getByRole('dialog', { name: 'Choose an editor' });
	await dialog.getByRole('button', { name: 'Use the new editor' }).click();
	await page.waitForURL(/\/post\.php\?.*action=edit/);
	const galleryId = Number(new URL(page.url()).searchParams.get('post'));
	expect(galleryId).toBeGreaterThan(0);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible({ timeout: 60000 });
	return galleryId;
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 * @return {Promise<{ status: string, title: string }>} The stored post status and raw title.
 */
async function readStoredPost(page, galleryId) {
	return page.evaluate(async (id) => {
		const post = await window.wp.apiFetch({
			path: `/wp/v2/modula-gallery/${id}?context=edit&_fields=status,title`,
		});
		return { status: post.status, title: post.title.raw };
	}, galleryId);
}

/**
 * Delete a test-owned gallery from a page that loads `wp.apiFetch`.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 */
async function deleteTestGallery(page, galleryId) {
	const removal = await page.evaluate(async (id) => {
		try {
			await window.wp.apiFetch({
				path: `/wp/v2/modula-gallery/${id}?force=true`,
				method: 'DELETE',
			});
			return 'deleted';
		} catch (error) {
			return JSON.stringify(error);
		}
	}, galleryId);
	expect(removal, 'test-owned gallery removal').toBe('deleted');
}

/**
 * @param {string} url
 * @param {number} galleryId
 * @return {string|null} Which write of this gallery the request is, or null.
 */
function galleryWriteKind(url, galleryId) {
	const decoded = decodeURIComponent(url);
	if (decoded.includes(`/wp/v2/modula-gallery/${galleryId}`)) {
		return 'post-fields';
	}
	if (decoded.includes(`/modula/v2/gallery/${galleryId}/settings`)) {
		return 'settings';
	}
	if (decoded.includes(`/modula/v2/gallery/${galleryId}/upload/`)) {
		return 'items';
	}
	return null;
}

/**
 * @param {import('@playwright/test').Request} request
 * @return {boolean} A read: a GET that apiFetch did not turn into a write.
 */
function isRead(request) {
	return (
		request.method() === 'GET' &&
		!request.headers()['x-http-method-override']
	);
}

/**
 * Let every write of the gallery through, and read the stored post status
 * right after each one answers, before the editor sends the next.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 * @return {Promise<Array<{ kind: string, body: Object|null, storedStatus: string }>>} Writes in the order sent; filled as they happen.
 */
async function recordWrites(page, galleryId) {
	const writes = [];
	await page.route(
		(url) => galleryWriteKind(url.toString(), galleryId) !== null,
		async (route) => {
			const request = route.request();
			if (isRead(request)) {
				return route.continue();
			}
			const response = await route.fetch();
			const stored = await readStoredPost(page, galleryId);
			writes.push({
				kind: galleryWriteKind(request.url(), galleryId),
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
 * @return {Promise<void>} After a Spacing change (a settings edit).
 */
async function changeSpacing(page) {
	const gutter = await openSpacingSlider(page);
	const value = Number(await gutter.inputValue()) || 0;
	await gutter.fill(String(value + 2));
	await gutter.press('Tab');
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

test.describe('The first save of a new gallery (explicit-save 06)', () => {
	test('a new gallery left without a save stays an auto-draft', async ({
		page,
	}) => {
		const galleryId = await openNewGallery(page);
		try {
			const status = page.getByTestId('editor-document-status');
			await expect(status).toHaveAttribute('data-status', 'publish');
			// Opening writes nothing, so leaving asks nothing.
			await expectSaved(page);
			await page.goto('/wp-admin/edit.php?post_type=modula-gallery');
			expect((await readStoredPost(page, galleryId)).status).toBe(
				'auto-draft'
			);
		} finally {
			await deleteTestGallery(page, galleryId);
		}
	});

	test('saved with Draft selected, the gallery is never published', async ({
		page,
	}) => {
		const galleryId = await openNewGallery(page);
		try {
			const writes = await recordWrites(page, galleryId);
			await chooseStatus(page, 'Draft');
			await page
				.getByRole('banner')
				.getByRole('button', { name: 'Rename gallery' })
				.click();
			await page.keyboard.type('E2E first save draft');
			await page.keyboard.press('Enter');
			await changeSpacing(page);
			await expect(saveState(page)).toHaveAttribute(
				'data-save-status',
				'unsaved'
			);
			// Status and title change only the editor.
			await page.waitForTimeout(1500);
			expect(writes).toEqual([]);
			expect((await readStoredPost(page, galleryId)).status).toBe(
				'auto-draft'
			);

			await saveEditor(page);

			expect(writes.map((write) => write.kind)).toEqual([
				'post-fields',
				'settings',
			]);
			expect(writes[0].body).toMatchObject({
				title: 'E2E first save draft',
				status: 'draft',
			});
			for (const write of writes) {
				expect(
					write.storedStatus,
					`after the ${write.kind} write`
				).toBe('draft');
			}
			expect(await readStoredPost(page, galleryId)).toEqual({
				status: 'draft',
				title: 'E2E first save draft',
			});

			// Later saves use the normal order: content first, post fields last.
			await changeSpacing(page);
			await chooseStatus(page, 'Published');
			await saveEditor(page);
			expect(writes.slice(2).map((write) => write.kind)).toEqual([
				'settings',
				'post-fields',
			]);
			expect(writes[3].body).toEqual({ status: 'publish' });
		} finally {
			await page.unrouteAll({ behavior: 'ignoreErrors' });
			await deleteTestGallery(page, galleryId);
		}
	});

	test('saved without touching the status menu, the gallery is Published with the fallback title', async ({
		page,
	}) => {
		const galleryId = await openNewGallery(page);
		try {
			const writes = await recordWrites(page, galleryId);
			await changeSpacing(page);

			await saveEditor(page);

			expect(writes.map((write) => write.kind)).toEqual([
				'post-fields',
				'settings',
			]);
			expect(writes[0].body).toEqual({
				title: `Gallery #${galleryId}`,
				status: 'publish',
			});
			expect(writes[0].storedStatus).toBe('publish');
			expect(await readStoredPost(page, galleryId)).toEqual({
				status: 'publish',
				title: `Gallery #${galleryId}`,
			});
		} finally {
			await page.unrouteAll({ behavior: 'ignoreErrors' });
			await deleteTestGallery(page, galleryId);
		}
	});

	test('a failed title and status write stores nothing else', async ({
		page,
	}) => {
		const galleryId = await openNewGallery(page);
		try {
			const settingsWrites = [];
			page.on('request', (request) => {
				if (galleryWriteKind(request.url(), galleryId) === 'settings') {
					settingsWrites.push(request.method());
				}
			});
			// Only the write fails: the stored post is still read below.
			await page.route(
				(url) =>
					galleryWriteKind(url.toString(), galleryId) ===
					'post-fields',
				(route) => {
					if (isRead(route.request())) {
						return route.continue();
					}
					return route.fulfill({
						status: 503,
						contentType: 'application/json',
						body: JSON.stringify({
							code: 'e2e_save_failure',
							message: 'E2E: title and status unavailable.',
							data: { status: 503 },
						}),
					});
				}
			);
			await chooseStatus(page, 'Draft');
			await changeSpacing(page);
			await pressSave(page);
			await expect(saveState(page)).toHaveText(
				'E2E: title and status unavailable.'
			);
			expect(settingsWrites.filter((m) => m !== 'GET')).toEqual([]);
			expect((await readStoredPost(page, galleryId)).status).toBe(
				'auto-draft'
			);

			// Retry writes the post fields first, then the settings.
			await page.unrouteAll({ behavior: 'ignoreErrors' });
			const writes = await recordWrites(page, galleryId);
			await retrySave(page);
			expect(writes.map((write) => write.kind)).toEqual([
				'post-fields',
				'settings',
			]);
			expect(
				writes.every((write) => write.storedStatus === 'draft')
			).toBe(true);
		} finally {
			await page.unrouteAll({ behavior: 'ignoreErrors' });
			await deleteTestGallery(page, galleryId);
		}
	});
});
