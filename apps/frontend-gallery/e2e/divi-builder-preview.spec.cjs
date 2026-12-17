const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const { nativePageFromFixture } = require('./divi-legacy-fixtures.cjs');
const {
	galleryLayout,
	visitorGalleryLayout,
	expectSameLayout,
} = require('./divi-layout.cjs');
const { MODULE, openBuilder } = require('./divi-builder.cjs');

/*
 * Builder preview on Divi 5: the Divi module shows the chosen gallery laid out like the visitor
 * gallery (tile boxes relative to the gallery root, and its size), for a classic and a Beta
 * gallery at desktop width, without the visitor edit gallery link. Each page holds the native
 * module, made from the Migrator fixture's Divi 5 layout. Needs the Divi 5 theme active;
 * elsewhere the spec skips.
 */
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
// The builder window; the visitor gets a viewport as wide as the builder's canvas, so Divi's row has
// the same width in both (the canvas is narrower than the window: Divi's panels sit beside it).
const BUILDER_WINDOW = { width: 1600, height: 1000 };
const GALLERIES = [
	{
		kind: 'classic',
		catalogName: 'classic',
		root: (galleryId) => `#jtg-${galleryId}`,
	},
	{
		kind: 'Beta',
		catalogName: 'visible',
		// Before the visitor renderer mounts, the root holds the server-rendered items.
		root: (galleryId) => `#modula-${galleryId}.modula-gallery-initialized`,
	},
];

test.describe.configure({ mode: 'serial' });

// Owned page and its gallery, by gallery kind.
const pages = {};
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
	const migrated = JSON.parse(
		fs.readFileSync(
			path.join(__dirname, 'fixtures/divi-legacy/migrated.json'),
			'utf8'
		)
	);
	for (const { kind, catalogName } of GALLERIES) {
		const galleryId = catalog.galleries[catalogName].id;
		const { url } = wordpress('divi-legacy-page', {
			MODULA_E2E_MODE: mode,
			MODULA_E2E_DIVI_TITLE: `divi builder preview ${kind} ${mode}`,
			MODULA_E2E_DIVI_PAGE: JSON.stringify(
				nativePageFromFixture(migrated, galleryId)
			),
		});
		pages[kind] = { galleryId, url };
	}
});

for (const { kind, root } of GALLERIES) {
	test(`the Builder preview lays out a ${kind} gallery like the visitor gallery`, async ({
		page,
		evidence,
	}) => {
		const { galleryId, url } = pages[kind];

		await page.setViewportSize(BUILDER_WINDOW);
		const module = (await openBuilder(page, url)).locator(MODULE);
		const builderLayout = await galleryLayout(module, root(galleryId));
		await evidence.capture(page, `builder-preview-${kind}`);
		await expect(module.locator('a.post-edit-link')).toHaveCount(0);
		const canvasWidth = await module.evaluate(() => window.innerWidth);

		const visitorLayout = await visitorGalleryLayout(
			evidence,
			url,
			root(galleryId),
			`visitor-${kind}`,
			{ width: canvasWidth, height: BUILDER_WINDOW.height }
		);
		expectSameLayout(builderLayout, visitorLayout);
	});
}
