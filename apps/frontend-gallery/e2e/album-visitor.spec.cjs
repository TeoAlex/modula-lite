/**
 * Album visitor frontend (Pro album-frontend tickets 01–11): which albums
 * render with the new frontend, Beta Grid, Custom grid and Slider albums as
 * visitors see them, their layout settings (responsive columns, sections,
 * "Galleries to show", width, lazy load), their member text, image count
 * and cursor, what their Motion puts on the tiles (no animation is
 * measured; the maintainer checks the motion itself), the lightbox a
 * gallery member opens: its toolbar, close button, thumbnail strip and
 * share, nested albums: their standalone pages, Back to album and the
 * sibling navigation, in Beta and mixed trees, downloads: each member's
 * button, Download all and the album's ZIP, protection: the password
 * form and Image Guardian, and what the extensions add to the lightbox:
 * EXIF, the license, video and fullscreen, with the gallery lightbox's events,
 * and the album filter bar: filtering members, its counts, default filter
 * and settings, per section, on phones, and none on a Slider album.
 *
 * Fixtures (wordpress.php, "Album visitor frontend"): Beta Grid, Custom grid,
 * Slider, responsive, sections, limited, lazy, text, Motion, lightbox,
 * download, password-protected, Image Guardian, extras (EXIF, license,
 * video, fullscreen) and filtered Beta albums, a classic album, a Beta album
 * whose rollout gate the visitor fixture turns off (the gate is on by
 * default since ticket 12), an album with no stored flag on a page of its
 * own, and three nested trees
 * (`tree`: a Beta parent with a Beta gallery that shows its title and
 * Download all above and below, and Beta, classic and Beta children; a classic
 * parent with a Beta and a classic child; a Beta parent whose Beta and
 * classic children have "Merge galleries and albums" off). Cleanup removes
 * them with the run.
 */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { expectSideFilterBars } = require('./filter-bars.cjs');
const { SIDE_STRIP_GAP, sideStripGap } = require('./thumb-strip.cjs');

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

/**
 * A file's address as an album with the stored defaults shows it: Image
 * Guardian's right-click block, on by default, marks it `mip=1`, as on the
 * classic album.
 *
 * @param {string} url The file's address.
 * @return {string} The address the album shows.
 */
function guardedFile(url) {
	return `${url}?mip=1`;
}

/**
 * @param {import('@playwright/test').Locator} tiles
 * @return {Promise<{ x: number, y: number, width: number, height: number }[]>} Each tile's box, in tile order.
 */
async function tileBoxes(tiles) {
	const count = await tiles.count();
	return Promise.all(
		Array.from({ length: count }, (_, index) =>
			tiles.nth(index).boundingBox()
		)
	);
}

/**
 * @param {Object}                            evidence
 * @param {string}                            url
 * @param {{ width: number, height: number }} [viewport] The visitor's window; the suite's desktop by default.
 * @param {Object}                            [options]  Browser context options; the suite's visitor asks for reduced motion.
 */
async function openVisitorPage(evidence, url, viewport, options = {}) {
	const visitor = await evidence.anonymous(viewport, options);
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

test('only a stored Beta album renders with the album visitor frontend, unless its rollout gate is turned off', async ({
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

	// A page whose only album has no stored flag keeps the classic album and loads no visitor frontend.
	const classicOnly = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorClassicOnly
	);
	try {
		await expect(
			classicAlbum(classicOnly.page, albums.noFlag).locator(
				'.modula-item'
			)
		).toHaveCount(2);
		await expect(
			classicOnly.page.locator('[data-modula-album-visitor]')
		).toHaveCount(0);
		expect(
			classicOnly.scripts.some((url) =>
				url.includes('/public/album-visitor/')
			)
		).toBe(false);
	} finally {
		await evidence.closeVisitor(classicOnly.visitor);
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

test('a Beta Custom grid album keeps each member at its stored cell, in 12 columns with its gutter', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorTypes
	);
	try {
		const album = visitorAlbum(page, albums.customGrid);
		const tiles = album.locator('.modula-item-tiled');
		await expect(tiles).toHaveCount(3);
		for (const title of ['Cell sea', 'Cell hills', 'Cell trips']) {
			await expect(album.getByText(title, { exact: true })).toBeVisible();
		}

		const grid = await album
			.locator('.modula-items.modula-custom-grid')
			.boundingBox();
		const [sea, hills, trips] = await Promise.all(
			[0, 1, 2].map((index) => tiles.nth(index).boundingBox())
		);
		const gutter = 24;
		const cell = (grid.width - gutter * 11) / 12;
		const expectNear = (actual, expected) =>
			expect(Math.abs(actual - expected)).toBeLessThanOrEqual(2);
		// 8 × 4 cells at 0,0; 4 × 4 at 8,0; 12 × 2 at 0,4. Columns are the
		// exact cell width; rows are the cell width rounded, as the gallery packs.
		expectNear(sea.x, grid.x);
		expectNear(sea.y, grid.y);
		expectNear(sea.width, 8 * cell + 7 * gutter);
		expectNear(sea.height, 4 * Math.round(cell) + 3 * gutter);
		expectNear(hills.x, sea.x + sea.width + gutter);
		expectNear(hills.y, sea.y);
		expectNear(hills.width, 4 * cell + 3 * gutter);
		expectNear(trips.x, grid.x);
		expectNear(trips.y, sea.y + sea.height + gutter);
		expectNear(trips.width, grid.width);
		await evidence.capture(page, 'beta-custom-grid-album');

		// A member click works as on a Grid album.
		await album.locator('a[data-modula-album-member]').first().click();
		await expect(page.locator('.modula-fancybox-container')).toBeVisible();
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('a Beta Slider album slides through its members with its dots and thumbnails, and a slide opens its member', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorTypes
	);
	try {
		const album = visitorAlbum(page, albums.slider);
		await expect(album.locator('.modula-slider')).toBeVisible();
		await expect(album.locator('.modula-items .modula-item')).toHaveCount(
			3
		);
		await expect(album.locator('.f-carousel__dots')).toBeVisible();
		const thumbs = album.locator('.f-thumbs');
		await expect(thumbs.locator('img')).toHaveCount(3);
		const showSlide = (number) =>
			thumbs
				.getByRole('button', {
					name: `Slide to #${number}`,
					exact: true,
				})
				.click();
		const selectedLink = album.locator(
			'.modula-item.is-selected a[data-modula-album-member]'
		);
		await expect(selectedLink).toHaveAttribute('href', '#');
		// "Height follows slide" (on by default): the slide is as tall as its cover.
		const selectedCover = album.locator('.modula-item.is-selected img.pic');
		await expect
			.poll(() => selectedCover.evaluate((img) => img.naturalWidth))
			.toBeGreaterThan(0);
		await expect
			.poll(async () => {
				const [slide, cover] = await Promise.all([
					album.locator('.modula-item.is-selected').boundingBox(),
					selectedCover.boundingBox(),
				]);
				return cover.height > 100 && slide.height >= cover.height - 1;
			})
			.toBe(true);
		await evidence.capture(page, 'beta-slider-album');

		// The thumbnails move the slider; the nested album's slide links to its page.
		await showSlide(3);
		await expect(selectedLink).toHaveAttribute('href', albums.nestedUrl);

		// A gallery member's slide opens its own images in the lightbox.
		await showSlide(1);
		await expect(selectedLink).toHaveAttribute('href', '#');
		await selectedLink.click();
		const lightbox = page.locator('.modula-fancybox-container');
		await expect(lightbox).toBeVisible();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected img:not(.is-clone)')
		).toHaveAttribute('src', guardedFile(albums.firstImageUrl));
		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);

		await showSlide(3);
		await Promise.all([
			page.waitForURL(albums.nestedUrl),
			selectedLink.click(),
		]);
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
		await expect(selected).toHaveAttribute(
			'src',
			guardedFile(albums.firstImageUrl)
		);
		// The stored defaults: the toolbar with its close button, the strip at the bottom.
		await expect(lightbox.locator('[data-fancybox-close]')).toBeVisible();
		await expect(lightbox.locator('.fancybox__thumbs')).toBeVisible();
		await expect(
			lightbox.locator('[data-modula-thumbs-sidebar]')
		).toHaveCount(0);
		await evidence.capture(page, 'member-gallery-lightbox');
		// The gallery's own images, in order, to its last one (not the album's covers).
		for (let number = 2; number <= albums.lightboxCount; number++) {
			await page.keyboard.press('ArrowRight');
			await expect(selected).toHaveAttribute(
				'src',
				new RegExp(`/image-${number}\\.jpg\\?mip=1$`)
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

/**
 * Opens the lightbox of an album's first gallery member.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          id   Album post ID.
 * @return {Promise<import('@playwright/test').Locator>} The album's lightbox, open on the gallery's first image.
 */
async function openMemberLightbox(page, id) {
	await visitorAlbum(page, id)
		.locator('a[data-modula-album-member]')
		.first()
		.click();
	const lightbox = page.locator(
		`.modula-fancybox-container.modula-lightbox-album-${id}`
	);
	await expect(lightbox).toBeVisible();
	// The slide's image, not one its caption shows (a license badge).
	await expect(
		lightbox.locator(
			'.fancybox__slide.is-selected img.f-panzoom__content:not(.is-clone)'
		)
	).toHaveAttribute('src', guardedFile(albums.firstImageUrl));
	return lightbox;
}

test("a member's lightbox follows the album's toolbar: no close button with Show close button off, the strip on the right, and sharing on its networks with its email subject", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorLightbox
	);
	try {
		const lightbox = await openMemberLightbox(page, albums.lightboxShare);
		await expect(lightbox.locator('.f-carousel__toolbar')).toBeVisible();
		await expect(lightbox.locator('[data-fancybox-close]')).toHaveCount(0);
		const strip = lightbox.locator('[data-modula-thumbs-sidebar="right"]');
		await expect(strip).toBeVisible();
		// Albums have no Comments column, so the strip docks at the edge.
		await expect
			.poll(() => sideStripGap(strip, 'right'))
			.toEqual({ gap: SIDE_STRIP_GAP, commentsOpen: false });
		await lightbox
			.getByRole('button', { name: 'Slide to #2', exact: true })
			.click();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected img:not(.is-clone)')
		).toHaveAttribute('src', /\/image-2\.jpg\?mip=1$/);
		await evidence.capture(page, 'member-lightbox-share-no-close');

		await lightbox.locator('[data-fancybox-share]').click();
		const share = page.locator(
			'.modula-fancybox-share-dialog .modula-fancybox-share'
		);
		await expect(share).toBeVisible();
		await expect(share.locator('a')).toHaveCount(2);
		await expect(
			share.locator('a[href^="https://www.facebook.com/"]')
		).toHaveAttribute('href', /image-2\.jpg/);
		const email = share.locator('a[href^="mailto:"]');
		await expect(email).toHaveAttribute(
			'href',
			/subject=Album%20visitor%20share&body=See%20http[^&]*image-2\.jpg/
		);
		await evidence.capture(page, 'member-lightbox-share-dialog');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("with Show toolbar off, a member's lightbox has no toolbar, close or share button, keeps its strip on the left, and still closes with Escape", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorLightbox
	);
	try {
		const lightbox = await openMemberLightbox(page, albums.lightboxBare);
		await expect(
			lightbox.locator('[data-modula-thumbs-sidebar="left"]')
		).toBeVisible();
		await expect(lightbox.locator('.f-carousel__toolbar')).toHaveCount(0);
		await expect(lightbox.locator('[data-fancybox-close]')).toHaveCount(0);
		await expect(lightbox.locator('[data-fancybox-share]')).toHaveCount(0);
		await evidence.capture(page, 'member-lightbox-no-toolbar');

		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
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

test('a Beta album switches to its tablet and phone columns and gutters at its own "Treat as" widths', async ({
	evidence,
}) => {
	// The fixture treats a window under 1100px as a tablet and under 700px as a phone.
	for (const { width, columns, gutter } of [
		{ width: 1280, columns: 3, gutter: 24 },
		{ width: 1000, columns: 2, gutter: 12 },
		{ width: 650, columns: 1, gutter: 6 },
	]) {
		const { visitor, page } = await openVisitorPage(
			evidence,
			catalog.pages.albumVisitorLayout,
			{ width, height: 900 }
		);
		try {
			const tiles = visitorAlbum(page, albums.responsive).locator(
				'.modula-item'
			);
			await expect(tiles).toHaveCount(3);
			await expect
				.poll(
					async () =>
						new Set(
							(await tileBoxes(tiles)).map((box) =>
								Math.round(box.x)
							)
						).size
				)
				.toBe(columns);
			// The gap between the first two columns, or the first two tiles of
			// a phone's single column (the masonry lays tiles out by column).
			// Polled: the tiles settle after the columns.
			await expect
				.poll(async () => {
					const axis = columns > 1 ? 'x' : 'y';
					const size = columns > 1 ? 'width' : 'height';
					const boxes = (await tileBoxes(tiles)).sort(
						(a, b) => a[axis] - b[axis]
					);
					const [first] = boxes;
					const next = boxes.find(
						(box) => Math.round(box[axis]) > Math.round(first[axis])
					);
					return Math.round(next[axis] - (first[axis] + first[size]));
				})
				.toBe(gutter);
			await evidence.capture(page, `responsive-album-${width}`);
		} finally {
			await evidence.closeVisitor(visitor);
		}
	}
});

test('with "Merge galleries and albums" off, the album shows its Albums section, then its Galleries section, each under its label', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorLayout
	);
	try {
		const shell = page.locator(
			`#jtg-album-${albums.sections}[data-modula-album-visitor]`
		);
		const albumsSection = shell.locator(
			`#modula-album-${albums.sections}-albums`
		);
		const galleriesSection = shell.locator(
			`#modula-album-${albums.sections}`
		);
		await expect(albumsSection.locator('.modula-item')).toHaveCount(1);
		await expect(galleriesSection.locator('.modula-item')).toHaveCount(2);
		await expect(
			albumsSection.locator('h3.modula-item-album-title')
		).toHaveText('Sub-albums');
		await expect(
			galleriesSection.locator('h3.modula-item-album-title')
		).toHaveText('Collections');
		await expect(
			albumsSection.getByText('Section trips', { exact: true })
		).toBeVisible();

		// The Albums section comes first; each keeps the album order.
		const [albumsBox, galleriesBox, sea, hills] = await Promise.all([
			albumsSection.boundingBox(),
			galleriesSection.boundingBox(),
			galleriesSection
				.getByText('Section sea', { exact: true })
				.boundingBox(),
			galleriesSection
				.getByText('Section hills', { exact: true })
				.boundingBox(),
		]);
		expect(galleriesBox.y).toBeGreaterThanOrEqual(
			albumsBox.y + albumsBox.height - 1
		);
		expect(hills.x).toBeGreaterThan(sea.x);
		await evidence.capture(page, 'album-sections');

		// A gallery member of the Galleries section opens its images.
		await galleriesSection
			.locator('a[data-modula-album-member]')
			.first()
			.click();
		await expect(page.locator('.modula-fancybox-container')).toBeVisible();
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('"Galleries to show" stops the merged list after that many galleries, and a custom album width applies', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorLayout
	);
	try {
		const album = visitorAlbum(page, albums.limit);
		// One gallery, then the nested album; the second gallery is cut.
		await expect(album.locator('.modula-item')).toHaveCount(2);
		await expect(
			album.getByText('Limit sea', { exact: true })
		).toBeVisible();
		await expect(
			album.getByText('Limit trips', { exact: true })
		).toBeVisible();
		await expect(
			album.getByText('Limit hills', { exact: true })
		).toHaveCount(0);
		const box = await album.boundingBox();
		expect(Math.abs(box.width - 500)).toBeLessThanOrEqual(1);
		await evidence.capture(page, 'album-galleries-to-show');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('with lazy load on, the album mounts as it nears the viewport, and its covers load lazily', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorLazy
	);
	try {
		const shell = page.locator(
			`#jtg-album-${albums.lazy}[data-modula-album-visitor]`
		);
		// The bundle has claimed the shell, 3000px below the window.
		await expect(shell).toHaveAttribute(
			'data-modula-album-visitor-mounted',
			'1'
		);
		await page.waitForTimeout(1500);
		await expect(visitorAlbum(page, albums.lazy)).toHaveCount(0);
		// The gallery loader's pending state holds its place meanwhile.
		const pending = shell.getByRole('status');
		await expect(pending).toHaveClass(/modula-gallery__bootstrap-loading/);

		await pending.scrollIntoViewIfNeeded();
		const album = visitorAlbum(page, albums.lazy);
		await expect(album.locator('.modula-item')).toHaveCount(2);
		await expect(pending).toHaveCount(0);
		await expect(album.locator('img.pic').first()).toHaveAttribute(
			'loading',
			'lazy'
		);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/**
 * @param {import('@playwright/test').Locator} locator
 * @param {'::before'|'::after'}               pseudo
 * @return {Promise<{ opacity: string, backgroundImage: string }>} The pseudo-element's computed look.
 */
function pseudoLook(locator, pseudo) {
	return locator.evaluate((element, which) => {
		const style = window.getComputedStyle(element, which);
		return {
			opacity: style.opacity,
			backgroundImage: style.backgroundImage,
		};
	}, pseudo);
}

test("under the image, each member shows its title, caption and image count in the album's colors and sizes, rgba included, as a gallery's text under the image, with its cursor", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorText
	);
	try {
		const album = visitorAlbum(page, albums.textUnder);
		await expect(album.locator('.modula-item')).toHaveCount(2);
		const caption = album.locator('.modula-item-below-caption').first();
		const title = caption.locator('.modula-title');
		await expect(title).toHaveText('Count sea');
		await expect(title).toHaveCSS('color', 'rgba(200, 30, 30, 0.8)');
		await expect(title).toHaveCSS('font-size', '20px');
		const description = caption.locator('.jtg-description');
		await expect(description).toHaveText('Sea caption');
		await expect(description).toHaveCSS('color', 'rgb(18, 52, 86)');
		await expect(description).toHaveCSS('font-size', '15px');
		// Album-frontend ticket 15: the text sits as a gallery's, 8px under the
		// cover, with neither the stored Hover Padding (16) nor the background.
		await expect(caption).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		await expect(caption).toHaveCSS('padding-top', '0px');
		await expect(caption).toHaveCSS('margin-top', '8px');

		// "N images" for a gallery, "N galleries" for a nested album, on each cover.
		const counts = album.locator('.modula-album-image-count');
		await expect(counts).toHaveText([
			`${albums.lightboxCount} images`,
			'1 gallery',
		]);
		await expect(counts.first()).toHaveCSS(
			'color',
			'rgba(255, 200, 0, 0.9)'
		);
		await expect(counts.first()).toHaveCSS('font-size', '13px');
		const [countBox, coverBox] = await Promise.all([
			counts.first().boundingBox(),
			album.locator('.modula-item-image-area').first().boundingBox(),
		]);
		expect(countBox.x).toBeGreaterThanOrEqual(coverBox.x);
		expect(countBox.y + countBox.height).toBeLessThanOrEqual(
			coverBox.y + coverBox.height
		);
		// Painted over the cover: above its siblings, the media shell and the tile link.
		const layers = await counts.first().evaluate((count) =>
			Array.from(count.parentElement.children, (layer) => ({
				isCount: layer === count,
				zIndex: Number(window.getComputedStyle(layer).zIndex) || 0,
			}))
		);
		const countLayer = layers.find((layer) => layer.isCount).zIndex;
		for (const layer of layers.filter((entry) => !entry.isCount)) {
			expect(countLayer).toBeGreaterThan(layer.zIndex);
		}

		await expect(
			album.locator('a[data-modula-album-member]').first()
		).toHaveCSS('cursor', 'crosshair');
		await evidence.capture(page, 'album-text-under');
		await page.emulateMedia({ colorScheme: 'dark' });
		await evidence.capture(page, 'album-text-under-dark');

		// Ticket 16: its classic "Under Image" is "Under the image", with the
		// gallery's still hover (None - with captions) instead of the classic
		// effect, and no Darken on hover, as a gallery's Under Image.
		const tile = album.locator('[data-modula-image-id]').first();
		await expect(tile).not.toHaveClass(/\bmodula-album-classic-under\b/);
		await expect(tile).toHaveClass(/\bmodula-hover-v2--free-slots\b/);
		await expect(tile).not.toHaveClass(/\bmodula-hover-card--dim-addon\b/);
	} finally {
		await evidence.closeVisitor(visitor);
	}

	// On a phone, the album's phone sizes.
	const phone = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorText,
		{ width: 375, height: 800 }
	);
	try {
		const caption = visitorAlbum(phone.page, albums.textUnder)
			.locator('.modula-item-below-caption')
			.first();
		await expect(caption.locator('.modula-title')).toHaveCSS(
			'font-size',
			'11px'
		);
		await expect(caption.locator('.jtg-description')).toHaveCSS(
			'font-size',
			'9px'
		);
	} finally {
		await evidence.closeVisitor(phone.visitor);
	}
});

test("on the image, the title sits on the gallery's scrim in the gallery's white, a hidden caption and the image count stay off, and an uploaded cursor shows", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorText
	);
	try {
		const album = visitorAlbum(page, albums.textOver);
		const tile = album.locator('.modula-item').first();
		await expect(album.locator('.modula-item')).toHaveCount(2);
		// The gallery's still hover: text always shown, in its text grid.
		await expect(tile).toHaveClass(/\bmodula-hover-v2--free-slots\b/);
		await expect(tile).toHaveClass(
			/\bmodula-hover-visibility--title--always\b/
		);
		const title = tile.locator('.figc .modula-title');
		await expect(title).toHaveText('Over sea');
		await expect(title).toBeVisible();
		// The album's default black reads as the gallery's white on the image.
		await expect(title).toHaveCSS('color', 'rgb(255, 255, 255)');
		await expect
			.poll(() => pseudoLook(tile.locator('.figc-inner'), '::before'))
			.toEqual({
				opacity: '1',
				backgroundImage: expect.stringContaining('linear-gradient'),
			});

		await expect(album.getByText('Over caption')).toHaveCount(0);
		await expect(album.locator('.modula-item-below-caption')).toHaveCount(
			0
		);
		await expect(album.locator('.modula-album-image-count')).toHaveCount(0);
		await expect(
			album.locator('a[data-modula-album-member]').first()
		).toHaveCSS(
			'cursor',
			new RegExp(
				`^url\\("${albums.cursorUrl.replace(
					/[.*+?^${}()|[\]\\]/g,
					'\\$&'
				)}"\\), auto$`
			)
		);
		await evidence.capture(page, 'album-text-over');
		await page.emulateMedia({ colorScheme: 'dark' });
		await evidence.capture(page, 'album-text-over-dark');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('an album migrated with the classic "Under Image" as its hover puts the text where "Where it sits" says: on the image', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorText
	);
	try {
		// Ticket 16: Custom with Under Image (album 2095) plays None - with
		// captions, without the Darken on hover its migration had turned on.
		const album = visitorAlbum(page, albums.underOnImage);
		const tile = album.locator('[data-modula-image-id]').first();
		await expect(album.locator('[data-modula-image-id]')).toHaveCount(2);
		await expect(album).not.toHaveClass(/\bmodula-album-classic-hover\b/);
		await expect(tile).not.toHaveClass(/\bmodula-album-classic-under\b/);
		await expect(tile).not.toHaveClass(/\bmodula-hover-card--dim-addon\b/);
		await expect(tile).toHaveClass(
			/\bmodula-hover-visibility--title--always\b/
		);
		const title = tile.locator('.figc .modula-title');
		await expect(title).toHaveText('Placed sea');
		await expect(title).toBeVisible();
		await expect(album.locator('.modula-item-below-caption')).toHaveCount(
			0
		);
		await evidence.capture(page, 'album-under-on-image');
		await page.emulateMedia({ colorScheme: 'dark' });
		await evidence.capture(page, 'album-under-on-image-dark');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("an album's text on the image sits at the bottom left, title above caption, clear of the image count at the top left, on a scrim that runs to the tile's bottom edge", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorText
	);
	try {
		// Ticket 17: whatever slots the hover preset has (None - with
		// captions puts the title near the top centre on a gallery).
		const album = visitorAlbum(page, albums.underOnImage);
		const tiles = album.locator('[data-modula-image-id]');
		await expect(tiles).toHaveCount(2);
		const withCaption = await textPlaces(tiles.nth(0));
		const titleAlone = await textPlaces(tiles.nth(1));

		for (const places of [withCaption, titleAlone]) {
			expect(places.title.align).toBe('left');
			expect(places.title.left - places.tile.left).toBeLessThan(
				places.tile.width * 0.1
			);
			expect(places.count.bottom).toBeLessThan(places.title.top);
		}
		expect(withCaption.caption.align).toBe('left');
		expect(withCaption.title.bottom).toBeLessThanOrEqual(
			withCaption.caption.top
		);
		expect(
			withCaption.tile.bottom - withCaption.caption.bottom
		).toBeLessThan(withCaption.tile.height * 0.15);
		// Inside the cover: the grid takes the room from its gaps, not the tile.
		expect(withCaption.caption.bottom).toBeLessThanOrEqual(
			withCaption.tile.bottom
		);
		// A title without a caption takes the caption's line at the bottom.
		expect(titleAlone.caption).toBeNull();
		expect(titleAlone.tile.bottom - titleAlone.title.bottom).toBeLessThan(
			titleAlone.tile.height * 0.15
		);
		expect(titleAlone.title.bottom).toBeLessThanOrEqual(
			titleAlone.tile.bottom
		);
		// Ticket 18: the scrim runs to the tile's bottom edge, with no fade
		// at the bottom, as the gallery's band would leave a lighter strip.
		for (const tile of [tiles.nth(0), tiles.nth(1)]) {
			const look = await pseudoLook(
				tile.locator('.figc-inner'),
				'::before'
			);
			expect(look.opacity).toBe('1');
			// Full strength (no Darken on hover) at the bottom edge.
			expect(look.backgroundImage).toMatch(
				/rgba\(0, 0, 0, 0\.5\) 100%\)$/
			);
			expect(await bandEnd(tile)).toEqual({
				gridRowEnd: '-1',
				marginBottom: '0px',
				gridToTileBottom: 0,
			});
		}
		await evidence.capture(page, 'album-text-bottom-left');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/**
 * @param {import('@playwright/test').Locator} tile An album tile.
 * @return {Promise<Object>} The tile's, title's, caption's and image count's boxes, with the text alignment; null for what the tile does not print.
 */
function textPlaces(tile) {
	return tile.evaluate((element) => {
		const box = (node) => {
			const rect = node.getBoundingClientRect();
			return {
				left: rect.left,
				top: rect.top,
				bottom: rect.bottom,
				width: rect.width,
				height: rect.height,
				align: window.getComputedStyle(node).textAlign,
			};
		};
		const place = (selector) => {
			const node = element.querySelector(selector);
			return node ? box(node) : null;
		};
		return {
			tile: box(element),
			title: place('.figc .modula-title'),
			caption: place('.figc .jtg-description'),
			count: place('.modula-album-image-count'),
		};
	});
}

/**
 * @param {import('@playwright/test').Locator} tile An album tile with its text on the image.
 * @return {Promise<{gridRowEnd: string, marginBottom: string, gridToTileBottom: number}>} Where the title's scrim band ends: its grid line, its bottom margin, and the text grid's distance to the tile's bottom edge, rounded to px.
 */
function bandEnd(tile) {
	return tile.evaluate((element) => {
		const inner = element.querySelector('.figc-inner');
		const band = window.getComputedStyle(inner, '::before');
		return {
			gridRowEnd: band.gridRowEnd,
			marginBottom: band.marginBottom,
			gridToTileBottom: Math.round(
				element.getBoundingClientRect().bottom -
					inner.getBoundingClientRect().bottom
			),
		};
	});
}

/**
 * @param {import('@playwright/test').Locator} locator
 * @param {string}                             name    Custom property.
 * @return {Promise<string>} Its value on the element.
 */
function cssVar(locator, name) {
	return locator.evaluate(
		(element, property) =>
			window.getComputedStyle(element).getPropertyValue(property).trim(),
		name
	);
}

test('a new Grid album plays Flip wave as its tiles enter view and Tilt on hover, darkened with its Dim color, and holds still on phones while Animate on phones is off, and under reduced motion', async ({
	evidence,
}) => {
	// Motion plays only for a visitor who does not ask for less.
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMotion,
		undefined,
		{ reducedMotion: 'no-preference' }
	);
	try {
		const album = visitorAlbum(page, albums.motionPreset);
		const tiles = album.locator('[data-modula-image-id]');
		await expect(tiles).toHaveCount(2);
		await expect(album).not.toHaveClass(/\bmodula-motion-held\b/);
		// Each tile waits for its entrance and plays it once, as a gallery's.
		for (const tile of await tiles.all()) {
			await expect(tile).toHaveAttribute(
				'data-modula-entrance',
				'played'
			);
		}
		const tile = tiles.first();
		await expect(tile).toHaveClass(/\bmodula-hover-card--tilt\b/);
		await expect(tile).toHaveClass(/\bmodula-hover-card--dim-addon\b/);
		expect(await cssVar(tile, '--modula-hover-overlay-tint')).toBe(
			'#000000'
		);
		expect(await cssVar(tile, '--modula-hover-dim-active-opacity')).toBe(
			'0.4'
		);
		// The preset album draws no classic effect.
		await expect(album).not.toHaveClass(/\bmodula-album-classic-hover\b/);
		await tile.hover();
		await evidence.capture(page, 'album-motion-preset-hover');
	} finally {
		await evidence.closeVisitor(visitor);
	}

	const phone = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMotion,
		{ width: 375, height: 800 },
		{ reducedMotion: 'no-preference' }
	);
	try {
		const album = visitorAlbum(phone.page, albums.motionPreset);
		await expect(album.locator('[data-modula-image-id]')).toHaveCount(2);
		await expect(album).toHaveClass(/\bmodula-motion-held\b/);
		await expect(album.locator('[data-modula-entrance]')).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(phone.visitor);
	}

	// The suite's visitor asks for reduced motion: no tile waits for an entrance.
	const reduced = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMotion
	);
	try {
		const album = visitorAlbum(reduced.page, albums.motionPreset);
		await expect(album).toHaveClass(/\bmodula-respect-reduced-motion\b/);
		await expect(album.locator('[data-modula-image-id]')).toHaveCount(2);
		await expect(album.locator('[data-modula-entrance]')).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(reduced.visitor);
	}
});

test('a migrated album whose classic effect matches no preset plays that effect in the classic markup, over its Dim color, with its classic opacity', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorMotion
	);
	try {
		const album = visitorAlbum(page, albums.motionCustom);
		await expect(album).toHaveClass(/\bmodula-album-classic-hover\b/);
		const tiles = album.locator('[data-modula-image-id]');
		await expect(tiles).toHaveCount(2);
		const tile = tiles.first();
		await expect(tile).not.toHaveClass(/\bmodula-hover-v2\b/);
		const item = tile.locator('.modula-album-classic-item');
		await expect(item).toHaveClass(/\beffect-layla\b/);
		// The Dim color's tint behind the cover, and the classic padding.
		await expect(item).toHaveCSS('background-color', 'rgb(30, 58, 138)');
		await expect(item.locator('h2.jtg-title')).toHaveText('Classic sea');
		await expect(item.locator('.jtg-description')).toHaveText(
			'Classic caption'
		);
		await expect(item.locator('.figc-inner')).toHaveCSS(
			'padding-top',
			'20px'
		);
		// The classic effect stylesheet, scoped to this album, lays out the text area.
		await expect(item.locator('.figc')).toHaveCSS('position', 'absolute');
		// The tile keeps its cover's proportions, as the preset album's tile with the same cover.
		const presetTile = visitorAlbum(page, albums.motionPreset)
			.locator('[data-modula-image-id]')
			.first();
		const [classicBox, presetBox] = await Promise.all([
			tile.boundingBox(),
			presetTile.boundingBox(),
		]);
		expect(Math.abs(classicBox.height - presetBox.height)).toBeLessThan(1);

		// Darken on hover (on, from its opacity 50): the hovered cover's classic opacity.
		await tile.hover();
		await expect(item.locator('img.pic')).toHaveCSS('opacity', '0.5');
		await evidence.capture(page, 'album-motion-custom-hover');
		await page.emulateMedia({ colorScheme: 'dark' });
		await evidence.capture(page, 'album-motion-custom-hover-dark');

		// The tile's link opens the member's images, as every album tile does.
		await item.locator('a.gallery-link[data-modula-album-member]').click();
		await expect(page.locator('.modula-fancybox-container')).toBeVisible();
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

const tree = albums.tree;

/**
 * @param {string} url A tree album's public page (`url`, what a member links) or permalink (what the navigation links).
 * @return {string} The link followed from a tree with Back to album on.
 */
function withBackToAlbum(url) {
	return `${url}?back_to_album=1`;
}

/**
 * The album navigation blocks on an album page: each links the album's
 * previous and next siblings, or leaves one out.
 *
 * @param {import('@playwright/test').Locator} blocks   `.modula-albums-navigation-buttons` of the album.
 * @param {number}                             count    Blocks the parent's position prints (above & below: 2).
 * @param {Object}                             siblings Tree albums the links lead to: `previous` and `next`, each optional.
 */
async function expectAlbumNavigation(blocks, count, siblings) {
	const { previous, next } = siblings;
	await expect(blocks).toHaveCount(count);
	for (const block of await blocks.all()) {
		const previousLink = block.locator('a.modula-prev-album-button');
		const nextLink = block.locator('a.modula-next-album-button');
		await expect(previousLink).toHaveCount(previous ? 1 : 0);
		await expect(nextLink).toHaveCount(next ? 1 : 0);
		if (previous) {
			await expect(previousLink).toHaveAttribute(
				'href',
				withBackToAlbum(previous.permalink)
			);
			await expect(previousLink).toHaveText(previous.title);
		}
		if (next) {
			await expect(nextLink).toHaveAttribute(
				'href',
				withBackToAlbum(next.permalink)
			);
			await expect(nextLink).toHaveText(next.title);
		}
	}
}

/**
 * @param {import('@playwright/test').Locator} upper
 * @param {import('@playwright/test').Locator} lower
 * @return {Promise<boolean>} Whether `upper` is drawn above `lower`, as the visitor sees them.
 */
async function isAbove(upper, lower) {
	const [upperBox, lowerBox] = await Promise.all([
		upper.boundingBox(),
		lower.boundingBox(),
	]);
	return upperBox.y + upperBox.height <= lowerBox.y + 1;
}

test('a Beta album standalone page renders with the new frontend, and a nested album opens its page with its own lightbox, Back to album and its siblings above and below, across a classic sibling and back', async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(evidence, tree.parent.url);
	try {
		// The parent's standalone page: the Album visitor frontend, its assets in the head.
		const parent = visitorAlbum(page, tree.parent.id);
		await expect(parent.locator('.modula-item')).toHaveCount(4);
		await expect(classicAlbum(page, tree.parent.id)).toHaveCount(0);
		await expect(
			page.locator(
				'head link[rel="stylesheet"][href*="modula-gallery-bootstrap"]'
			)
		).toHaveCount(1);
		// A top-level album has no navigation, and no Back to album.
		await expect(
			page.locator(
				'.modula-albums-navigation-buttons, .modula-back-to-album-button'
			)
		).toHaveCount(0);

		const firstLink = parent.locator(
			`a[data-modula-album-member="${tree.first.id}"]`
		);
		await expect(firstLink).toHaveAttribute(
			'href',
			withBackToAlbum(tree.first.url)
		);
		await Promise.all([
			page.waitForURL(withBackToAlbum(tree.first.url)),
			firstLink.click(),
		]);

		// A Beta child: the parent's navigation above and below its album, Back to album last.
		const first = visitorAlbum(page, tree.first.id);
		await expect(first.locator('.modula-item')).toHaveCount(1);
		const blocks = first.locator('.modula-albums-navigation-buttons');
		await expectAlbumNavigation(blocks, 2, { next: tree.middle });
		const items = first.locator('.modula-items');
		expect(await isAbove(blocks.first(), items)).toBe(true);
		expect(await isAbove(items, blocks.last())).toBe(true);
		const back = first.locator('a.modula-back-to-album-button');
		await expect(back).toHaveCount(1);
		await expect(back).toHaveAttribute('href', tree.parent.permalink);
		await expect(back).toHaveText('Back to Album');
		expect(await isAbove(blocks.last(), back)).toBe(true);
		await evidence.capture(page, 'nested-album-navigation');
		await page.emulateMedia({ colorScheme: 'dark' });
		await evidence.capture(page, 'nested-album-navigation-dark');
		await page.emulateMedia({ colorScheme: 'light' });

		// Its gallery opens in the nested album's own lightbox (ticket 06): the
		// toolbar without its close button, the strip on the left.
		await first.locator('a[data-modula-album-member]').click();
		const lightbox = page.locator(
			`.modula-fancybox-container.modula-lightbox-album-${tree.first.id}`
		);
		await expect(lightbox).toBeVisible();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected img:not(.is-clone)')
		).toHaveAttribute('src', guardedFile(albums.firstImageUrl));
		await expect(lightbox.locator('.f-carousel__toolbar')).toBeVisible();
		await expect(lightbox.locator('[data-fancybox-close]')).toHaveCount(0);
		await expect(
			lightbox.locator('[data-modula-thumbs-sidebar="left"]')
		).toBeVisible();
		await evidence.capture(page, 'nested-album-lightbox');
		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);

		// Next, to the classic sibling: the classic album, with the same navigation.
		await Promise.all([
			page.waitForURL(withBackToAlbum(tree.middle.permalink)),
			blocks.first().locator('a.modula-next-album-button').click(),
		]);
		const middle = classicAlbum(page, tree.middle.id);
		await expect(middle.locator('.modula-item')).toHaveCount(1);
		await expectAlbumNavigation(
			middle.locator('.modula-albums-navigation-buttons'),
			2,
			{ previous: tree.first, next: tree.last }
		);
		await expect(
			middle.locator('a.modula-back-to-album-button')
		).toHaveAttribute('href', tree.parent.permalink);
		// To compare with the Beta child's page above.
		await evidence.capture(page, 'nested-classic-album-navigation');

		// Next again, to the last Beta child: only a previous sibling.
		await Promise.all([
			page.waitForURL(withBackToAlbum(tree.last.permalink)),
			middle.locator('a.modula-next-album-button').first().click(),
		]);
		const last = visitorAlbum(page, tree.last.id);
		await expect(last.locator('.modula-item')).toHaveCount(1);
		await expectAlbumNavigation(
			last.locator('.modula-albums-navigation-buttons'),
			2,
			{ previous: tree.middle }
		);

		// Back to album returns to the parent.
		await Promise.all([
			page.waitForURL(tree.parent.permalink),
			last.locator('a.modula-back-to-album-button').click(),
		]);
		await expect(
			visitorAlbum(page, tree.parent.id).locator('.modula-item')
		).toHaveCount(4);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("a Beta album nested in a classic album shows the classic parent's navigation below it and Back to album to the classic parent, and its classic sibling links back", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		tree.classicParent.url
	);
	try {
		const parent = classicAlbum(page, tree.classicParent.id);
		const childLink = parent.locator(
			`a[href="${withBackToAlbum(tree.betaChild.url)}"]`
		);
		await expect(childLink).toHaveCount(1);
		await Promise.all([
			page.waitForURL(withBackToAlbum(tree.betaChild.url)),
			childLink.click(),
		]);

		// The parent places its navigation below only.
		const child = visitorAlbum(page, tree.betaChild.id);
		await expect(child.locator('.modula-item')).toHaveCount(1);
		const blocks = child.locator('.modula-albums-navigation-buttons');
		await expectAlbumNavigation(blocks, 1, { next: tree.classicChild });
		expect(await isAbove(child.locator('.modula-items'), blocks)).toBe(
			true
		);
		await expect(
			child.locator('a.modula-back-to-album-button')
		).toHaveAttribute('href', tree.classicParent.permalink);

		await Promise.all([
			page.waitForURL(withBackToAlbum(tree.classicChild.permalink)),
			blocks.locator('a.modula-next-album-button').click(),
		]);
		const sibling = classicAlbum(page, tree.classicChild.id);
		await expectAlbumNavigation(
			sibling.locator('.modula-albums-navigation-buttons'),
			1,
			{ previous: tree.betaChild }
		);
		await Promise.all([
			page.waitForURL(tree.classicParent.permalink),
			sibling.locator('a.modula-back-to-album-button').click(),
		]);
		await expect(classicAlbum(page, tree.classicParent.id)).toBeVisible();
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('a nested album with "Merge galleries and albums" off prints the navigation above after its first section\'s heading, and the navigation below and Back to album after its last section, Beta as the classic album', async ({
	evidence,
}) => {
	const cases = [
		{
			album: tree.sectionsBeta,
			siblings: { next: tree.sectionsClassic },
			// The Album visitor frontend's shell holds both sections.
			root: (page) => page.locator('[data-modula-album-visitor]'),
			visitorShells: 1,
			capture: 'nested-album-sections-beta',
		},
		{
			album: tree.sectionsClassic,
			siblings: { previous: tree.sectionsBeta },
			// The classic album's sections (`Album_Sections::container_ids()`).
			root: (page) =>
				page.locator(
					`#jtg-album-${tree.sectionsClassic.id}-albums, #jtg-album-${tree.sectionsClassic.id}`
				),
			visitorShells: 0,
			capture: 'nested-album-sections-classic',
		},
	];
	const { visitor, page } = await openVisitorPage(
		evidence,
		withBackToAlbum(cases[0].album.permalink)
	);
	try {
		for (const [index, caseData] of cases.entries()) {
			const { album, siblings, root, visitorShells, capture } = caseData;
			if (index > 0) {
				await page.goto(withBackToAlbum(album.permalink));
			}
			// The Beta child renders with the new frontend, the classic child with the classic album.
			await expect(
				page.locator('[data-modula-album-visitor]')
			).toHaveCount(visitorShells);
			const sections = root(page);

			// Two sections, nested albums first, one tile each.
			const headings = sections.locator('h3.modula-item-album-title');
			await expect(headings).toHaveText(['Trips', 'Seas']);
			const tiles = sections.locator('.modula-item');
			await expect(tiles.first()).toBeVisible();

			const blocks = sections.locator(
				'.modula-albums-navigation-buttons'
			);
			await expectAlbumNavigation(blocks, 2, siblings);
			const back = sections.locator('a.modula-back-to-album-button');
			await expect(back).toHaveCount(1);
			await expect(back).toHaveAttribute(
				'href',
				tree.sectionsParent.permalink
			);

			// Polled: the classic album's script lays its tiles out after load.
			const order = [
				// Above: under the first heading, over the first section's tile and the second heading.
				[headings.first(), blocks.first()],
				[blocks.first(), tiles.first()],
				[blocks.first(), headings.last()],
				// Below: under the last section's tile, then Back to album.
				[tiles.last(), blocks.last()],
				[blocks.last(), back],
			];
			for (const [upper, lower] of order) {
				await expect.poll(() => isAbove(upper, lower)).toBe(true);
			}
			await evidence.capture(page, capture);
		}
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("with the album's lightbox off, a gallery member opens its standalone page, which renders with the new gallery frontend", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(evidence, tree.parent.url);
	try {
		const galleryLink = visitorAlbum(page, tree.parent.id).locator(
			`a[data-modula-album-member="${tree.gallery.id}"]`
		);
		await expect(galleryLink).toHaveAttribute(
			'href',
			withBackToAlbum(tree.gallery.url)
		);
		await Promise.all([
			page.waitForURL(withBackToAlbum(tree.gallery.url)),
			galleryLink.click(),
		]);
		const gallery = page.locator(`#modula-${tree.gallery.id}`);
		await expect(
			page.locator(
				`script[data-modula-gallery][data-modula-gallery-id="modula-${tree.gallery.id}"]`
			)
		).toHaveCount(1);
		await expect(gallery).toHaveClass(/\bmodula-gallery-initialized\b/);
		await expect(gallery.locator('.modula-item')).toHaveCount(
			albums.lightboxCount
		);
		// What its items hooks print stays next to the mount (Lite
		// editor-redesign ticket 94): Back to album after the gallery, linking
		// the gallery's own page as the classic button does (a gallery has no
		// parent), and its schema.org. Its title and Download all above and
		// below are the React tree's, once each.
		const back = page.locator('a.modula-back-to-album-button');
		await expect(back).toHaveCount(1);
		await expect(back).toBeVisible();
		await expect(back).toHaveText('Back to Album');
		await expect(back).toHaveAttribute('href', tree.gallery.permalink);
		expect(await isAbove(gallery.locator('.modula-items'), back)).toBe(
			true
		);
		// Text selectors skip script contents, so read them in the page.
		expect(
			await page.evaluate(
				(schemaId) =>
					[
						...document.querySelectorAll(
							'script[type="application/ld+json"]'
						),
					].filter((script) => script.textContent.includes(schemaId))
						.length,
				`#modula-gallery-${tree.gallery.id}`
			)
		).toBe(1);
		await expect(page.locator('.modula-gallery-title')).toHaveCount(1);
		await expect(gallery.locator('.modula-gallery-title')).toHaveText(
			tree.gallery.title
		);
		await expect(page.locator('.modula-download-all-button')).toHaveCount(
			2
		);
		await expect(
			gallery.locator('.modula-download-all-button')
		).toHaveCount(2);
		await evidence.capture(page, 'nested-gallery-standalone');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/**
 * The ZIP records this spec reads (PKWARE APPNOTE 4.3.12, 4.3.16): the end
 * of central directory record, which locates the entries, and each
 * central directory entry, which names one file.
 */
const ZIP = Object.freeze({
	endSignature: Buffer.from([0x50, 0x4b, 0x05, 0x06]),
	endLength: 22,
	endEntryCount: 10,
	endDirectoryOffset: 16,
	entryNameLength: 28,
	entryExtraLength: 30,
	entryCommentLength: 32,
	entryLength: 46,
});

/**
 * Reads the names in a ZIP's central directory (the download extension
 * stores its images uncompressed, so the archive's body is not scanned).
 *
 * @param {Buffer} zip ZIP archive.
 * @return {string[]} Its entries' names, in archive order; none without a directory.
 */
function zipEntryNames(zip) {
	const end = zip.lastIndexOf(ZIP.endSignature, zip.length - ZIP.endLength);
	if (end === -1) {
		return [];
	}
	const count = zip.readUInt16LE(end + ZIP.endEntryCount);
	const names = [];
	let entry = zip.readUInt32LE(end + ZIP.endDirectoryOffset);
	for (let read = 0; read < count; read++) {
		const nameLength = zip.readUInt16LE(entry + ZIP.entryNameLength);
		const name = entry + ZIP.entryLength;
		names.push(zip.toString('utf8', name, name + nameLength));
		entry +=
			ZIP.entryLength +
			nameLength +
			zip.readUInt16LE(entry + ZIP.entryExtraLength) +
			zip.readUInt16LE(entry + ZIP.entryCommentLength);
	}
	return names;
}

/**
 * @param {import('@playwright/test').Locator} link A download link.
 * @return {Promise<string|null>} The post its `modula-id` names.
 */
async function downloadTarget(link) {
	return new URL(await link.getAttribute('href')).searchParams.get(
		'modula-id'
	);
}

test("every download setting shows: Download all above the first section and below the last, in its label, alignment and colors, its icon in the text color; each member's button in its corner and color; and the lightbox's Download All", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorDownloads
	);
	try {
		const id = albums.downloads;
		const shell = page.locator(
			`#jtg-album-${id}[data-modula-album-visitor]`
		);
		const albumsSection = shell.locator(`#modula-album-${id}-albums`);
		const galleriesSection = shell.locator(`#modula-album-${id}`);
		await expect(galleriesSection.locator('.modula-item')).toHaveCount(1);

		// "Above & below album": once above the first section, under its
		// heading, and once below the last, as the classic album's sections.
		const buttons = shell.locator('.modula-download-all-button');
		await expect(buttons).toHaveCount(2);
		const above = albumsSection.locator('.modula-download-all-button');
		const below = galleriesSection.locator('.modula-download-all-button');
		const [heading, aboveBox, firstTile, lastTile, belowBox] =
			await Promise.all([
				albumsSection
					.locator('h3.modula-item-album-title')
					.boundingBox(),
				above.boundingBox(),
				albumsSection.locator('.modula-item').boundingBox(),
				galleriesSection.locator('.modula-item').boundingBox(),
				below.boundingBox(),
			]);
		expect(aboveBox.y).toBeGreaterThanOrEqual(heading.y + heading.height);
		expect(firstTile.y).toBeGreaterThanOrEqual(
			aboveBox.y + aboveBox.height
		);
		expect(belowBox.y).toBeGreaterThanOrEqual(lastTile.y + lastTile.height);

		for (const button of [above, below]) {
			const link = button.locator('a.modula-download-all');
			await expect(link).toHaveText('Take the album');
			// The whole album's ZIP, as the classic button's `jtg-album-{id}`.
			expect(await downloadTarget(link)).toBe(`album-${id}`);
			await expect(button).toHaveCSS('text-align', 'right');
			await expect(link).toHaveCSS('color', 'rgb(17, 34, 51)');
			await expect(link).toHaveCSS(
				'background-color',
				'rgb(255, 204, 0)'
			);
			// No "Icon color": the icon follows the text, as the gallery's.
			await expect(link.locator('svg')).toHaveCSS(
				'fill',
				'rgb(17, 34, 51)'
			);
		}
		const [aboveLink, albumBox] = await Promise.all([
			above.locator('a').boundingBox(),
			galleriesSection.boundingBox(),
		]);
		expect(
			Math.abs(
				aboveLink.x + aboveLink.width - (albumBox.x + albumBox.width)
			)
		).toBeLessThanOrEqual(10);

		// "Download one image": each member's own ZIP, at the top right in its color, shown on hover.
		const tiles = shell.locator('.modula-item');
		await expect(tiles).toHaveCount(2);
		for (const tile of await tiles.all()) {
			const memberDownload = tile.locator(
				'a.modula-album-member-download'
			);
			await expect(memberDownload).toHaveCount(1);
			expect(await downloadTarget(memberDownload)).toBe(
				await tile
					.locator('a[data-modula-album-member]')
					.getAttribute('data-modula-album-member')
			);
			await expect(memberDownload).toHaveAttribute('download', '');
			await expect(memberDownload).toHaveAttribute(
				'aria-label',
				/^Download Download (sea|trips)$/
			);
			// The member's own download settings gate its ZIP, as the classic
			// button's: the fixture's gallery and nested album keep theirs off.
			const memberZip = await visitor.request.get(
				await memberDownload.getAttribute('href'),
				{ maxRedirects: 0 }
			);
			expect(memberZip.status()).toBe(403);
			await expect(memberDownload).toHaveCSS(
				'color',
				'rgba(255, 51, 102, 0.8)'
			);
			await expect(memberDownload).toHaveCSS('opacity', '0');
			await tile.hover();
			await expect(memberDownload).toHaveCSS('opacity', '1');
			const [tileBox, buttonBox] = await Promise.all([
				tile.boundingBox(),
				memberDownload.boundingBox(),
			]);
			expect(Math.round(buttonBox.y - tileBox.y)).toBe(25);
			expect(
				Math.round(
					tileBox.x + tileBox.width - (buttonBox.x + buttonBox.width)
				)
			).toBe(25);
		}
		await evidence.capture(page, 'album-downloads');

		// The lightbox's Download All zips the whole album too, first in its toolbar.
		const lightbox = await openMemberLightbox(page, id);
		const lightboxDownloadAll = lightbox.locator(
			'.f-carousel__toolbar .modula-fancybox-button.download-all'
		);
		await expect(lightboxDownloadAll).toBeVisible();
		expect(await downloadTarget(lightboxDownloadAll)).toBe(`album-${id}`);
		await evidence.capture(page, 'album-downloads-lightbox');
		// The extension's progress script takes the lightbox's button too.
		const starting = page.waitForRequest(
			(request) =>
				request.url().includes('/admin-ajax.php') &&
				/action=modula_start_download/.test(request.postData() || '')
		);
		const downloading = page.waitForEvent('download');
		await lightboxDownloadAll.click();
		expect(
			new URLSearchParams((await starting).postData()).get('gallery_id')
		).toBe(`album-${id}`);
		expect(await (await downloading).failure()).toBeNull();
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('Download all builds the album\'s ZIP through the download extension: its galleries\' images at "Download size", under its ZIP name', async ({
	evidence,
}, testInfo) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorDownloads
	);
	try {
		const id = albums.downloads;
		const link = page
			.locator(`#jtg-album-${id}[data-modula-album-visitor]`)
			.locator('a.modula-download-all')
			.first();
		const starting = page.waitForRequest(
			(request) =>
				request.url().includes('/admin-ajax.php') &&
				/action=modula_start_download/.test(request.postData() || '')
		);
		const downloading = page.waitForEvent('download');
		await link.click();
		// The extension's progress script builds the ZIP in chunks, as for a gallery's button.
		expect(
			new URLSearchParams((await starting).postData()).get('gallery_id')
		).toBe(`album-${id}`);
		const download = await downloading;
		expect(await download.failure()).toBeNull();
		expect(download.suggestedFilename()).toBe(
			`e2e-album-downloads-${id}.zip`
		);
		const archive = testInfo.outputPath('album.zip');
		await download.saveAs(archive);
		const names = zipEntryNames(fs.readFileSync(archive));
		expect([...new Set(names)].sort()).toEqual(
			[...albums.downloadZipEntries].sort()
		);
		expect(names.every((name) => /-300x225\.jpg$/.test(name))).toBe(true);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("a Slider album draws each member's download button on its slide, in its corner and color, and no Download all with its toggle off", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorDownloads
	);
	try {
		const shell = page.locator(
			`#jtg-album-${albums.downloadsSlider}[data-modula-album-visitor]`
		);
		const slide = shell.locator('.f-carousel__slide.is-selected');
		const memberDownload = slide.locator('a.modula-album-member-download');
		await expect(memberDownload).toHaveCount(1);
		// On a slide it shows without a hover, as the classic slider's.
		await expect(memberDownload).toHaveCSS('opacity', '1');
		await expect(memberDownload).toHaveCSS('color', 'rgb(0, 170, 85)');
		const [imageBox, buttonBox] = await Promise.all([
			slide.locator('img').first().boundingBox(),
			memberDownload.boundingBox(),
		]);
		expect(Math.round(buttonBox.x - imageBox.x)).toBe(25);
		expect(
			Math.round(
				imageBox.y + imageBox.height - (buttonBox.y + buttonBox.height)
			)
		).toBe(25);
		await expect(shell.locator('.modula-download-all-button')).toHaveCount(
			0
		);
		await evidence.capture(page, 'album-downloads-slider');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/**
 * What a visitor sees of the protected album while it is locked: the
 * password form, and nothing of the album's own (no shell, no bootstrap
 * data, no member).
 *
 * @param {import('@playwright/test').Page} page
 */
async function expectLockedAlbum(page) {
	await expect(
		page.locator('form.post-password-form input[name="post_password"]')
	).toBeVisible();
	await expect(page.locator('[data-modula-album-visitor]')).toHaveCount(0);
	await expect(
		page.locator(
			`#modula-album-${albums.protected}, #jtg-album-${albums.protected}`
		)
	).toHaveCount(0);
	const html = await page.content();
	expect(html).not.toContain('Locked sea');
	expect(html).not.toContain('"albumId"');
}

/**
 * Submit the album's password form, as a visitor types it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          username Username or email.
 * @param {string}                          password Password.
 */
async function submitAlbumPassword(page, username, password) {
	const form = page.locator('form.post-password-form');
	await form
		.locator('input[name="password_protect_username"]')
		.fill(username);
	await form.locator('input[name="post_password"]').fill(password);
	// WordPress answers on wp-login.php, then sends the visitor back to the page.
	await Promise.all([
		page.waitForEvent('load'),
		form.locator('input[type="submit"]').click(),
	]);
}

test('a password-protected Beta album prints none of its data until the visitor gives its password and username, under its protect text; a wrong password, a wrong username or the password alone keep it locked', async ({
	evidence,
}) => {
	const login = albums.protectedLogin;
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorProtected
	);
	try {
		const form = page.locator('form.post-password-form');
		await expect(form).toContainText(login.text);
		await expect(
			form.locator('input[name="password_protect_username"]')
		).toBeVisible();
		await expectLockedAlbum(page);
		await evidence.capture(page, 'album-password-form');

		// First, before the visitor ever gives the right username (its cookie
		// would then count): WordPress stores the password cookie itself, so
		// posted without the username, the password alone must not unlock it.
		const postpass = await visitor.request.post(
			new URL(
				'/wp-login.php?action=postpass',
				catalog.pages.albumVisitorProtected
			).href,
			{
				form: { post_password: login.password },
				// WordPress sends the visitor back to the page, and sets the cookie only with somewhere to go.
				headers: { Referer: catalog.pages.albumVisitorProtected },
				maxRedirects: 0,
			}
		);
		expect(postpass.status()).toBe(302);
		await page.reload();
		await expectLockedAlbum(page);

		await submitAlbumPassword(page, 'wrong-album-visitor', login.password);
		await expectLockedAlbum(page);

		await submitAlbumPassword(page, login.username, 'wrong-album-password');
		await expectLockedAlbum(page);

		await submitAlbumPassword(page, login.username, login.password);
		const album = visitorAlbum(page, albums.protected);
		await expect(album.locator('.modula-item')).toHaveCount(1);
		await expect(
			album.getByText('Locked sea', { exact: true })
		).toBeVisible();
		await expect(form).toHaveCount(0);
		// The bootstrap leaves the album's credentials out, as for galleries.
		const html = await page.content();
		expect(html).not.toContain(login.password);
		expect(html).not.toContain(login.username);
		await evidence.capture(page, 'album-password-unlocked');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/** Image Guardian's protected endpoint, as its URL rule builds it (`Url_Protection::build_protected_url()`). */
const PROTECTED_FILE =
	/\/modula-image\/\d+\?size=[^&]+&t=\d+&key=[0-9a-f]{64}&mip=1$/;

/**
 * @param {import('@playwright/test').Locator} image
 * @param {string}                             type  `contextmenu` or `dragstart`.
 * @return {Promise<boolean>} Whether the page blocked the event on the image.
 */
function blocksOn(image, type) {
	return image.evaluate((node, eventType) => {
		const event = new node.ownerDocument.defaultView.MouseEvent(eventType, {
			bubbles: true,
			cancelable: true,
		});
		node.dispatchEvent(event);
		return event.defaultPrevented;
	}, type);
}

/**
 * @param {import('@playwright/test').Locator} image
 * @return {Promise<number>} The image's natural width once it loaded; 0 while it has not.
 */
function loadedWidth(image) {
	return image.evaluate((node) => (node.complete ? node.naturalWidth : 0));
}

test("Image Guardian: a cover's right-click and drag are blocked with the protection message, the album blurs while the tab is away, and its covers and lightbox images load from the protected address; with every switch off, none of it", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorGuardian
	);
	try {
		const guarded = visitorAlbum(page, albums.guardian);
		const open = visitorAlbum(page, albums.guardianOff);
		const cover = guarded.locator('img.pic').first();
		const openCover = open.locator('img.pic').first();
		await expect(cover).toBeVisible();
		await expect(openCover).toBeVisible();

		// "Hide the real file address": the cover loads from the protected
		// endpoint, without a srcset, and no file address is in the bootstrap.
		await expect(cover).toHaveAttribute('src', PROTECTED_FILE);
		expect(await cover.evaluate((node) => node.srcset)).toBe('');
		await expect.poll(() => loadedWidth(cover)).toBeGreaterThan(0);
		expect(
			await page
				.locator(
					`#jtg-album-${albums.guardian} > script[type="application/json"]`
				)
				.textContent()
		).not.toContain('/wp-content/uploads/');
		await expect(openCover).toHaveAttribute(
			'src',
			/\/wp-content\/uploads\/[^?]+\.jpg$/
		);

		// "Block right-click on images", which stops dragging too, as on the
		// classic album. The tile's link lies over its cover, as on a gallery.
		await guarded
			.locator('a[data-modula-album-member]')
			.first()
			.click({ button: 'right' });
		await expect(
			page.locator('.modula-protection-notice.is-visible')
		).toHaveText('This content is protected.');
		expect(await blocksOn(cover, 'contextmenu')).toBe(true);
		expect(await blocksOn(cover, 'dragstart')).toBe(true);
		expect(await blocksOn(openCover, 'contextmenu')).toBe(false);
		expect(await blocksOn(openCover, 'dragstart')).toBe(false);

		// "Blur images when leaving the tab".
		await page.evaluate(() => window.dispatchEvent(new Event('blur')));
		await expect(guarded).toHaveClass(/\bmodula-tab-blurred\b/);
		await expect(guarded.locator('.modula-items')).toHaveCSS(
			'filter',
			'blur(6px)'
		);
		await expect(open).not.toHaveClass(/\bmodula-tab-blurred\b/);
		await evidence.capture(page, 'album-guardian-blurred');
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		await expect(guarded).not.toHaveClass(/\bmodula-tab-blurred\b/);

		// The lightbox shows the protected file, and blocks right-click on it.
		await guarded.locator('a[data-modula-album-member]').first().click();
		const lightbox = page.locator(
			`.modula-fancybox-container.modula-lightbox-album-${albums.guardian}`
		);
		const slide = lightbox.locator(
			'.fancybox__slide.is-selected img:not(.is-clone)'
		);
		await expect(slide).toHaveAttribute('src', PROTECTED_FILE);
		await expect.poll(() => loadedWidth(slide)).toBeGreaterThan(0);
		expect(await blocksOn(slide, 'contextmenu')).toBe(true);
		await evidence.capture(page, 'album-guardian-lightbox');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/**
 * The gallery lightbox's document events, which replace the classic album's.
 * `modula_fancybox_Carousel_reveal` fires on Fancybox v6's
 * `Carousel.contentReady` (Lite ticket 95).
 */
const LIGHTBOX_EVENTS = [
	'modula_fancybox_before_open',
	'modula_fancybox_init',
	'modula_fancybox_ready',
	'modula_fancybox_Carousel_ready',
	'modula_fancybox_Carousel_reveal',
	'modula_fancybox_Carousel_change',
	'modula_fancybox_custom_Carousel_selectSlide',
	'modula_fancybox_close',
	'modula_fancybox_destroy',
];

/**
 * The gallery lightbox's events (`LIGHTBOX_EVENTS`) a page hears, in order,
 * each with the image its slide shows when it names one.
 *
 * @param {import('@playwright/test').Page} page
 */
async function recordLightboxEvents(page) {
	await page.evaluate((names) => {
		window.modulaE2eLightboxEvents = [];
		names.forEach((name) =>
			document.addEventListener(name, (event) =>
				window.modulaE2eLightboxEvents.push({
					name,
					imageId: event.detail?.imageId ?? null,
				})
			)
		);
	}, LIGHTBOX_EVENTS);
}

test("a gallery member's lightbox shows its EXIF as the album asks, its license, its video and the fullscreen button, and fires the gallery lightbox's events", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorExtras
	);
	try {
		await recordLightboxEvents(page);
		const caption = (lightbox) =>
			lightbox.locator('.fancybox__slide.is-selected .f-caption');

		// "Take Gallery setting": the camera its gallery shows, not its ISO;
		// the image's own license (CC BY), not the gallery's (CC BY-SA), before
		// the EXIF, as in a gallery's lightbox.
		const lightbox = await openMemberLightbox(page, albums.extras);
		await expect(caption(lightbox).locator('.modula-exif')).toHaveText([
			'E2E Visitor Camera',
		]);
		await expect(
			caption(lightbox).locator('.modula-image-licensing-caption')
		).toContainText('(CC BY 4.0)');
		expect(
			await caption(lightbox).evaluate(
				(node) =>
					node.innerHTML.indexOf(
						'modula-image-licensing-caption-wrap'
					) < node.innerHTML.indexOf('modula-exif')
			)
		).toBe(true);
		// Its gallery shows the fullscreen button, so the album's lightbox does.
		await expect(
			lightbox.locator('[data-fullscreen-action="toggle"]')
		).toBeVisible();
		await evidence.capture(page, 'album-extras-lightbox');

		// The video row plays its video, over its own thumbnail.
		await page.keyboard.press('ArrowRight');
		const video = lightbox.locator('.fancybox__slide.is-selected video');
		await expect(video).toBeVisible();
		expect(
			await video.evaluate(
				(node) => node.currentSrc || node.querySelector('source')?.src
			)
		).toMatch(/\/sample\.mp4$/);
		await evidence.capture(page, 'album-extras-video');

		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);

		// The gallery lightbox's events, which replace the classic album's
		// `modula_albums_fancybox_lightbox_*` (the table is in ticket 10).
		const events = await page.evaluate(
			() => window.modulaE2eLightboxEvents
		);
		const names = events.map((event) => event.name);
		expect(names).toEqual(expect.arrayContaining(LIGHTBOX_EVENTS));
		expect(names.indexOf('modula_fancybox_before_open')).toBe(0);
		expect(names.at(-1)).toBe('modula_fancybox_destroy');
		expect(
			events.find(
				(event) =>
					event.name === 'modula_fancybox_custom_Carousel_selectSlide'
			).imageId
		).toBe(albums.extrasImageId);

		// "Display EXIF data": every field the image has; "Hide EXIF data": none.
		const exifOn = await openMemberLightbox(page, albums.extrasExifOn);
		await expect(caption(exifOn).locator('.modula-exif')).toHaveText([
			'E2E Visitor Camera',
			'400',
		]);
		await page.keyboard.press('Escape');
		await expect(exifOn).toHaveCount(0);
		const exifOff = await openMemberLightbox(page, albums.extrasExifOff);
		await expect(
			caption(exifOff).locator('.modula-image-licensing-caption')
		).toBeVisible();
		await expect(caption(exifOff).locator('.modula-exif')).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

/** Every member of a filtered album fixture, in album order (`$album_visitor_filter_album`). */
const FILTERED_MEMBERS = Object.freeze([
	'Filter sea',
	'Filter hills',
	'Filter trips',
]);

/**
 * Expects an album, or one of its sections, to show these members' tiles only.
 *
 * @param {import('@playwright/test').Locator} album
 * @param {string[]}                           titles Member titles, in tile order.
 */
async function expectMembers(album, titles) {
	// One member link per tile, on every layout (a Custom grid tile nests two `.modula-item`).
	await expect(
		album.locator('a[data-modula-album-member]:visible')
	).toHaveCount(titles.length);
	for (const title of titles) {
		await expect(album.getByText(title, { exact: true })).toBeVisible();
	}
}

/**
 * @param {import('@playwright/test').Locator} scope A filter bar, or the album around it.
 * @param {string}                             value A filter name, or `all`.
 * @return {import('@playwright/test').Locator} Its link.
 */
function filterLink(scope, value) {
	return scope.locator(`a[data-filter="${value}"]`);
}

test("an album's filter bar opens on its default filter, counts a member under each of its filters, shows only a chosen filter's members, All shows everyone, and the lightbox opens a shown member's own images", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorFilters
	);
	try {
		const album = visitorAlbum(page, albums.filters);
		const bar = album.locator('.filters');
		await expect(bar).toHaveCount(1);
		// A gallery with two filters counts under each; All counts every member.
		await expect(filterLink(bar, 'all')).toHaveText('Everything (3)');
		await expect(filterLink(bar, 'Sea')).toHaveText('Sea (2)');
		await expect(filterLink(bar, 'Hills')).toHaveText('Hills (1)');
		await expect(filterLink(bar, 'Family, kids')).toHaveText(
			'Family, kids (1)'
		);
		// "Selected by default" names it in lower case, as a gallery matches it.
		await expect(filterLink(bar, 'Sea')).toHaveAttribute(
			'aria-current',
			'true'
		);
		await expectMembers(album, ['Filter sea', 'Filter trips']);

		// Above the tiles, centred, its links in the link color and the current one in the hover color.
		expect(await isAbove(bar, album.locator('.modula-item').first())).toBe(
			true
		);
		await expect(bar.locator('.modula_menu__list')).toHaveCSS(
			'justify-content',
			'center'
		);
		await expect(filterLink(bar, 'Hills')).toHaveCSS(
			'color',
			'rgb(10, 20, 30)'
		);
		await expect(filterLink(bar, 'Sea')).toHaveCSS(
			'color',
			'rgb(30, 20, 10)'
		);
		await evidence.capture(page, 'album-filter-bar-default');

		await filterLink(bar, 'Family, kids').click();
		await expectMembers(album, ['Filter sea']);
		await filterLink(bar, 'all').click();
		await expectMembers(album, FILTERED_MEMBERS);
		await filterLink(bar, 'Hills').click();
		await expectMembers(album, ['Filter hills']);
		// A click on the current filter keeps it; only All shows every member again.
		await filterLink(bar, 'Hills').click();
		await expect(filterLink(bar, 'Hills')).toHaveAttribute(
			'aria-current',
			'true'
		);
		await expectMembers(album, ['Filter hills']);
		await evidence.capture(page, 'album-filter-bar-hills');

		// The one member shown opens its own gallery's images, not the hidden members':
		// the classic gallery holds the fixture's images from the fourth on.
		const firstHillsImage = 4;
		await album.locator('a[data-modula-album-member]').click();
		const lightbox = page.locator('.modula-fancybox-container');
		const selected = lightbox.locator(
			'.fancybox__slide.is-selected img:not(.is-clone)'
		);
		await expect(selected).toHaveAttribute(
			'src',
			new RegExp(`/image-${firstHillsImage}\\.jpg\\?mip=1$`)
		);
		for (
			let number = firstHillsImage + 1;
			number <= albums.lightboxCount;
			number++
		) {
			await page.keyboard.press('ArrowRight');
			await expect(selected).toHaveAttribute(
				'src',
				new RegExp(`/image-${number}\\.jpg\\?mip=1$`)
			);
		}
		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("each filter setting changes an album's bar as a gallery's: on the left with no All and no counts, one on each side, a dropdown below the tiles, one bar per section, and none on a Slider album", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorFilterBar
	);
	try {
		// Left of the tiles. Hide All shows every member with no filter current.
		const side = visitorAlbum(page, albums.filtersSide);
		const sideBar = side.locator('.filters');
		await expect(sideBar).toHaveCount(1);
		await expectMembers(side, FILTERED_MEMBERS);
		await expect(filterLink(sideBar, 'all')).toHaveCount(0);
		await expect(sideBar.locator('.modula_menu__count')).toHaveCount(0);
		await expect(sideBar.locator('a[aria-current]')).toHaveCount(0);
		const [barBox, itemsBox] = await Promise.all([
			sideBar.boundingBox(),
			side.locator('.modula-items').boundingBox(),
		]);
		expect(barBox.x + barBox.width).toBeLessThanOrEqual(itemsBox.x + 1);
		await filterLink(sideBar, 'Hills').click();
		await expectMembers(side, ['Filter hills']);

		// Left and right: one bar on each side of a Grid's tiles, which fill the space between.
		const leftRight = visitorAlbum(page, albums.filtersLeftRight);
		await expectSideFilterBars(leftRight, 'left_right');
		await expectMembers(leftRight, FILTERED_MEMBERS);
		await filterLink(leftRight.locator('.filters').last(), 'Hills').click();
		await expectMembers(leftRight, ['Filter hills']);
		await expect(
			leftRight.locator(
				'.filters a[data-filter="Hills"][aria-current="true"]'
			)
		).toHaveCount(2);

		// Dropdown, below the tiles.
		const dropdown = visitorAlbum(page, albums.filtersDropdown);
		const select = dropdown.locator('select.filters__select');
		await expect(select.locator('option')).toHaveText([
			'All (3)',
			'Sea (2)',
			'Hills (1)',
			'Family, kids (1)',
		]);
		expect(
			await isAbove(dropdown.locator('.modula-item').last(), select)
		).toBe(true);
		await select.selectOption({ label: 'Sea (2)' });
		await expectMembers(dropdown, ['Filter sea', 'Filter trips']);

		// "Show the filter bar" off: no bar, and its default filter doesn't apply.
		const off = visitorAlbum(page, albums.filtersOff);
		await expectMembers(off, FILTERED_MEMBERS);
		await expect(off.locator('.filters')).toHaveCount(0);

		// A Custom grid album with "Merge galleries and albums" off: each section is its own gallery, with its own bar over its own members.
		const albumsSection = page.locator(
			`#modula-album-${albums.filtersSections}-albums`
		);
		const galleriesSection = visitorAlbum(page, albums.filtersSections);
		await expect(
			filterLink(albumsSection.locator('.filters'), 'all')
		).toHaveText('All (1)');
		await expect(
			filterLink(galleriesSection.locator('.filters'), 'all')
		).toHaveText('All (2)');
		await filterLink(galleriesSection.locator('.filters'), 'Hills').click();
		await expectMembers(galleriesSection, ['Filter hills']);
		await expectMembers(albumsSection, ['Filter trips']);
		await evidence.capture(page, 'album-filter-bar-settings');

		// A Slider album shows no bar and slides through every member.
		const slider = visitorAlbum(page, albums.filtersSlider);
		await expect(slider.locator('.modula-item').first()).toBeVisible();
		await expect(slider.locator('.filters')).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test("on a phone, an album's bar collapses behind its action text, or turns into a dropdown, as a gallery's", async ({
	evidence,
}) => {
	const { visitor, page } = await openVisitorPage(
		evidence,
		catalog.pages.albumVisitorFilterPhone,
		{ width: 375, height: 800 }
	);
	try {
		const collapse = visitorAlbum(page, albums.filtersCollapse);
		const toggle = collapse.getByRole('button', { name: 'Pick a filter' });
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect(filterLink(collapse, 'Hills')).toBeHidden();
		await toggle.click();
		await filterLink(collapse, 'Hills').click();
		await expectMembers(collapse, ['Filter hills']);

		const phoneMenu = visitorAlbum(page, albums.filtersMobileMenu);
		await phoneMenu
			.locator('select.filters__select')
			.selectOption({ label: 'Family, kids (1)' });
		await expectMembers(phoneMenu, ['Filter sea']);
		await evidence.capture(page, 'album-filter-bar-phone');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
