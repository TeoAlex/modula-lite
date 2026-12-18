const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const {
	nativePageFromFixture,
	pageFromFixture,
} = require('./divi-legacy-fixtures.cjs');

/*
 * Visitor assets on Divi pages (README "Divi 5 visitor assets"): a Beta gallery in the native Divi
 * module and in an unconverted Divi 4 page gets its assets where a [modula] shortcode page gets
 * them, a classic gallery keeps its per-gallery CSS, and a Divi page without Modula content loads
 * no gallery assets. Needs the Divi 5 theme active; elsewhere the spec skips.
 */
const mode = process.env.MODULA_E2E_MODE;

// Gallery asset tags by WordPress handle id, as the visitor gallery prints them.
const BETA_ASSETS = {
	shellStylesheet: /<link\b[^>]*\bid=['"]modula-gallery-css['"]/,
	bootstrapStylesheet:
		/<link\b[^>]*\bid=['"]modula-gallery-bootstrap-css['"]/,
	bootstrapPreload:
		/<link\b[^>]*\brel=['"]preload['"][^>]*modula-gallery-bootstrap[^>]*>/,
	renderer: /<script\b[^>]*\bid=['"]modula-gallery-js['"]/,
};
const GALLERY_ASSETS =
	/\bid=['"](?:modula-gallery(?:-bootstrap)?-(?:css|js)|modula-css|modula-js|modula-fancybox-(?:css|js)|modulaFancybox-js|modula-isotope-js)['"]|modula-gallery-bootstrap[^'"]*\.css/g;

let catalog;
// Divi page fixtures: the wrapped form, made native for the spec, and Divi 4 content.
let migrated;
let divi4Fixture;
test.beforeAll(() => {
	const environment = wordpress('divi-legacy-environment');
	test.skip(
		environment.template !== 'Divi' ||
			!environment.divi_version.startsWith('5.'),
		`Needs the Divi 5 theme active (found ${environment.template} ${environment.divi_version}).`
	);
	catalog = JSON.parse(
		fs.readFileSync(
			path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'),
			'utf8'
		)
	);
	migrated = readFixture('migrated.json');
	divi4Fixture = readFixture('divi4-page.json');
});

/**
 * @param {string} file Fixture file in fixtures/divi-legacy/.
 * @return {{content: string, meta: Object<string, string>}} Fixture.
 */
function readFixture(file) {
	return JSON.parse(
		fs.readFileSync(
			path.join(__dirname, 'fixtures/divi-legacy', file),
			'utf8'
		)
	);
}

// The two forms a page stores the Divi module in.
const FORMS = [
	{
		name: 'native Divi module',
		slug: 'native',
		page: (galleryId) => nativePageFromFixture(migrated, galleryId),
	},
	{
		name: 'unconverted Divi 4 page',
		slug: 'divi4',
		page: (galleryId) => pageFromFixture(divi4Fixture, galleryId),
	},
];

/**
 * An owned page from Divi page content and meta.
 *
 * @param {string}                                          title Page title.
 * @param {{content: string, meta: Object<string, string>}} page  Page to store.
 * @return {string} Page permalink.
 */
function diviPage(title, page) {
	return wordpress('divi-legacy-page', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_TITLE: `divi visitor assets ${title} ${mode}`,
		MODULA_E2E_DIVI_PAGE: JSON.stringify(page),
	}).url;
}

/**
 * The visitor's HTML as served, with where each Beta asset tag sits: in the head, or in the body
 * before or after the gallery root. A tag the page lacks is `missing`.
 *
 * @param {string} html      Served HTML.
 * @param {number} galleryId Beta gallery shown on the page.
 * @return {Object<string, string>} Place of each BETA_ASSETS tag.
 */
function betaAssetPlaces(html, galleryId) {
	const headEnd = html.indexOf('</head>');
	const galleryRootAt = html.search(
		new RegExp(`\\bid=["']modula-${galleryId}["']`)
	);
	expect(headEnd, 'the served page has a head').toBeGreaterThan(0);
	expect(
		galleryRootAt,
		`the served page has gallery ${galleryId}`
	).toBeGreaterThan(headEnd);
	return Object.fromEntries(
		Object.entries(BETA_ASSETS).map(([asset, tag]) => {
			const tagAt = html.search(tag);
			if (tagAt < 0) {
				return [asset, 'missing'];
			}
			if (tagAt < headEnd) {
				return [asset, 'head'];
			}
			return [
				asset,
				tagAt < galleryRootAt
					? 'body before gallery'
					: 'body after gallery',
			];
		})
	);
}

/**
 * When the first paint happened and the Beta stylesheets were requested, in ms since navigation.
 *
 * @param {import('@playwright/test').Page} page Visitor page.
 * @return {Promise<Object>} Paint and request timing.
 */
function stylesheetTiming(page) {
	return page.evaluate(() => ({
		firstContentfulPaint:
			performance.getEntriesByName('first-contentful-paint')[0]
				?.startTime ?? null,
		stylesheets: performance
			.getEntriesByType('resource')
			.filter((entry) => /modula-gallery[^/]*\.css/.test(entry.name))
			.map((entry) => ({
				name: entry.name,
				requestStart: entry.startTime,
				responseEnd: entry.responseEnd,
			})),
	}));
}

/**
 * Open a page as an anonymous visitor, keep its served HTML and stylesheet timing as evidence, and
 * wait for the Beta gallery to mount.
 *
 * @param {Object} evidence  Evidence fixture.
 * @param {Object} testInfo  Test info.
 * @param {string} url       Page permalink.
 * @param {number} galleryId Beta gallery on the page.
 * @param {string} name      Evidence name.
 * @return {Promise<Object<string, string>>} Place of each Beta asset tag.
 */
async function visitBetaPage(evidence, testInfo, url, galleryId, name) {
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		const response = await page.goto(url);
		const places = betaAssetPlaces(await response.text(), galleryId);
		await expect(
			page.locator(`#modula-${galleryId}.modula-gallery-initialized`)
		).toBeVisible();
		await testInfo.attach(name, {
			body: JSON.stringify(
				{ url, places, timing: await stylesheetTiming(page) },
				null,
				2
			),
			contentType: 'application/json',
		});
		await evidence.capture(page, name);
		return places;
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

for (const form of FORMS) {
	test(`a Beta gallery in a ${form.name} gets its assets like a [modula] shortcode page`, async ({
		evidence,
	}, testInfo) => {
		const galleryId = catalog.galleries.visible.id;
		const reference = await visitBetaPage(
			evidence,
			testInfo,
			catalog.pages.visible,
			galleryId,
			`shortcode-beta-for-${form.slug}`
		);
		// Not the preload: no page prints it yet (ticket 11 of the Divi 5 module spec).
		expect(reference).toMatchObject({
			shellStylesheet: 'head',
			bootstrapStylesheet: 'head',
		});
		const places = await visitBetaPage(
			evidence,
			testInfo,
			diviPage(`beta ${form.slug}`, form.page(galleryId)),
			galleryId,
			`divi-beta-${form.slug}`
		);
		expect(places).toEqual(reference);
	});

	test(`a classic gallery in a ${form.name} keeps its per-gallery CSS`, async ({
		evidence,
	}) => {
		const galleryId = catalog.galleries.classic.id;
		const url = diviPage(`classic ${form.slug}`, form.page(galleryId));
		const visitor = await evidence.anonymous();
		try {
			const page = await visitor.newPage();
			await page.goto(url);
			await expect(page.locator(`#jtg-${galleryId}`)).toBeVisible();
			await expect(
				page.locator(`#jtg-${galleryId} .modula-item`).first()
			).toBeVisible();
			expect(
				await page
					.locator('style#modula-gallery-styles')
					.evaluateAll((styles) =>
						styles.map((style) => style.textContent).join('\n')
					)
			).toContain(`#jtg-${galleryId}`);
			await evidence.capture(page, `divi-classic-${form.slug}`);
		} finally {
			await evidence.closeVisitor(visitor);
		}
	});
}

test('a Divi page without Modula content loads no gallery assets', async ({
	evidence,
}) => {
	// A Divi section, row and empty column.
	const empty = nativePageFromFixture(migrated);
	expect(empty.content).not.toContain('modula');
	const url = diviPage('no modula', empty);
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		const html = await (await page.goto(url)).text();
		expect(html.match(GALLERY_ASSETS) ?? []).toEqual([]);
		await evidence.capture(page, 'divi-no-modula');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
