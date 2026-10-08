const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

const saveStatus = '.modula-takeover__topbar-save-status';
const TITLE_FAILURE = 'E2E: title save unavailable.';

/**
 * Albums editor save status through the shared contract: each write reports
 * under its owner. A failed write shows the shared error state; a successful
 * write of another owner keeps it; a later successful write of the same owner
 * recovers it. Dismissal is covered by the shared save-status model tests
 * (`apps/editor-shell/save-status`); the album's dismissible notice lives in the
 * Sort & order panel, where choosing a sort mode on a new album currently
 * makes no write (editor-shell-parity ticket 08).
 * Runs on a test-owned Add New album, deleted afterwards.
 */
if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no album save status journey', async ({ page }) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	/**
	 * Fail writes to `urlGlob` whose JSON body has `field`, with `message`.
	 *
	 * @param {import('@playwright/test').Page} page
	 * @param {string}                          urlGlob
	 * @param {string}                          field
	 * @param {string}                          message
	 */
	async function failWrites(page, urlGlob, field, message) {
		await page.route(urlGlob, async (route) => {
			const request = route.request();
			const body = request.postDataJSON?.() ?? null;
			const isWrite = ['POST', 'PUT', 'PATCH'].includes(request.method());
			if (!isWrite || !body || !(field in body)) {
				return route.continue();
			}
			await route.fulfill({
				status: 503,
				contentType: 'application/json',
				body: JSON.stringify({
					code: 'e2e_save_failure',
					message,
					data: { status: 503 },
				}),
			});
		});
	}

	test('album writes report and recover per owner', async ({
		page,
		evidence,
	}) => {
		await page.goto('/wp-admin/post-new.php?post_type=modula-album');
		await expect(
			page.locator('.modula-album-takeover__shell').first()
		).toBeVisible({ timeout: 60000 });
		const albumId = Number(await page.locator('#post_ID').inputValue());
		expect(albumId).toBeGreaterThan(0);
		const postUrl = `**/wp/v2/modula-album/${albumId}*`;

		try {
			await expect(page.locator(saveStatus)).toContainText('Saved', {
				timeout: 30000,
			});
			const title = page.getByRole('textbox', { name: 'Album title' });

			// A failed title write shows the shared error state.
			await failWrites(page, postUrl, 'title', TITLE_FAILURE);
			await title.fill('E2E save status album');
			await title.press('Enter');
			await expect(page.locator(saveStatus)).toHaveText(TITLE_FAILURE, {
				timeout: 15000,
			});
			await evidence.capture(page, 'album-title-save-failure');

			// A successful write of another owner (settings) keeps it.
			const settingsSaved = page.waitForResponse(
				(response) =>
					response
						.url()
						.includes(`/modula/v2/album/${albumId}/settings`) &&
					response.request().method() !== 'GET' &&
					response.status() === 200
			);
			await page
				.getByRole('switch', { name: /Custom responsiveness/ })
				.click();
			await settingsSaved;
			await page.waitForLoadState('networkidle');
			await expect(page.locator(saveStatus)).toHaveText(TITLE_FAILURE);

			// A later successful title write recovers it.
			await page.unroute(postUrl);
			await title.fill('E2E save status album (retry)');
			await title.press('Enter');
			await expect(page.locator(saveStatus)).toContainText('Saved', {
				timeout: 15000,
			});
		} finally {
			await page.unroute(postUrl);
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
