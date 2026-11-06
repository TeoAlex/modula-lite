const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

/*
 * Item link stored XSS (item-link-xss ticket 01): a `javascript:` image link
 * is cleaned on save, and one stored before the fix never reaches a tile href
 * or the lightbox follow URL, server-rendered or hydrated.
 */
const fixture = JSON.parse(
	fs.readFileSync(
		path.join(
			process.env.MODULA_E2E_RUN_DIR,
			process.env.MODULA_E2E_MODE,
			'item-link-xss.json'
		)
	)
);
const UNSAFE_URL = /^\s*(javascript|data|vbscript):/i;

/**
 * Every href and follow URL inside one gallery.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          id
 * @return {Promise<string[]>} Attribute values.
 */
function galleryUrls(page, id) {
	return page
		.locator(`#modula-${id}`)
		.evaluate((root) =>
			Array.from(
				root.querySelectorAll('[href], [data-modula-item-url]')
			).flatMap((el) =>
				['href', 'data-modula-item-url']
					.map((name) => el.getAttribute(name))
					.filter((value) => value !== null)
			)
		);
}

test('the merged-items REST save stores an unsafe link as empty', async ({
	page,
}) => {
	await page.goto(fixture.editor_url);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
	const result = await page.evaluate(
		async ({ id, attachmentId, payload }) => {
			const saved = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/upload/save-merged-items`,
				method: 'POST',
				data: { items: [{ id: attachmentId, link: payload }] },
			});
			const rows = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/images`,
			});
			return { ok: saved.ok, links: rows.map((row) => row.link) };
		},
		{
			id: fixture.galleries[0].saved,
			attachmentId: fixture.attachment_id,
			payload: fixture.payload,
		}
	);
	expect(result.ok).toBe(true);
	expect(result.links).toEqual(['']);
});

test('the visitor never gets an unsafe link as a tile href or follow URL', async ({
	evidence,
}) => {
	const visitor = await evidence.anonymous();
	try {
		const html = await (await visitor.request.get(fixture.page)).text();
		expect(html).not.toMatch(
			/(href|data-modula-item-url)\s*=\s*["']\s*javascript:/i
		);

		const publicPage = await visitor.newPage();
		await publicPage.goto(fixture.page);
		await expect(publicPage.locator('body')).not.toHaveClass(/logged-in/);
		for (const gallery of fixture.galleries) {
			for (const id of [gallery.saved, gallery.legacy]) {
				const tile = publicPage.locator(`#modula-${id} .modula-item`);
				await expect(tile.first()).toBeVisible();
				const urls = await galleryUrls(publicPage, id);
				expect(
					urls.filter((url) => UNSAFE_URL.test(url)),
					`${gallery.mode} gallery ${id}`
				).toEqual([]);
			}
		}
		await evidence.capture(publicPage, 'item-link-xss-visitor');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('clicking a legacy unsafe link tile or its lightbox image runs no script', async ({
	evidence,
}) => {
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		for (const gallery of fixture.galleries) {
			await publicPage.goto(fixture.page);
			const tile = publicPage
				.locator(`#modula-${gallery.legacy} .modula-item`)
				.first();
			await tile.scrollIntoViewIfNeeded();
			await tile.click();
			const opened = await publicPage
				.locator('.fancybox__container')
				.waitFor({ state: 'visible', timeout: 3000 })
				.then(() => true)
				.catch(() => false);
			if (opened) {
				// The follow URL fires on a click on the open slide's image (not Fancybox's hidden clone).
				await publicPage
					.locator(
						'.fancybox__slide.is-selected .f-panzoom__content:not(.is-clone)'
					)
					.first()
					.click();
			}
			await publicPage.waitForTimeout(500);
			const ran = await publicPage
				.evaluate(() => window.__modulaItemLinkXss === 1)
				.catch(() => false);
			expect(ran, `${gallery.mode} legacy gallery`).toBe(false);
		}
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
