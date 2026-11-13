const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	expectSaved,
	customGridTile,
	dragCustomGridTile,
} = require('./album-editor.cjs');
const { settingsPanel } = require('./settings-panel.cjs');
const { menuSelect, chooseMenuSelectOption } = require('./menu-select.cjs');
const { saveButton, saveState } = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

/**
 * Albums editor save recovery (explicit-save ticket 08; the file keeps its
 * autosave-era name): an edit sends nothing before Save; a failed settings
 * PATCH keeps the edits and offers Retry, which stores them with a later
 * edit; reopen + anonymous visitor match. A settings edit and a Custom grid
 * move are stored by one Save, members first, without cross-clobber.
 */
if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no album autosave recovery journey', async ({
		page,
	}) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	test('album failed-save retry reopen and mixed settings members persist', async ({
		page,
		evidence,
	}, testInfo) => {
		const album = catalog.albums?.autosaveLayout;
		const membersAlbum = catalog.albums?.autosaveMembers;
		expect(album?.id).toBeTruthy();
		expect(album?.editor).toBeTruthy();
		expect(membersAlbum?.id).toBeTruthy();
		expect(membersAlbum?.editor).toBeTruthy();
		expect(membersAlbum?.galleryA).toBeTruthy();

		const rejectedGutter = 28;
		const retryColumns = 6;

		await page.goto(album.editor);
		await expect(
			page.locator('.modula-album-takeover__shell').first()
		).toBeVisible({ timeout: 60000 });
		const sharedState = () =>
			page.evaluate(
				async ({ layout, members }) => ({
					settings: await window.wp.apiFetch({
						path: `/modula/v2/album/${layout}/settings`,
					}),
					members: await window.wp.apiFetch({
						path: `/modula/v2/album/${members}/members`,
					}),
				}),
				{
					layout: catalog.albums.betaLayout.id,
					members: catalog.albums.betaCustomGridMembers.id,
				}
			);
		const sharedBefore = await sharedState();

		await page
			.getByRole('button', { name: 'Open Layout settings' })
			.click();
		const gutterInput = gutterControl(page);
		await expect(gutterInput).toBeVisible({ timeout: 15000 });
		const startingGutter = Number(await gutterInput.inputValue());
		expect(startingGutter).not.toBe(rejectedGutter);

		const settingsUrl = `**/modula/v2/album/${album.id}/settings*`;
		await page.route(settingsUrl, async (route) => {
			if (!isSettingsWrite(route.request())) {
				return route.continue();
			}
			await route.fulfill({
				status: 503,
				contentType: 'application/json',
				body: JSON.stringify({
					code: 'e2e_save_failure',
					message: 'E2E: save unavailable; your edits are retained.',
					data: { status: 503 },
				}),
			});
		});

		// An edit stays in the editor: nothing is sent before Save.
		const settingsWrites = countWrites(page, album.id, 'settings');
		await gutterInput.fill(String(rejectedGutter));
		await gutterInput.press('Tab');
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await page.waitForTimeout(1500);
		expect(settingsWrites.count()).toBe(0);
		expect(
			Number((await storedSettings(page, album.id)).layout.gutter)
		).toBe(startingGutter);

		// A failed Save keeps the edit and offers Retry.
		const failed = settingsResponse(page, album.id, 503);
		await saveButton(page).click();
		await failed;
		await expect(saveState(page)).toHaveText(
			'E2E: save unavailable; your edits are retained.'
		);
		await expect(gutterInput).toHaveValue(String(rejectedGutter));
		await evidence.capture(page, 'retained-edits-after-save-failure');
		await page.unroute(settingsUrl);

		// A further edit joins the unsaved settings; Retry stores both.
		// Columns is the shared menu select, as the gallery's.
		await expect(menuSelect(page, 'Columns')).toBeVisible({
			timeout: 15000,
		});
		await chooseMenuSelectOption(page, 'Columns', '6 columns');
		const retried = settingsResponse(page, album.id, 200);
		await page
			.getByRole('banner')
			.getByRole('button', { name: 'Retry', exact: true })
			.click();
		const response = await retried;
		const persisted = await response.json();
		expect(Number(persisted.layout.gutter)).toBe(rejectedGutter);
		expect(String(persisted.general.columns)).toBe(String(retryColumns));
		await testInfo.attach('saved-settings-after-retry', {
			body: JSON.stringify(persisted, null, 2),
			contentType: 'application/json',
		});
		await expectSaved(page, 15000);
		await expect(saveButton(page)).toBeDisabled();

		await page.goto(album.editor);
		await expect(
			page.locator('.modula-album-takeover__shell').first()
		).toBeVisible({ timeout: 60000 });
		await page
			.getByRole('button', { name: 'Open Layout settings' })
			.click();
		await expect(gutterControl(page)).toHaveValue(String(rejectedGutter), {
			timeout: 15000,
		});
		await evidence.capture(page, 'editor-reopened');

		const visitor = await evidence.anonymous();
		try {
			const publicPage = await visitor.newPage();
			const nav = await publicPage.goto(
				catalog.pages.albumAutosaveLayout
			);
			expect(nav.ok()).toBe(true);
			const css = (
				await publicPage.locator('style').allTextContents()
			).join('\n');
			const root = `#jtg-album-${album.id}`;
			// 6 columns + gutter 28 → width calc uses gutter*(columns-1)/columns.
			expect(css).toContain(
				`${root}.modula-album .modula-item { width: calc(16.666666666667% - 23.333333333333px)`
			);
			await evidence.capture(publicPage, 'visitor-after-retry');
		} finally {
			await evidence.closeVisitor(visitor);
		}

		// Rapid mixed settings + members: both survive without cross-clobber.
		await page.goto(membersAlbum.editor);
		await expect(
			page.locator('.modula-album-takeover__shell').first()
		).toBeVisible({ timeout: 60000 });
		await expect(page.locator(customGridTile).first()).toBeVisible({
			timeout: 60000,
		});

		const membersBefore = await page.evaluate(async (albumId) => {
			return window.wp.apiFetch({
				path: `/modula/v2/album/${albumId}/members`,
			});
		}, membersAlbum.id);
		const cellBefore = cellFor(membersBefore, membersAlbum.galleryA);
		expect(cellBefore).toBeTruthy();

		await page
			.getByRole('button', { name: 'Open Layout settings' })
			.click();
		const membersGutter = gutterControl(page);
		await expect(membersGutter).toBeVisible({ timeout: 15000 });
		const mixedGutter =
			Number(await membersGutter.inputValue()) === 22 ? 24 : 22;

		const writeOrder = [];
		page.on('request', (request) => {
			const url = request.url();
			if (
				url.includes(`/modula/v2/album/${membersAlbum.id}/members`) &&
				isMembersWrite(request)
			) {
				writeOrder.push('members');
			}
			if (
				url.includes(`/modula/v2/album/${membersAlbum.id}/settings`) &&
				isSettingsWrite(request)
			) {
				writeOrder.push('settings');
			}
		});

		await membersGutter.fill(String(mixedGutter));
		await membersGutter.press('Tab');

		const tile = page
			.locator(customGridTile)
			.filter({
				has: page.locator(
					`[data-modula-image-id="${membersAlbum.galleryA}"]`
				),
			})
			.first();
		const dragTarget =
			(await tile.count()) > 0
				? tile
				: page.locator(customGridTile).nth(1);
		await dragCustomGridTile(page, dragTarget, 140, 50);

		// Both wait for Save; Save stores members first, then settings.
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await page.waitForTimeout(1500);
		expect(writeOrder).toEqual([]);

		const settingsOk = settingsResponse(page, membersAlbum.id, 200);
		const membersOk = membersResponse(page, membersAlbum.id, 200);
		await page.keyboard.press('ControlOrMeta+s');
		const [settingsBody, membersBody] = await Promise.all([
			settingsOk.then((r) => r.json()),
			membersOk.then((r) => r.json()),
		]);
		expect(writeOrder).toEqual(['members', 'settings']);
		expect(Number(settingsBody.layout.gutter)).toBe(mixedGutter);
		const cellAfter = cellFor(membersBody, membersAlbum.galleryA);
		expect(cellAfter).toBeTruthy();
		expect(
			cellAfter.gridX !== cellBefore.gridX ||
				cellAfter.gridY !== cellBefore.gridY
		).toBe(true);

		await expectSaved(page, 15000);

		const settingsReopen = await page.evaluate(async (albumId) => {
			return window.wp.apiFetch({
				path: `/modula/v2/album/${albumId}/settings`,
			});
		}, membersAlbum.id);
		const membersReopen = await page.evaluate(async (albumId) => {
			return window.wp.apiFetch({
				path: `/modula/v2/album/${albumId}/members`,
			});
		}, membersAlbum.id);
		expect(Number(settingsReopen.layout.gutter)).toBe(mixedGutter);
		expect(cellFor(membersReopen, membersAlbum.galleryA)).toEqual(
			cellAfter
		);
		expect(await sharedState()).toEqual(sharedBefore);
		await testInfo.attach('mixed-settings-members-after-save', {
			body: JSON.stringify(
				{ settings: settingsReopen, members: membersReopen },
				null,
				2
			),
			contentType: 'application/json',
		});
	});
}

function isSettingsWrite(request) {
	return (
		request.method() === 'PATCH' ||
		request.headers()['x-http-method-override'] === 'PATCH'
	);
}

function isMembersWrite(request) {
	return (
		request.method() === 'PUT' ||
		request.headers()['x-http-method-override'] === 'PUT'
	);
}

/**
 * Count writes to one album route; `count()` reads how many were sent so far.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @param {'settings'|'members'}            route
 * @return {{ count: () => number }} Writes counter.
 */
function countWrites(page, albumId, route) {
	const isWrite = route === 'settings' ? isSettingsWrite : isMembersWrite;
	let writes = 0;
	page.on('request', (request) => {
		if (
			request.url().includes(`/modula/v2/album/${albumId}/${route}`) &&
			isWrite(request)
		) {
			writes++;
		}
	});
	return { count: () => writes };
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @return {Promise<Object>} The stored grouped settings.
 */
function storedSettings(page, albumId) {
	return page.evaluate(
		(id) => window.wp.apiFetch({ path: `/modula/v2/album/${id}/settings` }),
		albumId
	);
}

function settingsResponse(page, albumId, status = 200) {
	return page.waitForResponse(
		(response) =>
			response.url().includes(`/modula/v2/album/${albumId}/settings`) &&
			isSettingsWrite(response.request()) &&
			response.status() === status,
		{ timeout: 20000 }
	);
}

function membersResponse(page, albumId, status = 200) {
	return page.waitForResponse(
		(response) =>
			response.url().includes(`/modula/v2/album/${albumId}/members`) &&
			isMembersWrite(response.request()) &&
			response.status() === status,
		{ timeout: 20000 }
	);
}

/**
 * The desktop Spacing slider: a device-tabs row with a slider, as the
 * gallery's (album 1:1 ticket 02), under the album panel's own row class.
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
