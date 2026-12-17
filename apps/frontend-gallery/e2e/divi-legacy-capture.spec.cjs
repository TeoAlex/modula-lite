const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { siteUrl } = require('./local-site.cjs');
const {
	fixtureFromCapture,
	pageFromFixture,
} = require('./divi-legacy-fixtures.cjs');

/*
 * Capture what Divi 5 stores for a Divi 4 Modula page before Modula has a native Divi 5 module:
 * (b) a Visual Builder save in compatibility mode, (c) a pass through Divi's Migrator. Runs only
 * with --spec divi-legacy-capture.spec.cjs. The results are written as plain JSON files to
 * <run>/<mode>/divi-legacy/, not as test attachments, because they are copied by hand into
 * fixtures/divi-legacy/ (see its README).
 */
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const output = path.join(dir, mode, 'divi-legacy');
const BUILDER_FRAME = 'iframe#et-vb-app-frame';
const NOTICE = '.et-vb-shortcode-module-warning';
const LEGACY_NOTICE_TEXT =
	'This is a legacy Divi 4 module running in backwards compatibility mode.';

test.describe.configure({ mode: 'serial' });
test.skip(
	process.env.MODULA_E2E_DIVI_CAPTURE !== '1',
	'A one-off capture: run it with --spec divi-legacy-capture.spec.cjs on a Divi 5 site.'
);

let galleryId;
let capture;
test.beforeAll(() => {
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
	capture = wordpress('divi-legacy-capture', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_PAGE: JSON.stringify(
			pageFromFixture(source, galleryId)
		),
	});
	fs.mkdirSync(output, { recursive: true });
	write('environment', capture);
});

/**
 * @param {string} name  File name without extension.
 * @param {Object} value JSON value.
 */
function write(name, value) {
	fs.writeFileSync(
		path.join(output, `${name}.json`),
		`${JSON.stringify(value, null, '\t')}\n`
	);
}

/**
 * Stored content and Divi meta of a captured page, as stored and as a fixture.
 *
 * @param {string} name   Evidence file name.
 * @param {number} pageId Page ID.
 * @return {{content: string, meta: Object}} Stored state.
 */
function record(name, pageId) {
	const stored = wordpress('divi-legacy-read', {
		MODULA_E2E_DIVI_PAGE_ID: String(pageId),
	});
	write(name, {
		page: pageId,
		gallery: galleryId,
		stored,
		fixture: fixtureFromCapture(stored, galleryId),
	});
	return stored;
}

/**
 * The page holds the Divi 4 module in Divi 5's legacy wrapper, still showing the gallery. Divi
 * drops the quotes around a number when it wraps the shortcode.
 *
 * @param {{content: string}} stored Stored page.
 */
function expectWrappedGallery(stored) {
	expect(stored.content).toContain('<!-- wp:divi/shortcode-module ');
	expect(stored.content).toContain('"shortcodeName":"modula_gallery"');
	expect(stored.content).toMatch(
		new RegExp(
			`\\[modula_gallery [^\\]]*gallery_select="?${galleryId}(?!\\d)`
		)
	);
}

/**
 * Open a page in the Divi 5 Visual Builder and wait for the gallery inside its app frame.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url Page permalink.
 * @return {Promise<Object>} The app frame and what it showed.
 */
async function openBuilder(page, url) {
	const builder = new URL(url);
	builder.searchParams.set('et_fb', '1');
	await page.goto(builder.toString());
	const frameElement = page.locator(BUILDER_FRAME);
	await expect(frameElement).toBeAttached({ timeout: 60000 });
	const frame = page.frameLocator(BUILDER_FRAME);
	const gallery = frame.locator(`#jtg-${galleryId}`);
	await expect(gallery).toBeVisible({ timeout: 60000 });
	return {
		frame,
		facts: {
			frameSrc: await frameElement.getAttribute('src'),
			galleryInTopDocument: await page
				.locator(`#jtg-${galleryId}`)
				.count(),
		},
	};
}

/**
 * Open the Divi module's settings and return the compatibility notice text.
 *
 * @param {import('@playwright/test').Page}         page
 * @param {import('@playwright/test').FrameLocator} frame
 * @return {Promise<string>} Notice text.
 */
async function compatibilityNotice(page, frame) {
	// Divi's module wrapper covers the gallery; hovering it shows the page's only module toolbar.
	await frame.locator('.et_pb_module.modula_gallery').hover();
	await frame
		.locator('button[data-tooltip-id^="module-options-settings-"]')
		.click();
	const notice = page.locator(NOTICE);
	await expect(notice).toBeVisible();
	return notice.innerText();
}

test('(b) a Divi 4 page saved in the Visual Builder in compatibility mode', async ({
	page,
	evidence,
}) => {
	const compat = capture.pages.compat;
	const { frame, facts } = await openBuilder(page, compat.url);
	await evidence.capture(page, 'b-builder-before-save');
	expect(facts.frameSrc).toContain('app_window=1');
	expect(facts.galleryInTopDocument).toBe(0);

	const notice = await compatibilityNotice(page, frame);
	await evidence.capture(page, 'b-compatibility-notice');
	expect(notice).toContain(LEGACY_NOTICE_TEXT);
	await page.keyboard.press('Escape');

	const saved = page.waitForResponse(
		(response) =>
			response.url().includes('sync-to-server') &&
			response.request().method() === 'POST'
	);
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	expect((await saved).status()).toBe(200);

	const stored = record('compat-saved', compat.id);
	expectWrappedGallery(stored);

	// Divi offers its browser backup of the session on reopen; the stored page is what counts.
	let backupPrompts = 0;
	await page.addLocatorHandler(
		page.getByRole('heading', { name: 'A Browser Backup Exists' }),
		async () => {
			backupPrompts += 1;
			await page.getByRole('button', { name: "Don't Restore" }).click();
		}
	);
	const reopened = await openBuilder(page, compat.url);
	expect(await compatibilityNotice(page, reopened.frame)).toContain(
		LEGACY_NOTICE_TEXT
	);
	await evidence.capture(page, 'b-reopened-notice');
	write('builder-facts', {
		...facts,
		notice,
		backupPromptsOnReopen: backupPrompts,
	});
});

test("(c) a Divi 4 page passed through Divi's Migrator", async ({
	page,
	context,
	evidence,
}) => {
	const migrated = capture.pages.migrated;
	const session = (await context.cookies(siteUrl())).find((cookie) =>
		cookie.name.startsWith('wordpress_logged_in_')
	);
	expect(session, 'The run session must be signed in.').toBeTruthy();
	const { nonce } = wordpress('divi-legacy-migrator-nonce', {
		MODULA_E2E_LOGGED_IN_COOKIE: decodeURIComponent(session.value),
	});

	// The Migrator page sends batches of post IDs here; one owned page leaves the rest of the site alone.
	const response = await page.request.post(
		`${siteUrl()}/wp-admin/admin-ajax.php`,
		{
			form: {
				action: 'et_d5_readiness_convert_d4_to_d5',
				wp_nonce: nonce,
				post_ids: JSON.stringify([migrated.id]),
				is_last_batch: 'no',
			},
		}
	);
	expect(response.status()).toBe(200);
	const result = await response.json();
	write('migrator-response', result);
	expect(result.success).toBe(true);
	expect(result.data.list[migrated.id].status).toBe('success');

	const stored = record('migrated', migrated.id);
	expectWrappedGallery(stored);

	const { frame } = await openBuilder(page, migrated.url);
	expect(await compatibilityNotice(page, frame)).toContain(
		LEGACY_NOTICE_TEXT
	);
	await evidence.capture(page, 'c-migrated-notice');
});

test('the visitor sees the gallery on both captured pages', async ({
	evidence,
}) => {
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		for (const [name, { url }] of Object.entries(capture.pages)) {
			await page.goto(url);
			await expect(page.locator(`#jtg-${galleryId}`)).toBeVisible();
			await evidence.capture(page, `visitor-${name}`);
		}
	} finally {
		await evidence.closeVisitor(visitor);
	}
});
