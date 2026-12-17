const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { pageFromFixture } = require('./divi-legacy-fixtures.cjs');
const { galleryLayout, expectSameLayout } = require('./divi-layout.cjs');

/*
 * The Divi module is native on Divi 5 (ADR 0060). A Modula page in each legacy state becomes
 * `modula/divi-gallery` through Divi conversion with the same gallery and admin label, without the
 * compatibility notice, and looks the same to visitors. The Divi 4 module's advanced fields that the
 * Divi 5 module offers carry over too (CSS ID and classes, custom CSS, visibility, display conditions):
 * (a) Divi 4 content never opened in Divi 5;
 * (b) saved in compatibility mode before the native module existed (the wrapped form);
 * (c) passed through Divi's Migrator before the native module existed (the wrapped form).
 * Needs the Divi 5 theme active; elsewhere the spec skips.
 */
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const BUILDER_FRAME = 'iframe#et-vb-app-frame';
const NOTICE = '.et-vb-shortcode-module-warning';
// Divi's class for modula/divi-gallery; the Divi 4 module's class is modula_gallery.
const MODULE = '.et_pb_module.modula_divi_gallery';
// The admin label and advanced fields the fixtures give the Divi 4 module (fixtures/divi-legacy/README.md).
const ADMIN_LABEL = 'Modula E2E label';
const HTML_ID = 'modula-e2e-id';
const HTML_CLASS = 'modula-e2e-class';
const MAIN_ELEMENT_CSS = 'outline: 3px solid rgb(255, 0, 0);';
// The fixtures hide the module on phones (Divi's phone view ends at 767 px) and show it only to
// logged-out users, which the anonymous visitor is and the editor is not.
const PHONE = { width: 375, height: 812 };
const STATES = [
	{ state: 'a', fixture: 'divi4-page.json', title: 'a Divi 4 page' },
	{
		state: 'b',
		fixture: 'compat-saved.json',
		title: 'a page saved in compatibility mode',
	},
	{
		state: 'c',
		fixture: 'migrated.json',
		title: "a page passed through Divi's Migrator",
	},
];

test.describe.configure({ mode: 'serial' });

let galleryId;
// Owned pages by legacy state.
const legacyPages = {};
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
	for (const { state, fixture } of STATES) {
		const source = JSON.parse(
			fs.readFileSync(
				path.join(__dirname, 'fixtures/divi-legacy', fixture),
				'utf8'
			)
		);
		legacyPages[state] = wordpress('divi-legacy-page', {
			MODULA_E2E_MODE: mode,
			MODULA_E2E_DIVI_TITLE: `divi native ${state} ${mode}`,
			MODULA_E2E_DIVI_PAGE: JSON.stringify(
				pageFromFixture(source, galleryId)
			),
		});
	}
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
 * The attributes of the one Divi module a stored page holds.
 *
 * @param {string} content Stored post content.
 * @return {Object} Block attributes.
 */
function storedModuleAttrs(content) {
	// WordPress escapes "--" inside block attributes, so the first " -->" ends them.
	const blocks = [
		...content.matchAll(/<!-- wp:modula\/divi-gallery (\{.*?\}) \/?-->/g),
	];
	expect(blocks, 'one modula/divi-gallery block').toHaveLength(1);
	return JSON.parse(blocks[0][1]);
}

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
 * @param {string} url      Page permalink.
 * @param {string} name     Screenshot name.
 * @return {Promise<Object>} Layout.
 */
async function visitorLayout(evidence, url, name) {
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		await page.goto(url);
		const layout = await galleryLayout(page, galleryId);
		await evidence.capture(page, name);
		return layout;
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

/**
 * The gallery is on the page and hidden from a phone visitor.
 *
 * @param {Object} evidence Evidence fixture.
 * @param {string} url      Page permalink.
 * @param {string} name     Screenshot name.
 */
async function expectHiddenOnPhone(evidence, url, name) {
	const visitor = await evidence.anonymous(PHONE);
	try {
		const page = await visitor.newPage();
		await page.goto(url);
		const gallery = page.locator(`#jtg-${galleryId}`);
		await expect(gallery).toBeAttached();
		await expect(gallery).toBeHidden();
		await evidence.capture(page, name);
	} finally {
		await evidence.closeVisitor(visitor);
	}
}

/**
 * The visitor's module carries the converted CSS ID, class and custom CSS around its gallery.
 *
 * @param {Object} evidence Evidence fixture.
 * @param {string} url      Page permalink.
 */
async function expectVisitorAdvancedFields(evidence, url) {
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		await page.goto(url);
		const module = page.locator(`${MODULE}#${HTML_ID}.${HTML_CLASS}`);
		await expect(module.locator(`#jtg-${galleryId}`)).toBeVisible();
		await expect(module).toHaveCSS('outline-style', 'solid');
		await expect(module).toHaveCSS('outline-width', '3px');
		await expect(module).toHaveCSS('outline-color', 'rgb(255, 0, 0)');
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

for (const { state, title } of STATES) {
	test(`(${state}) ${title} becomes the native Divi module with the same gallery, admin label, advanced fields and layout`, async ({
		page,
		evidence,
	}) => {
		const { id, url } = legacyPages[state];
		// Not opened in Divi 5 by this run: the Divi 4 registration still renders it.
		const before = await visitorLayout(
			evidence,
			url,
			`visitor-before-conversion-${state}`
		);
		await expectHiddenOnPhone(
			evidence,
			url,
			`visitor-phone-before-conversion-${state}`
		);

		const frame = await openBuilder(page, url);
		await frame.locator(MODULE).hover();
		await frame
			.locator('button[data-tooltip-id^="module-options-settings-"]')
			.click();
		await expect(
			page.getByText('Gallery ID', { exact: true })
		).toBeVisible();
		await expect(page.locator(NOTICE)).toHaveCount(0);
		await evidence.capture(page, `builder-native-settings-${state}`);
		await page.getByText('Advanced', { exact: true }).click();
		for (const group of ['Attributes', 'CSS', 'Conditions', 'Visibility']) {
			await expect(page.getByText(group, { exact: true })).toBeVisible();
		}
		await evidence.capture(page, `builder-native-advanced-${state}`);
		await page.keyboard.press('Escape');

		const saved = page.waitForResponse(
			(response) =>
				response.url().includes('sync-to-server') &&
				response.request().method() === 'POST'
		);
		await page.getByRole('button', { name: 'Save', exact: true }).click();
		expect((await saved).status()).toBe(200);

		const stored = wordpress('divi-legacy-read', {
			MODULA_E2E_DIVI_PAGE_ID: String(id),
		});
		expect(stored.content).not.toContain('divi/shortcode-module');
		expect(stored.content).not.toContain('[modula_gallery');
		const attrs = storedModuleAttrs(stored.content);
		expect(String(attrs.gallery?.innerContent?.desktop?.value)).toBe(
			String(galleryId)
		);
		expect(attrs.module?.meta?.adminLabel?.desktop?.value).toBe(
			ADMIN_LABEL
		);
		// Divi keeps the CSS ID and classes as entries of the Attributes group.
		expect(
			attrs.module?.decoration?.attributes?.desktop?.value?.attributes
		).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ name: 'id', value: HTML_ID }),
				expect.objectContaining({ name: 'class', value: HTML_CLASS }),
			])
		);
		expect(attrs.css?.desktop?.value?.mainElement).toBe(MAIN_ELEMENT_CSS);
		expect(attrs.module?.decoration?.disabledOn?.phone?.value).toBe('on');
		expect(
			attrs.module?.decoration?.conditions?.desktop?.value
		).toMatchObject([
			{
				conditionName: 'loggedInStatus',
				conditionSettings: { displayRule: 'loggedOut' },
			},
		]);

		expectSameLayout(
			await visitorLayout(
				evidence,
				url,
				`visitor-after-conversion-${state}`
			),
			before
		);
		await expectVisitorAdvancedFields(evidence, url);
		await expectHiddenOnPhone(
			evidence,
			url,
			`visitor-phone-after-conversion-${state}`
		);

		// The editor is logged in, so the display condition leaves the gallery out of the page.
		await page.goto(url);
		await expect(page.locator('.et_pb_row').first()).toBeAttached();
		await expect(page.locator(`#jtg-${galleryId}`)).toHaveCount(0);
		await evidence.capture(page, `logged-in-after-conversion-${state}`);
	});
}

test('the module picker lists one "Modula Gallery"', async ({
	page,
	evidence,
}) => {
	const frame = await openBuilder(page, legacyPages.a.url);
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
