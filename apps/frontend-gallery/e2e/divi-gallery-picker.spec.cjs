const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { nativePageFromFixture } = require('./divi-legacy-fixtures.cjs');
const {
	GALLERY_PICKER,
	MODULE,
	openBuilder,
	openModuleSettings,
	settingsGroupTitles,
} = require('./divi-builder.cjs');

/*
 * The Divi module's gallery picker and settings panel on Divi 5 (README "Divi 5 gallery picker"):
 * the placeholder with no gallery, the list by title and ID with drafts marked and trashed galleries
 * left out, the Builder preview following the choice, a draft gallery shown in the builder but not
 * to visitors, and a Design tab that offers spacing and nothing that styles the gallery. Needs the
 * Divi 5 theme active; elsewhere the spec skips.
 */
const mode = process.env.MODULA_E2E_MODE;
// Every title this spec gives a gallery starts with this, so one search lists them all.
const TITLE = `divi gallery picker ${mode}`;
const GALLERIES = {
	first: { source: 'classic', beta: false },
	second: { source: 'visible', beta: true },
	draft: { source: 'classic', beta: false, status: 'draft' },
	trashed: { source: 'classic', beta: false, status: 'trash' },
};
// Each test opens the builder and may open the visitor page.
test.describe.configure({ timeout: 180000 });

let migrated;
// Gallery ID and its title as stored (the fixture helper prefixes "Modula E2E "), by GALLERIES key.
const galleries = {};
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
	const keys = Object.keys(GALLERIES);
	const created = wordpress('divi-legacy-galleries', {
		MODULA_E2E_DIVI_GALLERIES: JSON.stringify(
			keys.map((key) => ({
				title: `${TITLE} ${key}`,
				source: catalog.galleries[GALLERIES[key].source].id,
				beta: GALLERIES[key].beta,
				settings: {},
				...(GALLERIES[key].status
					? { status: GALLERIES[key].status }
					: {}),
			}))
		),
	});
	keys.forEach((key, index) => {
		galleries[key] = {
			id: created[index].id,
			title: `Modula E2E ${TITLE} ${key}`,
		};
	});
});

/**
 * An owned page with one native Divi module.
 *
 * @param {string}        title     Page title.
 * @param {number|string} galleryId Chosen gallery; '' for none.
 * @return {string} Page permalink.
 */
function diviPage(title, galleryId) {
	return wordpress('divi-legacy-page', {
		MODULA_E2E_MODE: mode,
		MODULA_E2E_DIVI_TITLE: `${title} ${mode}`,
		MODULA_E2E_DIVI_PAGE: JSON.stringify(
			nativePageFromFixture(migrated, galleryId)
		),
	}).url;
}

/**
 * The gallery's label in the picker.
 *
 * @param {{id: number, title: string}} gallery Gallery.
 * @return {string} Label.
 */
function labelOf(gallery) {
	return `${gallery.title} (#${gallery.id})`;
}

/**
 * A gallery's entry in the open picker; Divi keys each option by its value, the gallery ID.
 *
 * @param {import('@playwright/test').Locator} picker  Open picker.
 * @param {{id: number}}                       gallery Gallery.
 * @return {import('@playwright/test').Locator} Option.
 */
function optionOf(picker, gallery) {
	return picker.locator(`li[data-value="${gallery.id}"]`);
}

/**
 * The Builder preview's gallery root for a GALLERIES entry; a Beta root once it has mounted.
 *
 * @param {string} key GALLERIES key.
 * @return {string} Selector.
 */
function rootOf(key) {
	return GALLERIES[key].beta
		? `#modula-${galleries[key].id}.modula-gallery-initialized`
		: `#jtg-${galleries[key].id}`;
}

/**
 * Open the gallery picker in the module's settings and search it.
 *
 * @param {import('@playwright/test').Page} page   Builder page.
 * @param {string}                          search Search text.
 * @return {Promise<import('@playwright/test').Locator>} The open picker.
 */
async function searchPicker(page, search) {
	const picker = page.locator(GALLERY_PICKER);
	await picker.click();
	await page.getByPlaceholder('Search galleries by title or ID').fill(search);
	return picker;
}

test('with no gallery the module shows "Select a gallery"; the picker lists galleries by title and ID, marks a draft, leaves out a trashed gallery, and the Builder preview follows the choice', async ({
	page,
	evidence,
}) => {
	const url = diviPage('divi gallery picker choice', '');
	const frame = await openBuilder(page, url);
	const module = frame.locator(MODULE);
	await expect(module).toContainText('Select a gallery');
	await evidence.capture(page, 'builder-placeholder');

	await openModuleSettings(frame);
	let picker = await searchPicker(page, TITLE);
	await expect(optionOf(picker, galleries.first)).toHaveText(
		labelOf(galleries.first)
	);
	await expect(optionOf(picker, galleries.second)).toHaveText(
		labelOf(galleries.second)
	);
	await expect(optionOf(picker, galleries.draft)).toHaveText(
		`${labelOf(galleries.draft)} (Draft)`
	);
	await expect(optionOf(picker, galleries.trashed)).toHaveCount(0);
	await expect(picker.getByText(galleries.trashed.title)).toHaveCount(0);
	await evidence.capture(page, 'picker-list');

	await optionOf(picker, galleries.first).click();
	await expect(module.locator(rootOf('first'))).toBeVisible();
	await evidence.capture(page, 'builder-first-gallery');

	// A gallery's ID finds it as well.
	picker = await searchPicker(page, String(galleries.second.id));
	await optionOf(picker, galleries.second).click();
	await expect(module.locator(rootOf('second'))).toBeVisible();
	await expect(module.locator(rootOf('first'))).toHaveCount(0);
	await evidence.capture(page, 'builder-second-gallery');
});

test('a draft gallery shows in the Builder preview, while visitors get "This gallery is not published."', async ({
	page,
	evidence,
}) => {
	const url = diviPage('divi gallery picker draft', galleries.draft.id);
	const frame = await openBuilder(page, url);
	await expect(frame.locator(MODULE).locator(rootOf('draft'))).toBeVisible();
	await evidence.capture(page, 'builder-draft-gallery');

	const visitor = await evidence.anonymous();
	try {
		const visitorPage = await visitor.newPage();
		await visitorPage.goto(url);
		await expect(
			visitorPage
				.locator(MODULE)
				.getByText('This gallery is not published.')
		).toBeVisible();
		await expect(visitorPage.locator(rootOf('draft'))).toHaveCount(0);
		await evidence.capture(visitorPage, 'visitor-draft-gallery');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('the Design tab offers spacing and no group that styles the gallery', async ({
	page,
	evidence,
}) => {
	const url = diviPage('divi gallery picker design', galleries.first.id);
	const frame = await openBuilder(page, url);
	await openModuleSettings(frame);
	await page.getByText('Design', { exact: true }).click();
	// Nothing that styles the gallery (background, border, fonts, filters, box shadow, transform,
	// animation): its appearance belongs to Modula.
	await expect.poll(() => settingsGroupTitles(page)).toEqual(['Spacing']);
	await evidence.capture(page, 'builder-design-tab');
});
