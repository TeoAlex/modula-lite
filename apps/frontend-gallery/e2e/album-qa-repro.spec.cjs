const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { takeoverSelector } = require('./editor-shell-regions.cjs');
const { openNewBetaAlbum } = require('./album-editor.cjs');
const { saveEditor } = require('./editor-save.cjs');
const { settingSwitch } = require('./settings-panel.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

/**
 * Reproductions for WPChill/modula-pro#922 (Albums V3 initial testing),
 * items 9, 11 and 17. Each case asserts the behavior the reporter expected,
 * so a failure reproduces the report. Observations are attached as JSON.
 * The catalog albums store `_modula_beta` (ADR 0054).
 */

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 * @param {Object}                          data
 * @return {Promise<Object>} Saved grouped settings.
 */
function patchAlbumSettings(page, albumId, data) {
	return page.evaluate(
		({ id, body }) =>
			window.wp.apiFetch({
				path: `/modula/v2/album/${id}/settings`,
				method: 'PATCH',
				data: body,
			}),
		{ id: albumId, body: data }
	);
}

async function openAlbumEditor(page, editorUrl) {
	await page.goto(editorUrl);
	await expect(page.locator(takeoverSelector('shell')).first()).toBeVisible({
		timeout: 60000,
	});
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {RegExp}                          name Accessible name.
 * @return {import('@playwright/test').Locator} The sidebar toggle, rendered as a checkbox or switch.
 */
function switchNamed(page, name) {
	return page
		.getByRole('checkbox', { name })
		.or(page.getByRole('switch', { name }))
		.first();
}

function sidebarControlLabels(page) {
	return page.evaluate(() => {
		const panel =
			document.querySelector('.modula-settings-panel') ||
			document.querySelector('[class*="takeover__sidebar"]');
		if (!panel) {
			return null;
		}
		return Array.from(
			panel.querySelectorAll(
				'input, select, textarea, button, [role="switch"]'
			)
		)
			.filter((el) => el.offsetParent !== null)
			.map(
				(el) =>
					el.getAttribute('aria-label') ||
					el.closest('label, [class*="row"]')?.textContent?.trim() ||
					el.textContent?.trim() ||
					el.tagName
			);
	});
}

if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no album QA reproduction', async ({ page }) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	test('#922 item 9: enabling album Lightbox reveals its options', async ({
		page,
		evidence,
	}, testInfo) => {
		const album = catalog.albums.betaLightbox;
		// Start from Lightbox off, then reload so the editor boots with it.
		await openAlbumEditor(page, album.editor);
		await patchAlbumSettings(page, album.id, {
			lightbox: { enableLightbox: false, enableNavigation: true },
		});

		await openAlbumEditor(page, album.editor);
		await page
			.getByRole('button', { name: 'Open Lightbox settings' })
			.click();
		const toggle = switchNamed(page, /Enable lightbox/i);
		// The options show under the toggle, as the gallery's (album 1:1
		// ticket 02 replaced the "Lightbox options" drill).
		const arrows = settingSwitch(page, 'Prev and next arrows');
		await expect(toggle).toBeVisible();
		await expect(arrows).toHaveCount(0);
		const before = await sidebarControlLabels(page);
		await evidence.capture(page, 'item9-lightbox-off');

		await toggle.click();
		await saveEditor(page);
		const after = await sidebarControlLabels(page);
		await evidence.capture(page, 'item9-lightbox-on');
		const saved = await page.evaluate(
			(id) =>
				window.wp.apiFetch({ path: `/modula/v2/album/${id}/settings` }),
			album.id
		);

		await testInfo.attach('item9-observations.json', {
			body: JSON.stringify(
				{
					savedEnableLightbox: saved?.lightbox?.enableLightbox,
					controlsBefore: before,
					controlsAfter: after,
				},
				null,
				2
			),
			contentType: 'application/json',
		});
		expect(saved?.lightbox?.enableLightbox).toBe(true);
		expect(
			after?.length ?? 0,
			'Lightbox options appear after enabling Lightbox'
		).toBeGreaterThan(before?.length ?? 0);

		// An option change saves and survives reopening.
		await expect(arrows).toBeChecked();
		await evidence.capture(page, 'item9-lightbox-options');
		await arrows.click();
		await saveEditor(page);

		await openAlbumEditor(page, album.editor);
		await page
			.getByRole('button', { name: 'Open Lightbox settings' })
			.click();
		await expect(arrows).not.toBeChecked();
		const reopened = await page.evaluate(
			(id) =>
				window.wp.apiFetch({ path: `/modula/v2/album/${id}/settings` }),
			album.id
		);
		expect(reopened?.lightbox?.enableNavigation).toBe(false);
	});

	test('#922 item 11: album hover colors reach the visitor tile', async ({
		page,
		evidence,
	}, testInfo) => {
		const album = catalog.albums.betaHover;
		const colors = {
			hoverColor: '#aa1122',
			backgroundColor: '#2266bb',
			imageCountColor: '#ff6600',
		};
		const expectedRgb = {
			hoverColor: 'rgb(170, 17, 34)',
			backgroundColor: 'rgb(34, 102, 187)',
			imageCountColor: 'rgb(255, 102, 0)',
		};
		await page.goto(catalog.galleries.visible.editor);
		const observations = {};

		for (const effect of ['under', 'pufrobo']) {
			await patchAlbumSettings(page, album.id, {
				hover: { effect, displayImageCount: true, ...colors },
			});
			const visitor = await evidence.anonymous();
			try {
				const publicPage = await visitor.newPage();
				await publicPage.goto(
					`${catalog.pages.albumBetaHover}?modula_e2e=${effect}`
				);
				const tile = publicPage
					.locator(`#jtg-album-${album.id} .modula-item`)
					.first();
				await expect(tile).toBeVisible();
				await tile.hover();
				await publicPage.waitForTimeout(800);
				observations[effect] = await tile.evaluate((item) => {
					const pick = (el, names) => {
						if (!el) {
							return null;
						}
						const cs = window.getComputedStyle(el);
						return Object.fromEntries(
							names.map((name) => [name, cs[name]])
						);
					};
					const backgrounds = Array.from(
						item.querySelectorAll('*')
					).map((el) => ({
						className: String(el.className),
						...pick(el, ['backgroundColor', 'opacity']),
					}));
					return {
						itemClass: item.className,
						item: pick(item, ['backgroundColor', 'background']),
						figc: pick(item.querySelector('.figc'), [
							'backgroundColor',
						]),
						imageCount: pick(item.querySelector('.image_count'), [
							'color',
							'display',
						]),
						imageCountMarkup:
							item.querySelector('.image_count')?.outerHTML ||
							null,
						image: pick(item.querySelector('img'), ['opacity']),
						backgrounds,
					};
				});
				await evidence.capture(publicPage, `item11-hover-${effect}`);
			} finally {
				await evidence.closeVisitor(visitor);
			}
		}

		// The editor canvas half is gone: the canvas renders the visitor's
		// album components (album-frontend ticket 13), and Pro's
		// AlbumCanvas.parity.test.js checks the canvas against the visitor.
		await testInfo.attach('item11-observations.json', {
			body: JSON.stringify({ colors, observations }, null, 2),
			contentType: 'application/json',
		});

		for (const effect of Object.keys(observations)) {
			const found = JSON.stringify(observations[effect]);
			expect
				.soft(found, `${effect}: hover color painted`)
				.toContain(expectedRgb.hoverColor);
			// Classic albums apply Background color to the Under caption only.
			if (effect === 'under') {
				expect
					.soft(found, `${effect}: background color painted`)
					.toContain(expectedRgb.backgroundColor);
			}
			expect
				.soft(
					observations[effect].imageCount?.color,
					`${effect}: image count color`
				)
				.toBe(expectedRgb.imageCountColor);
		}
	});

	test('#922 item 17: an album created from the listing stays listed', async ({
		page,
		evidence,
	}, testInfo) => {
		const title = `E2E QA listing album ${Date.now()}`;
		let albumId = 0;
		try {
			albumId = await openNewBetaAlbum(page);

			// The shared header's Rename (ticket 04) and the member picker
			// dialog (album 1:1 ticket 09).
			await page.getByRole('button', { name: 'Rename album' }).click();
			const titleInput = page.getByRole('textbox', {
				name: 'Album title',
			});
			await titleInput.fill(title);
			await titleInput.press('Enter');

			// The empty album's own button (ticket 09), not the toolbar's
			// "Add galleries or albums".
			await page
				.getByRole('button', { name: 'Add galleries', exact: true })
				.first()
				.click();
			const picker = page.getByRole('dialog', { name: 'Add galleries' });
			await expect(picker).toBeVisible();
			await picker.getByRole('checkbox').first().check();
			await picker.getByRole('button', { name: 'Add 1 gallery' }).click();
			// The first save stores the title and status, then the members.
			await saveEditor(page);
			await page.waitForLoadState('networkidle');
			await evidence.capture(page, 'item17-saved');

			const stored = await page.evaluate(async (id) => {
				const post = await window.wp.apiFetch({
					path: `/wp/v2/modula-album/${id}?context=edit`,
				});
				return {
					status: post.status,
					title: post.title?.raw,
					galleries: post.meta?.['modula-album-galleries'] ?? null,
				};
			}, albumId);

			await page.locator(takeoverSelector('topbar-exit')).first().click();
			await page.waitForLoadState('networkidle');
			const backUrl = page.url();
			await evidence.capture(page, 'item17-after-back');
			const listed = await page
				.getByText(title, { exact: false })
				.count();

			await testInfo.attach('item17-observations.json', {
				body: JSON.stringify(
					{ albumId, title, stored, backUrl, listed },
					null,
					2
				),
				contentType: 'application/json',
			});
			expect.soft(stored.title, 'title saved').toBe(title);
			expect
				.soft(stored.status, 'album is not left as an auto-draft')
				.not.toBe('auto-draft');
			expect(listed, 'new album is listed after Back').toBeGreaterThan(0);
		} finally {
			if (albumId) {
				await page.goto(catalog.galleries.visible.editor);
				await page.evaluate(
					(id) =>
						window.wp
							.apiFetch({
								path: `/wp/v2/modula-album/${id}?force=true`,
								method: 'DELETE',
							})
							.catch(() => null),
					albumId
				);
			}
		}
	});
}
