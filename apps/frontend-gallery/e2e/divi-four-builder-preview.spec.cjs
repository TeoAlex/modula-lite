const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { pageFromFixture } = require('./divi-legacy-fixtures.cjs');
const {
	galleryLayout,
	visitorGalleryLayout,
	expectSameLayout,
	withoutGalleryMotion,
} = require('./divi-layout.cjs');
const { canvasWidth } = require('./divi-builder.cjs');

/*
 * Builder preview on Divi 4 (README "Divi 4 Builder preview"): the Divi Builder plugin 4.x on
 * Twenty Twenty-Five lays out a classic and a Beta gallery like the visitor gallery, and starts
 * Pro's classic Slider. Skips when the plugin is not installed; the theme and plugins are put
 * back after the spec.
 */
const mode = process.env.MODULA_E2E_MODE;
const BUILDER_FRAME = 'iframe#et-fb-app-frame';
// Divi 4's class for the module whose shortcode is modula_gallery.
const MODULE = '.et_pb_module.modula_gallery';
const BUILDER_WINDOW = { width: 1600, height: 1000 };
const GALLERIES = [
	{
		name: 'classic',
		source: 'classic',
		beta: false,
		settings: { type: 'grid', grid_type: '3' },
	},
	{
		name: 'Beta',
		source: 'visible',
		beta: true,
		settings: { type: 'grid', grid_type: '3' },
	},
	// Pro loads its slider on the Divi builder action and starts it on the Builder preview event.
	// Started only: the carousel measures its height before the lazy images load, which the
	// maintainer accepted.
	{
		name: 'classic Slider',
		source: 'classicSlider',
		beta: false,
		settings: { type: 'slider' },
		needsPro: true,
		startedOnly: true,
	},
].filter((gallery) => 'pro' === mode || !gallery.needsPro);

// Each test opens the builder, then the visitor page.
test.describe.configure({ timeout: 180000 });

let divi4Fixture;
// Gallery ID of each GALLERIES entry, by entry.
const galleryIds = new Map();
test.beforeAll(() => {
	const { plugin_version: pluginVersion } = wordpress(
		'divi-legacy-builder-plugin-activate'
	);
	test.skip(
		!pluginVersion.startsWith('4.'),
		`Needs the Divi Builder plugin 4.x installed (found ${pluginVersion || 'none'}).`
	);
	const catalog = JSON.parse(
		fs.readFileSync(
			path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'),
			'utf8'
		)
	);
	divi4Fixture = JSON.parse(
		fs.readFileSync(
			path.join(__dirname, 'fixtures/divi-legacy/divi4-page.json'),
			'utf8'
		)
	);
	const created = wordpress('divi-legacy-galleries', {
		MODULA_E2E_DIVI_GALLERIES: JSON.stringify(
			GALLERIES.map(({ name, source, beta, settings }) => ({
				title: `divi4 builder preview ${name} ${mode}`,
				source: catalog.galleries[source].id,
				beta,
				settings,
			}))
		),
	});
	GALLERIES.forEach((gallery, index) =>
		galleryIds.set(gallery, created[index].id)
	);
});

test.afterAll(() => {
	wordpress('divi-legacy-builder-plugin-restore');
});

/**
 * Create a Divi 4 page holding an entry's gallery.
 *
 * @param {Object} gallery GALLERIES entry.
 * @return {string} Page permalink.
 */
function divi4Page(gallery) {
	// Divi renders the page's modula_gallery shortcode; without Divi the visitor sees no gallery.
	return wordpress('divi-legacy-page', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_TITLE: `divi4 builder preview ${gallery.name} ${mode}`,
		MODULA_E2E_DIVI_PAGE: JSON.stringify(
			pageFromFixture(divi4Fixture, galleryIds.get(gallery))
		),
	}).url;
}

/**
 * The gallery root of an entry's gallery. A Beta root is read once the visitor renderer has
 * mounted; before that it holds the server-rendered items.
 *
 * @param {{beta: boolean}} gallery GALLERIES entry.
 * @return {string} Gallery root selector.
 */
function rootOf(gallery) {
	const galleryId = galleryIds.get(gallery);
	return gallery.beta
		? `#modula-${galleryId}.modula-gallery-initialized`
		: `#jtg-${galleryId}`;
}

/**
 * Open a page in the Divi 4 Visual Builder and wait for the module inside its app frame.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url Page permalink.
 * @return {Promise<import('@playwright/test').FrameLocator>} App frame.
 */
async function openDivi4Builder(page, url) {
	const builder = new URL(url);
	builder.searchParams.set('et_fb', '1');
	await page.goto(builder.toString());
	await expect(page.locator(BUILDER_FRAME)).toBeAttached({ timeout: 60000 });
	const frame = page.frameLocator(BUILDER_FRAME);
	await expect(frame.locator(MODULE).first()).toBeVisible({
		timeout: 60000,
	});
	// Divi 4 greets a user's first Visual Builder visit with a dialog over the page; it hides the
	// gallery in the screenshots only.
	const welcome = page.getByRole('button', { name: 'Start Building' });
	if (await welcome.isVisible()) {
		await welcome.click();
	}
	return frame;
}

for (const gallery of GALLERIES.filter(({ startedOnly }) => !startedOnly)) {
	test(`the Divi 4 Builder preview lays out a ${gallery.name} gallery like the visitor gallery on the Divi 4 page`, async ({
		page,
		evidence,
	}) => {
		const root = rootOf(gallery);
		const url = divi4Page(gallery);

		await withoutGalleryMotion(page);
		await page.setViewportSize(BUILDER_WINDOW);
		const frame = await openDivi4Builder(page, url);
		const module = frame.locator(MODULE);
		const builderLayout = await galleryLayout(module, root);
		const width = await canvasWidth(frame);
		const screenshotName = gallery.name.replace(/[^a-z]+/gi, '-');
		await evidence.capture(page, `divi4-builder-preview-${screenshotName}`);
		await expect(module.locator('a.post-edit-link')).toHaveCount(0);

		expectSameLayout(
			builderLayout,
			await visitorGalleryLayout(
				evidence,
				url,
				root,
				`divi4-visitor-${screenshotName}`,
				{ width, height: BUILDER_WINDOW.height }
			)
		);
	});
}

for (const gallery of GALLERIES.filter(({ startedOnly }) => startedOnly)) {
	test(`the Divi 4 Builder preview starts a ${gallery.name} gallery on the Divi 4 page`, async ({
		page,
		evidence,
	}) => {
		await page.setViewportSize(BUILDER_WINDOW);
		const frame = await openDivi4Builder(page, divi4Page(gallery));
		const module = frame.locator(MODULE);

		// The carousel marks its track `.f-carousel` once it has started.
		await expect(
			module.locator(`${rootOf(gallery)} .modula-items.f-carousel`)
		).toBeVisible({ timeout: 60000 });
		await evidence.capture(
			page,
			`divi4-builder-preview-${gallery.name.replace(/[^a-z]+/gi, '-')}`
		);
	});
}
