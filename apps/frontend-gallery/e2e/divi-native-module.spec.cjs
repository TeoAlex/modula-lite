const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { pageFromFixture } = require('./divi-legacy-fixtures.cjs');
const { galleryLayout, expectSameLayout } = require('./divi-layout.cjs');

/*
 * The Divi module is native on Divi 5 (ADR 0060): a Divi 4 page, state (a), becomes `modula/divi-gallery`
 * through Divi conversion with the same gallery, without the compatibility notice, and looks the
 * same to visitors. Needs the Divi 5 theme active; elsewhere the spec skips.
 */
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const BUILDER_FRAME = 'iframe#et-vb-app-frame';
const NOTICE = '.et-vb-shortcode-module-warning';
// Divi's class for modula/divi-gallery; the Divi 4 module's class is modula_gallery.
const MODULE = '.et_pb_module.modula_divi_gallery';

test.describe.configure({ mode: 'serial' });

let galleryId;
let divi4Page;
let gutenbergPage;
test.beforeAll(() => {
	const environment = wordpress('divi-legacy-environment');
	test.skip(
		environment.template !== 'Divi' ||
			!environment.divi_version.startsWith('5.'),
		`Needs the Divi 5 theme active (found ${environment.template} ${environment.divi_version}).`
	);
	const catalog = JSON.parse(
		fs.readFileSync(path.join(dir, 'catalog.json'), 'utf8')
	);
	galleryId = catalog.galleries.classic.id;
	const source = JSON.parse(
		fs.readFileSync(
			path.join(__dirname, 'fixtures/divi-legacy/divi4-page.json'),
			'utf8'
		)
	);
	divi4Page = wordpress('divi-legacy-page', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_TITLE: `divi native a ${mode}`,
		MODULA_E2E_DIVI_PAGE: JSON.stringify(
			pageFromFixture(source, galleryId)
		),
	});
	gutenbergPage = wordpress('divi-legacy-page', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_TITLE: `divi native gutenberg ${mode}`,
		MODULA_E2E_DIVI_PAGE: JSON.stringify({
			content: `<!-- wp:modula/gallery {"id":${galleryId}} /-->`,
			meta: {},
		}),
	});
});

test.beforeEach(async ({ page }) => {
	// After a save Divi offers its browser backup of the session on reopen; the stored page counts.
	await page.addLocatorHandler(
		page.getByRole('heading', { name: 'A Browser Backup Exists' }),
		async () => {
			await page.getByRole('button', { name: "Don't Restore" }).click();
		}
	);
});

/**
 * Open a page in the Divi 5 Visual Builder and wait for the Divi module inside its app frame.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url Page permalink.
 * @return {Promise<import('@playwright/test').FrameLocator>} App frame.
 */
async function openBuilder(page, url) {
	const builder = new URL(url);
	builder.searchParams.set('et_fb', '1');
	await page.goto(builder.toString());
	await expect(page.locator(BUILDER_FRAME)).toBeAttached({ timeout: 60000 });
	const frame = page.frameLocator(BUILDER_FRAME);
	await expect(frame.locator(MODULE)).toBeVisible({ timeout: 60000 });
	return frame;
}

/**
 * The visitor gallery layout of a page.
 *
 * @param {Object} evidence Evidence fixture.
 * @param {string} name     Screenshot name.
 * @return {Promise<Object>} Layout.
 */
async function visitorLayout(evidence, name) {
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		await page.goto(divi4Page.url);
		const layout = await galleryLayout(page, galleryId);
		await evidence.capture(page, name);
		return layout;
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

test('a page with the Modula Gutenberg block still shows its gallery', async ({
	evidence,
}) => {
	// Divi 5 modules are block types; the Divi module must not take over the block's name.
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		await page.goto(gutenbergPage.url);
		await expect(page.locator(`#jtg-${galleryId}`)).toBeVisible();
		await expect(
			page.getByText('Please select a Modula gallery.')
		).toHaveCount(0);
		await evidence.capture(page, 'visitor-gutenberg-block');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('a Divi 4 page becomes the native Divi module with the same gallery and layout', async ({
	page,
	evidence,
}) => {
	// Never opened in Divi 5: the Divi 4 registration still renders it.
	const before = await visitorLayout(evidence, 'visitor-before-conversion');

	const frame = await openBuilder(page, divi4Page.url);
	await frame.locator(MODULE).hover();
	await frame
		.locator('button[data-tooltip-id^="module-options-settings-"]')
		.click();
	await expect(page.getByText('Gallery ID', { exact: true })).toBeVisible();
	await expect(page.locator(NOTICE)).toHaveCount(0);
	await evidence.capture(page, 'builder-native-settings');
	await page.keyboard.press('Escape');

	const saved = page.waitForResponse(
		(response) =>
			response.url().includes('sync-to-server') &&
			response.request().method() === 'POST'
	);
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	expect((await saved).status()).toBe(200);

	const stored = wordpress('divi-legacy-read', {
		MODULA_E2E_DIVI_PAGE_ID: String(divi4Page.id),
	});
	expect(stored.content).toContain('<!-- wp:modula/divi-gallery ');
	expect(stored.content).not.toContain('divi/shortcode-module');
	expect(stored.content).not.toContain('[modula_gallery');
	expect(stored.content).toMatch(
		new RegExp(
			`"gallery":\\{"innerContent":\\{"desktop":\\{"value":"?${galleryId}"?\\}`
		)
	);

	expectSameLayout(
		await visitorLayout(evidence, 'visitor-after-conversion'),
		before
	);
});

test('the module picker lists one "Modula Gallery"', async ({
	page,
	evidence,
}) => {
	const frame = await openBuilder(page, divi4Page.url);
	await frame.locator(MODULE).hover();
	await frame
		.locator('button[data-tooltip-id^="add-module-"]')
		.first()
		.click();
	// The picker's header depends on where it opens ("Insert Module", "Insert Module Or Row").
	const search = page.getByPlaceholder('Search for a module');
	await expect(search).toBeVisible();
	// A Divi 4 entry that Divi failed to hide would match the search as well.
	await search.fill('Modula');
	await evidence.capture(page, 'module-picker');
	await expect(page.getByText('Modula Gallery', { exact: true })).toHaveCount(
		1
	);
});
