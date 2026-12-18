const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { nativePageFromFixture } = require('./divi-legacy-fixtures.cjs');
const {
	galleryLayout,
	visitorGalleryLayout,
	expectSameLayout,
	expectSameWidthAndTileCount,
	withoutGalleryMotion,
} = require('./divi-layout.cjs');
const {
	MODULE,
	canvasWidth,
	frameUrl,
	openBuilder,
	switchToPhoneView,
} = require('./divi-builder.cjs');

/*
 * Builder preview on Divi 5 (README "Divi 5 Builder preview"): layout parity with the visitor
 * gallery for every gallery type at desktop and in Divi's phone view, the visitor chrome, and
 * clicks that select the module. Needs the Divi 5 theme active; elsewhere the spec skips.
 */
const mode = process.env.MODULA_E2E_MODE;
const pro = 'pro' === mode;
// The builder window; the visitor gets a viewport as wide as the builder's canvas, so Divi's row has
// the same width in both (the canvas is narrower than the window: Divi's panels sit beside it).
const BUILDER_WINDOW = { width: 1600, height: 1000 };
// A tile's link: a classic "Go to URL" tile has only modula-simple-link.
const TILE_LINK = '.modula-item-link, a.modula-simple-link';
// Where the classic chrome gallery's tiles link to: following it changes the document's URL.
const ITEM_LINK_HASH = '#modula-e2e-link';

/*
 * The spec's own galleries: copies of a catalog gallery's images and settings, with the type set
 * here, so edits other specs make to the catalog galleries do not change what is compared.
 */
const CLASSIC_MASONRY = {
	name: 'classic Masonry with columns',
	source: 'classic',
	beta: false,
	settings: { type: 'grid', grid_type: '3' },
};
const BETA_MASONRY = {
	name: 'Beta Masonry',
	source: 'visible',
	beta: true,
	settings: { type: 'grid', grid_type: '3' },
};
const LAYOUTS = [
	{
		name: 'classic Creative (Tiles)',
		source: 'classicCreative',
		beta: false,
		// The classic Creative layout splits tiles with Math.random() unless randomFactor is 0.
		settings: { type: 'creative-gallery', randomFactor: 0 },
	},
	{
		name: 'classic Custom grid',
		source: 'classicCustomGrid',
		beta: false,
		settings: { type: 'custom-grid' },
	},
	CLASSIC_MASONRY,
	{
		name: 'classic Masonry justified',
		source: 'classic',
		beta: false,
		settings: { type: 'grid', grid_type: 'automatic' },
	},
	BETA_MASONRY,
	{
		name: 'Beta Justified',
		source: 'visible',
		beta: true,
		settings: { type: 'justified-grid' },
	},
	{
		name: 'Beta Tiles',
		source: 'visible',
		beta: true,
		settings: { type: 'creative-gallery' },
		// Splits tiles by width, so 1 px less in Divi's phone canvas can reorder and resize them.
		phoneOrderFollowsWidth: true,
	},
	{
		name: 'Beta Custom grid',
		source: 'betaCustomGrid',
		beta: true,
		settings: { type: 'custom-grid' },
		// Packs tiles in pixels: 1 px less width in Divi's phone canvas can reorder and resize them.
		phoneOrderFollowsWidth: true,
	},
	{
		name: 'Beta Uniform grid',
		source: 'visible',
		beta: true,
		settings: { type: 'uniform-grid' },
	},
	{
		name: 'classic Slider',
		source: 'classicSlider',
		beta: false,
		settings: { type: 'slider' },
		needsPro: true,
	},
	{
		name: 'classic BnB',
		source: 'classic',
		beta: false,
		settings: { type: 'bnb' },
		needsPro: true,
	},
	{
		name: 'Beta Slider',
		source: 'classicSlider',
		beta: true,
		settings: { type: 'slider' },
		needsPro: true,
	},
	{
		name: 'Beta Bento',
		source: 'visible',
		beta: true,
		settings: { type: 'bento' },
		needsPro: true,
	},
	{
		name: 'Beta Showcase',
		source: 'visible',
		beta: true,
		settings: { type: 'showcase' },
		needsPro: true,
	},
].filter((layout) => pro || !layout.needsPro);

// A Beta gallery's filter bar and pagination are Lite; a classic gallery's need Compatible Pro.
const PAGINATION = {
	enable_pagination: 1,
	maxImagesCount: 2,
	enable_infinite_scroll: 0,
	enable_load_more: 0,
};
// One gallery whose tiles open the lightbox, one whose tiles follow a link.
const CHROME = [
	{
		name: 'Beta',
		source: 'compactControls',
		beta: true,
		settings: {
			...PAGINATION,
			type: 'grid',
			grid_type: '3',
			lightbox: 'fancybox',
			filters: ['Landscape', 'Portrait'],
			show_filter_bar: 1,
			showFilterCount: 0,
		},
		click: 'lightbox',
		expected: { filterBar: true, pagination: true },
	},
	{
		name: 'classic',
		source: 'filterClassic',
		beta: false,
		settings: {
			...PAGINATION,
			type: 'grid',
			grid_type: '3',
			lightbox: 'external-url',
			filters: ['Red', 'Blue'],
			show_filter_bar: 1,
		},
		itemLink: ITEM_LINK_HASH,
		click: 'link',
		expected: { filterBar: pro },
	},
];

// Each test opens the builder and reads two views, then opens the visitor page twice.
test.describe.configure({ timeout: 180000 });

let migrated;
// Gallery ID of each LAYOUTS and CHROME entry, by entry.
const galleryIds = new Map();
test.beforeAll(() => {
	const environment = wordpress('divi-legacy-environment');
	test.skip(
		environment.template !== 'Divi' ||
			!environment.divi_version.startsWith('5.'),
		`Needs the Divi 5 theme active (found ${environment.template} ${environment.divi_version}).`
	);
	const catalog = JSON.parse(
		fs.readFileSync(
			path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'),
			'utf8'
		)
	);
	migrated = JSON.parse(
		fs.readFileSync(
			path.join(__dirname, 'fixtures/divi-legacy/migrated.json'),
			'utf8'
		)
	);
	const entries = [...LAYOUTS, ...CHROME];
	const created = wordpress('divi-legacy-galleries', {
		MODULA_E2E_DIVI_GALLERIES: JSON.stringify(
			entries.map(({ name, source, beta, settings, itemLink }) => ({
				title: `divi builder preview ${name} ${mode}`,
				source: catalog.galleries[source].id,
				beta,
				settings,
				...(itemLink ? { item_link: itemLink } : {}),
			}))
		),
	});
	entries.forEach((entry, index) => galleryIds.set(entry, created[index].id));
});

/**
 * An owned page holding one native Divi module per gallery, in order.
 *
 * @param {string}    title       Page title.
 * @param {...Object} pageEntries LAYOUTS or CHROME entries whose galleries the page shows.
 * @return {string} Page permalink.
 */
function diviPage(title, ...pageEntries) {
	return wordpress('divi-legacy-page', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_TITLE: `${title} ${mode}`,
		MODULA_E2E_DIVI_PAGE: JSON.stringify(
			nativePageFromFixture(
				migrated,
				...pageEntries.map((entry) => galleryIds.get(entry))
			)
		),
	}).url;
}

/**
 * The gallery root of an entry's gallery. A Beta root is read once the visitor renderer has
 * mounted; before that it holds the server-rendered items.
 *
 * @param {{beta: boolean}} entry LAYOUTS or CHROME entry.
 * @return {string} Gallery root selector.
 */
function rootOf(entry) {
	const galleryId = galleryIds.get(entry);
	return entry.beta
		? `#modula-${galleryId}.modula-gallery-initialized`
		: `#jtg-${galleryId}`;
}

/**
 * The builder page, with gallery motion off in its app frame too, opened on a Divi page.
 *
 * @param {import('@playwright/test').Page} page Page fixture.
 * @param {string}                          url  Page permalink.
 * @return {Promise<import('@playwright/test').FrameLocator>} App frame.
 */
async function openBuilderPreview(page, url) {
	await withoutGalleryMotion(page);
	await page.setViewportSize(BUILDER_WINDOW);
	return openBuilder(page, url);
}

/**
 * Which visitor chrome is shown: the filter bar and the pagination.
 *
 * @param {import('@playwright/test').Locator} root Gallery root.
 * @return {Promise<{filterBar: boolean, pagination: boolean}>} Chrome shown.
 */
async function chromeShown(root) {
	return {
		filterBar: await root.locator('.filters').first().isVisible(),
		pagination: await root
			.locator('.modula-pagination')
			.first()
			.isVisible(),
	};
}

for (const layout of LAYOUTS) {
	test(`the Builder preview lays out a ${layout.name} gallery like the visitor gallery, at desktop width and in phone view`, async ({
		page,
		evidence,
	}) => {
		const root = rootOf(layout);
		const screenshotName = layout.name
			.replace(/[^a-z]+/gi, '-')
			.toLowerCase();
		const url = diviPage(`divi builder preview ${layout.name}`, layout);

		const frame = await openBuilderPreview(page, url);
		const module = frame.locator(MODULE);
		const builderDesktop = await galleryLayout(module, root);
		const desktopWidth = await canvasWidth(frame);
		await evidence.capture(page, `builder-preview-${screenshotName}`);
		await expect(module.locator('a.post-edit-link')).toHaveCount(0);

		// Divi narrows the canvas after the gallery has laid out, so this also checks the relayout.
		const phoneWidth = await switchToPhoneView(page, frame);
		const builderPhone = await galleryLayout(module, root);
		await evidence.capture(page, `builder-preview-${screenshotName}-phone`);

		expectSameLayout(
			builderDesktop,
			await visitorGalleryLayout(
				evidence,
				url,
				root,
				`visitor-${screenshotName}`,
				{ width: desktopWidth, height: BUILDER_WINDOW.height }
			)
		);
		const expectSamePhoneLayout = layout.phoneOrderFollowsWidth
			? expectSameWidthAndTileCount
			: expectSameLayout;
		expectSamePhoneLayout(
			builderPhone,
			await visitorGalleryLayout(
				evidence,
				url,
				root,
				`visitor-${screenshotName}-phone`,
				{ width: phoneWidth, height: BUILDER_WINDOW.height }
			)
		);
	});
}

for (const chrome of CHROME) {
	test(`the Builder preview shows a ${chrome.name} gallery's filter bar and pagination like the visitor gallery, and a click on a tile selects the module instead of opening the ${chrome.click}`, async ({
		page,
		evidence,
	}) => {
		const root = rootOf(chrome);
		const url = diviPage(
			`divi builder preview ${chrome.name} chrome`,
			chrome
		);

		const frame = await openBuilderPreview(page, url);
		const module = frame.locator(MODULE);
		const builderLayout = await galleryLayout(module, root);
		const builderChrome = await chromeShown(module.locator(root));
		const width = await canvasWidth(frame);
		await evidence.capture(page, `builder-preview-${chrome.name}-chrome`);
		await expect(module.locator('a.post-edit-link')).toHaveCount(0);

		const builderUrl = await frameUrl(frame);
		// Divi lays its module mousetrap over a hovered module, so the click lands on whatever is
		// on top at the tile's centre, as it does for a user.
		await module
			.locator(root)
			.locator(TILE_LINK)
			.first()
			.click({ force: true });
		// Selecting a module opens its settings, titled with the module's name, in the top page.
		await expect(
			page.getByText('Modula Gallery', { exact: true })
		).toBeVisible();
		// A Beta lightbox loads on demand, so it would open a moment after the click.
		await page.waitForTimeout(1500);
		await expect(frame.locator('.modula-fancybox-container')).toHaveCount(
			0
		);
		expect(await frameUrl(frame)).toBe(builderUrl);
		await evidence.capture(page, `builder-preview-${chrome.name}-clicked`);

		const visitor = await evidence.anonymous({
			width,
			height: BUILDER_WINDOW.height,
		});
		try {
			await withoutGalleryMotion(visitor);
			const visitorPage = await visitor.newPage();
			await visitorPage.goto(url);
			expectSameLayout(
				builderLayout,
				await galleryLayout(visitorPage, root)
			);
			expect(builderChrome).toEqual(
				await chromeShown(visitorPage.locator(root))
			);
			expect(builderChrome).toMatchObject(chrome.expected);
			await evidence.capture(
				visitorPage,
				`visitor-${chrome.name}-chrome`
			);
			// The same click opens the lightbox or follows the link for a visitor.
			await visitorPage.locator(root).locator(TILE_LINK).first().click();
			if ('lightbox' === chrome.click) {
				await expect(
					visitorPage.locator('.modula-fancybox-container')
				).toBeVisible();
			} else {
				await expect(visitorPage).toHaveURL(
					new RegExp(`${ITEM_LINK_HASH}$`)
				);
			}
		} finally {
			await evidence.closeVisitor(visitor);
		}
	});
}

test('a page with a classic and a Beta gallery shows both in the Builder preview, each laid out like the visitor gallery', async ({
	page,
	evidence,
}) => {
	const galleries = [CLASSIC_MASONRY, BETA_MASONRY];
	const url = diviPage('divi builder preview classic and Beta', ...galleries);

	const frame = await openBuilderPreview(page, url);
	await expect(frame.locator(MODULE)).toHaveCount(2);
	const builderLayouts = [];
	for (const gallery of galleries) {
		builderLayouts.push(await galleryLayout(frame, rootOf(gallery)));
	}
	const width = await canvasWidth(frame);
	await evidence.capture(page, 'builder-preview-classic-and-Beta');

	for (const [index, gallery] of galleries.entries()) {
		expectSameLayout(
			builderLayouts[index],
			await visitorGalleryLayout(
				evidence,
				url,
				rootOf(gallery),
				`visitor-classic-and-Beta-${index}`,
				{ width, height: BUILDER_WINDOW.height }
			)
		);
	}
});
