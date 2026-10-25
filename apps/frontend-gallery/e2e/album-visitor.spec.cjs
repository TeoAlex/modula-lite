/**
 * Album visitor frontend (Pro album-frontend ticket 01): which albums render
 * with the new frontend, and a Beta Grid album as visitors see it.
 *
 * Fixtures (wordpress.php, "Album visitor frontend"): Beta Grid albums whose
 * rollout gate the visitor fixture turns on, a classic album, a Beta album
 * with the gate off, and a filter-only Beta album on a page where the visitor
 * fixture turns `modula_album_takeover_ui` on. Cleanup removes them with the run.
 */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const albums = catalog.albums.visitor;

test.skip(process.env.MODULA_E2E_MODE !== 'pro', 'Albums are a Pro feature.');

/**
 * The Album visitor frontend's gallery root for an album.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          id   Album post ID.
 */
function visitorAlbum(page, id) {
	return page.locator(`[data-modula-album-visitor] #modula-album-${id}`);
}

/**
 * The classic album's root for an album.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          id   Album post ID.
 */
function classicAlbum(page, id) {
	return page.locator(`#jtg-album-${id}.modula-album`);
}

async function openVisitorPage(evidence, url) {
	const visitor = await evidence.anonymous();
	const page = await visitor.newPage();
	const scripts = [];
	page.on('request', (request) => {
		if (request.resourceType() === 'script') {
			scripts.push(request.url());
		}
	});
	await page.goto(url);
	return { visitor, page, scripts };
}

test('only a stored Beta album with the gate on renders with the album visitor frontend', async ({
	evidence,
}) => {
	const { visitor, page, scripts } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMixed
	);
	try {
		await expect(visitorAlbum(page, albums.grid)).toBeVisible();
		await expect(classicAlbum(page, albums.grid)).toHaveCount(0);

		// A classic album and a Beta album with the gate off keep the classic album.
		for (const id of [albums.classic, albums.gateOff]) {
			await expect(classicAlbum(page, id)).toHaveAttribute(
				'data-config',
				/"albumType":"grid"/
			);
			await expect(
				page.locator(`#jtg-album-${id}[data-modula-album-visitor]`)
			).toHaveCount(0);
			await expect(
				classicAlbum(page, id).locator('.modula-item')
			).toHaveCount(2);
		}
		expect(
			scripts.some((url) => url.includes('/public/album-visitor/'))
		).toBe(true);
		// The gallery's stylesheets, enqueued early as for galleries; not the gallery's loader.
		await expect(
			page.locator(
				'head link[rel="stylesheet"][href*="modula-gallery-bootstrap"]'
			)
		).toHaveCount(1);
		expect(
			scripts.some((url) =>
				url.includes('/assets/js/front/modula-gallery.js')
			)
		).toBe(false);
		await evidence.capture(page, 'beta-and-classic-albums');
	} finally {
		await evidence.closeVisitor(visitor);
	}

	// An album that is Beta only through the takeover filter keeps the classic album.
	const takeover = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorTakeover
	);
	try {
		await expect(
			classicAlbum(takeover.page, albums.filterOnly).locator(
				'.modula-item'
			)
		).toHaveCount(2);
		await expect(
			takeover.page.locator('[data-modula-album-visitor]')
		).toHaveCount(0);
		expect(
			takeover.scripts.some((url) =>
				url.includes('/public/album-visitor/')
			)
		).toBe(false);
	} finally {
		await evidence.closeVisitor(takeover.visitor);
	}
});

test('a Beta Grid album shows its covers and titles in columns with its gutter', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMixed
	);
	try {
		const album = visitorAlbum(page, albums.grid);
		const tiles = album.locator('.modula-item');
		await expect(tiles).toHaveCount(3);
		for (const title of ['Visitor sea', 'Visitor hills', 'Visitor trips']) {
			await expect(album.getByText(title, { exact: true })).toBeVisible();
		}
		await expect(
			album.getByText('Six images', { exact: true })
		).toBeVisible();

		const cover = tiles.first().locator('img.pic');
		await expect(cover).toHaveAttribute(
			'src',
			new RegExp(`/${albums.cover}-`)
		);
		await expect
			.poll(() => cover.evaluate((img) => img.naturalWidth))
			.toBeGreaterThan(0);

		// Three columns, side by side, 24px apart (the album's gutter).
		const boxes = await Promise.all(
			[0, 1, 2].map((index) => tiles.nth(index).boundingBox())
		);
		expect(boxes[1].x).toBeGreaterThan(boxes[0].x);
		expect(boxes[2].x).toBeGreaterThan(boxes[1].x);
		for (const index of [1, 2]) {
			const previous = boxes[index - 1];
			expect(
				Math.abs(boxes[index].x - (previous.x + previous.width) - 24)
			).toBeLessThanOrEqual(1);
		}
		await evidence.capture(page, 'beta-grid-album');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('a gallery member opens its own images in the lightbox, and a nested album opens its page', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMixed
	);
	try {
		const album = visitorAlbum(page, albums.grid);
		const gallery = album.locator('a[data-modula-album-member]').first();
		await expect(gallery).toHaveAttribute('href', '#');
		await gallery.click();

		const lightbox = page.locator('.modula-fancybox-container');
		const selected = lightbox.locator(
			'.fancybox__slide.is-selected img:not(.is-clone)'
		);
		await expect(lightbox).toBeVisible();
		await expect(selected).toHaveAttribute('src', albums.firstImageUrl);
		await evidence.capture(page, 'member-gallery-lightbox');
		// The gallery's own images, in order, to its last one (not the album's covers).
		for (let number = 2; number <= albums.lightboxCount; number++) {
			await page.keyboard.press('ArrowRight');
			await expect(selected).toHaveAttribute(
				'src',
				new RegExp(`/image-${number}\\.jpg$`)
			);
		}
		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
		expect(page.url()).toBe(catalog.pages.albumVisitorMixed);

		const nestedLink = album.locator('a[data-modula-album-member]').nth(2);
		await expect(nestedLink).toHaveAttribute('href', albums.nestedUrl);
		await Promise.all([
			page.waitForURL(albums.nestedUrl),
			nestedLink.click(),
		]);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('with the lightbox off, a member follows its custom URL, else its standalone page', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorLinks
	);
	try {
		await page.route(`${albums.customUrl}**`, (route) =>
			route.fulfill({ contentType: 'text/html', body: '<p>Custom</p>' })
		);
		const album = visitorAlbum(page, albums.links);
		const links = album.locator('a[data-modula-album-member]');
		await expect(links).toHaveCount(2);
		await expect(links.nth(0)).toHaveAttribute('href', albums.customUrl);
		await expect(links.nth(1)).toHaveAttribute(
			'href',
			albums.standaloneUrl
		);

		await Promise.all([
			page.waitForURL(albums.customUrl),
			links.nth(0).click(),
		]);
		await expect(page.locator('.modula-fancybox-container')).toHaveCount(0);

		await page.goto(catalog.pages.albumVisitorLinks);
		await Promise.all([
			page.waitForURL(albums.standaloneUrl),
			visitorAlbum(page, albums.links)
				.locator('a[data-modula-album-member]')
				.nth(1)
				.click(),
		]);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
