// The Albums editor half of editor-shell-parity. Its albums store `_modula_beta`,
// so they open in the Albums editor (ADR 0054).
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	SHELL_REGIONS,
	captureShellRegions,
	compareShellRegions,
	takeoverSelector,
} = require('./editor-shell-regions.cjs');
const {
	APPEARANCE_KEY,
	APPEARANCES,
	openEditor,
	expectStatusMenuKeyboard,
	writeCapture,
} = require('./editor-shell-parity.cjs');
const { openNewBetaAlbum } = require('./album-editor.cjs');
const {
	expectSaveStatus,
	expectSaved,
	saveEditor,
} = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const mode = process.env.MODULA_E2E_MODE;
const gallery = catalog.galleries.visible;
const LEGACY_ALBUMS_APPEARANCE_KEY = 'modula-albums-editor-appearance';
const GALLERY_BUNDLE = '**/assets/js/admin/gallery-editor/index.js*';
const ALBUM_BUNDLE = '**/public/albums-editor/index.js*';

test.skip(mode !== 'pro', 'The Albums editor is a Compatible Pro feature.');

/**
 * Album regions that already render through the shared shell. Tickets that move
 * an album region onto the shared shell add its key here, so the scenario fails
 * whenever a converged region drifts from the gallery editor.
 *
 * @type {string[]}
 */
const ALBUM_CONVERGED_REGIONS = [
	'topbar',
	'back',
	'backLabel',
	'historyColumn',
	'historyTrigger',
	'saveStatus',
	'undoRedo',
	'title',
	'titleHeading',
	'rename',
	'embedTrigger',
	'statusMenu',
	'statusTrigger',
	'statusDot',
	'canvasColumn',
	'toolbar',
	'toolbarAction',
	'deviceSwitch',
	'deviceButton',
	'addSplit',
	'stage',
	'frame',
	'workspace',
	'sidebar',
	'rail',
	'railItem',
	'railFooter',
	'settingsColumn',
	'panelHeader',
	'panelTitle',
];

/**
 * Rect fields compared per region where document copy legitimately differs
 * (Galleries/Albums, titles, shortcode text); styles are always compared.
 *
 * @type {Record<string, string[]>}
 */
const COPY_DEPENDENT_GEOMETRY = {
	back: ['x', 'y', 'height'],
	backLabel: ['x', 'y', 'height'],
	title: ['y', 'height'],
	// The heading hugs its title and Rename follows it (header ticket 04).
	titleHeading: ['y', 'height'],
	rename: ['y', 'height'],
	saveStatus: ['y', 'height'],
	embedTrigger: ['x', 'y', 'height'],
	statusMenu: ['y', 'height'],
	statusTrigger: ['y', 'height'],
	statusDot: ['y', 'width', 'height'],
	// Toolbar actions and the Add split label carry document copy.
	toolbarAction: ['x', 'y', 'height'],
	addSplit: ['y', 'height'],
};

async function chooseStatus(page, label) {
	const status = page.getByTestId('editor-document-status');
	await status.getByRole('button', { name: 'Status' }).click();
	await page
		.getByRole('menu', { name: 'Status' })
		.getByRole('menuitemradio', { name: label })
		.click();
}

/**
 * Run `callback` against a test-owned new Beta album (an auto-draft with no
 * members), then delete it.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {(albumId: number) => Promise<void>} callback
 */
async function withNewAlbum(page, callback) {
	const albumId = await openNewBetaAlbum(page);
	try {
		await callback(albumId);
	} finally {
		await deleteTestAlbum(page, albumId);
	}
}

/**
 * Delete a test-owned album from a page that loads `wp.apiFetch`.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          albumId
 */
async function deleteTestAlbum(page, albumId) {
	const removal = await page.evaluate(async (id) => {
		try {
			await window.wp.apiFetch({
				path: `/wp/v2/modula-album/${id}?force=true`,
				method: 'DELETE',
			});
			return 'deleted';
		} catch (error) {
			return JSON.stringify(error);
		}
	}, albumId);
	expect(removal, 'test-owned album removal').toBe('deleted');
}

/**
 * Open an editor with its React bundle blocked, so only the PHP boot shell paints.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url
 * @param {string}                          bundle     Glob for the editor bundle request.
 * @param {string}                          appearance Stored preference for this context.
 * @return {Promise<Record<string, Record<string, string>|null>>} Computed boot shell styles.
 */
async function openBootShell(page, url, bundle, appearance) {
	await page.addInitScript(
		([key, value]) => window.localStorage.setItem(key, value),
		[APPEARANCE_KEY, appearance]
	);
	await page.route(bundle, (route) => route.abort());
	try {
		await page.goto(url, { waitUntil: 'domcontentloaded' });
		await expect(page.locator('html')).toHaveAttribute(
			'data-modula-se-appearance',
			appearance
		);
		return await page.evaluate(() => {
			const pick = (selector, names) => {
				const el = document.querySelector(selector);
				if (!el) {
					return null;
				}
				const computed = window.getComputedStyle(el);
				return Object.fromEntries(
					names.map((name) => [name, computed[name]])
				);
			};
			return {
				mount: pick('.modula-takeover__mount', [
					'position',
					'zIndex',
					'display',
					'backgroundColor',
					'color',
				]),
				boot: pick('.modula-takeover__boot', [
					'display',
					'fontSize',
					'color',
				]),
				mark: pick('.modula-takeover__boot-mark', [
					'width',
					'height',
					'fill',
				]),
				wordmark: pick('.modula-takeover__boot-wordmark', [
					'width',
					'height',
					'maskImage',
					'backgroundColor',
				]),
				label: pick('.modula-takeover__boot-label', [
					'position',
					'width',
					'height',
				]),
			};
		});
	} finally {
		await page.unroute(bundle);
	}
}

for (const appearance of APPEARANCES) {
	test(`Editor shell parity: album shell matches gallery shell (${appearance})`, async ({
		page,
	}, testInfo) => {
		const album = catalog.albums?.betaMerge;
		expect(album?.editor).toBeTruthy();

		await openEditor(page, gallery.editor, appearance);
		const galleryCapture = await captureShellRegions(page);
		await openEditor(page, album.editor, appearance);
		const albumCapture = await captureShellRegions(page);
		writeCapture(
			testInfo,
			`${mode}-album-shell-${appearance}`,
			albumCapture
		);

		// Full report for every paired region (evidence for unconverged work).
		const report = compareShellRegions(
			galleryCapture,
			albumCapture,
			Object.keys(SHELL_REGIONS)
		);
		await testInfo.attach('album-vs-gallery-shell', {
			body: JSON.stringify(report, null, 2),
			contentType: 'application/json',
		});
		expect(
			compareShellRegions(
				galleryCapture,
				albumCapture,
				ALBUM_CONVERGED_REGIONS,
				{ geometry: COPY_DEPENDENT_GEOMETRY }
			)
		).toEqual([]);
	});
}

test('Editor shell parity: album top bar behavior, copy and reopen', async ({
	page,
	context,
}) => {
	const album = catalog.albums?.betaMerge;
	expect(album?.id).toBeTruthy();
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openEditor(page, album.editor, 'light');

	// Albums live in the unified listing; the configured list URL leads there.
	// The link reads "Back", as the gallery's (ticket 64); its name keeps the target.
	const back = page.getByRole('link', { name: 'Back to Albums' });
	await expect(back).toHaveText('Back');
	const listUrl = await page.evaluate(
		() => window.modulaAlbumsEditor?.listUrl
	);
	expect(await back.getAttribute('href')).toBe(listUrl);
	expect(new URL(listUrl).search).toContain('page=modula-gallery-listing');

	const heading = page.getByRole('banner').getByRole('heading', { level: 1 });
	const rename = page.getByRole('button', { name: 'Rename album' });
	const title = page.getByRole('textbox', { name: 'Album title' });
	await expect(rename).toBeVisible();

	const readClipboard = () =>
		page.evaluate(() => window.navigator.clipboard.readText());
	await page.getByRole('button', { name: 'Embed', exact: true }).click();
	const embed = page.getByRole('dialog', { name: 'Embed this album' });
	await embed.getByRole('button', { name: 'Copy album shortcode' }).click();
	await expect(embed.getByRole('status').first()).toHaveText('Copied');
	expect(await readClipboard()).toBe(`[modula-album id="${album.id}"]`);
	await embed.getByRole('button', { name: 'Copy PHP code' }).click();
	expect(await readClipboard()).toBe(
		`<?php echo do_shortcode( '[modula-album id="${album.id}"]' ); ?>`
	);
	await page.keyboard.press('Escape');
	await expect(embed).toBeHidden();

	await expectStatusMenuKeyboard(page, {
		status: 'publish',
		label: 'Published',
	});

	const originalTitle = (await heading.textContent()).trim();
	const originalStatus = await page
		.getByTestId('editor-document-status')
		.getAttribute('data-status');
	const renamed = `${originalTitle} (renamed)`;
	try {
		// Rename with Enter and change status: both are unsaved changes until
		// Save (ADR 0059). Save, then reopen.
		await rename.click();
		await title.fill(renamed);
		await title.press('Enter');
		await expectSaveStatus(page, 'unsaved');
		await chooseStatus(page, 'Private');
		await expect(
			page.getByTestId('editor-document-status')
		).toHaveAttribute('data-status', 'private');
		await saveEditor(page);

		await page.reload();
		await expectSaved(page);
		await expect(heading).toHaveText(renamed);
		await expect(
			page.getByTestId('editor-document-status')
		).toHaveAttribute('data-status', 'private');
	} finally {
		// Restore the shared fixture through the same REST route the editor
		// uses; this reads no editor state, so it runs after a failure too.
		await page.evaluate(
			([id, restoredTitle, restoredStatus]) =>
				window.wp.apiFetch({
					path: `/wp/v2/modula-album/${id}`,
					method: 'POST',
					data: { title: restoredTitle, status: restoredStatus },
				}),
			[album.id, originalTitle, originalStatus]
		);
	}
});

// The menu shows what the first save stores (explicit-save 08): Published for
// an administrator, never the auto-draft the album stays until then.
test('Editor shell parity: a new album shows Published, not auto-draft', async ({
	page,
}) => {
	await withNewAlbum(page, async (albumId) => {
		await page.goto(`/wp-admin/post.php?post=${albumId}&action=edit`);
		const status = page.getByTestId('editor-document-status');
		await expect(status).toHaveAttribute('data-status', 'publish', {
			timeout: 60000,
		});
		await expect(status.getByRole('button', { name: 'Status' })).toHaveText(
			/^Published/
		);
		await expect(page.getByText('auto-draft')).toHaveCount(0);
		// Opening writes nothing.
		await expectSaved(page);
	});
});

// A bare Add New Album (admin bar New › Album, a bookmark) shows the editor
// choice, as a bare Add New Gallery does (album-editor-1to1 ticket 36).
// The album is an auto-draft owned by the run's administrator, so runner
// cleanup removes it if the test fails before its own delete.
const BARE_ADD_NEW_ALBUM_CHOICES = [
	{ label: 'Use the new editor', opensAlbumsEditor: true },
	{ label: 'Use the classic editor', opensAlbumsEditor: false },
];
for (const { label, opensAlbumsEditor } of BARE_ADD_NEW_ALBUM_CHOICES) {
	test(`Editor shell parity: a bare Add New Album offers the editor choice (${label})`, async ({
		page,
	}) => {
		await page.goto('/wp-admin/post-new.php?post_type=modula-album');
		const dialog = page.getByRole('dialog', { name: 'Choose an editor' });
		await expect(dialog).toBeVisible();
		await expect(dialog).toContainText('modern album experience');

		await dialog.getByRole('button', { name: label }).click();
		await page.waitForURL(/\/post\.php\?.*action=edit/);
		const albumId = Number(await page.locator('#post_ID').inputValue());
		expect(albumId).toBeGreaterThan(0);
		try {
			const shell = page.locator(takeoverSelector('shell')).first();
			if (opensAlbumsEditor) {
				await expect(shell).toBeVisible({ timeout: 60000 });
				return;
			}
			await expect(page.locator('#poststuff')).toBeVisible();
			await expect(shell).toHaveCount(0);
		} finally {
			// The classic album screen may not load wp.apiFetch; the listing does.
			await page.goto('/wp-admin/edit.php?post_type=modula-gallery');
			await deleteTestAlbum(page, albumId);
		}
	});
}

test('Editor shell parity: album canvas uses the shared frame, toolbar and empty state', async ({
	page,
}) => {
	await withNewAlbum(page, async () => {
		const canvas = page.locator(takeoverSelector('canvas-column'));

		// Shared empty state with album copy; no upload or drop surface.
		const emptyState = canvas.locator(
			'.modula-takeover__live-preview-empty-state'
		);
		await expect(emptyState).toBeVisible({ timeout: 60000 });
		await expect(emptyState).toContainText('No galleries yet');
		await expect(canvas.locator('input[type="file"]')).toHaveCount(0);
		await expect(canvas.locator('[class*="dropzone"]')).toHaveCount(0);

		// Product exceptions: no Bulk edit, and no Public result until the
		// album frontend is ready. Album actions use the shared style.
		const toolbar = page.locator('.modula-takeover__canvas-toolbar');
		await expect(
			toolbar.getByRole('button', { name: 'Bulk edit' })
		).toHaveCount(0);
		await expect(
			toolbar.getByRole('button', { name: 'Public result' })
		).toHaveCount(0);
		await expect(toolbar.getByRole('button', { name: 'Sort' })).toHaveClass(
			/modula-takeover__canvas-toolbar-action/
		);

		// Shared Add split in menu-only mode: one "+ Add" that always
		// opens the album menu groups.
		const addSplit = toolbar.locator('.modula-takeover__preview-add-split');
		await expect(addSplit.getByRole('button')).toHaveCount(1);
		const addTrigger = addSplit.getByRole('button', {
			name: 'Add galleries or albums',
		});
		await expect(addTrigger).toHaveText('Add');
		await expect(addTrigger).toHaveAttribute('aria-expanded', 'false');
		await addTrigger.click();
		await expect(addTrigger).toHaveAttribute('aria-expanded', 'true');
		const menu = page.getByRole('menu');
		await expect(
			menu.getByRole('menuitem', { name: 'Add galleries' })
		).toBeVisible();
		await expect(
			menu.getByRole('menuitem', { name: 'Add albums' })
		).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(menu).toBeHidden();

		await addTrigger.click();
		await emptyState.click();
		await expect(menu).toBeHidden();

		// Each row opens its picker, titled as the row (ticket 09), and closes the menu.
		for (const [row, pickerTitle] of [
			['Add galleries', 'Add galleries'],
			['Add albums', 'Add albums'],
		]) {
			await addTrigger.click();
			await menu.getByRole('menuitem', { name: row }).click();
			await expect(menu).toBeHidden();
			const picker = page.getByRole('dialog', { name: pickerTitle });
			await expect(picker).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(picker).toBeHidden();
		}

		// Flush desktop artboard: no inset around the album canvas body.
		const bodyPadding = await page
			.locator('.modula-takeover__preview-wrap > *')
			.first()
			.evaluate((el) => window.getComputedStyle(el).padding);
		expect(bodyPadding).toBe('0px');
	});
});

test('Album member picker: server search and paging, picks across searches, add-only insert', async ({
	page,
}) => {
	const classic = catalog.galleries.classicSlider;
	const custom = catalog.galleries.customSlider;
	await page.addInitScript(
		([key, value]) => window.localStorage.setItem(key, value),
		[APPEARANCE_KEY, 'dark']
	);
	await withNewAlbum(page, async (albumId) => {
		// The endpoint pages on the server, bounds per_page and searches.
		const api = await page.evaluate(async (id) => {
			const get = (query) =>
				window.wp.apiFetch({
					path: `/modula/v2/album/${id}/member-candidates?${query}`,
				});
			let overMaximum = null;
			try {
				await get('per_page=61');
			} catch (error) {
				overMaximum = error.data?.status ?? error.code;
			}
			return {
				first: await get('per_page=2&page=1'),
				second: await get('per_page=2&page=2'),
				search: await get('search=classicSlider'),
				overMaximum,
			};
		}, albumId);
		expect(api.overMaximum).toBe(400);
		expect(api.first.perPage).toBe(2);
		expect(api.first.items.length).toBe(2);
		expect(api.first.total).toBeGreaterThan(2);
		expect(api.first.totalPages).toBe(Math.ceil(api.first.total / 2));
		const firstIds = api.first.items.map((item) => item.id);
		expect(
			api.second.items.filter((item) => firstIds.includes(item.id))
		).toHaveLength(0);
		expect(
			api.search.items.find((item) => item.id === classic.id)
		).toMatchObject({
			status: 'publish',
			itemCount: expect.any(Number),
		});

		const addTrigger = page
			.locator('.modula-takeover__canvas-toolbar')
			.getByRole('button', { name: 'Add galleries or albums' });
		const openPicker = async () => {
			await addTrigger.click();
			await page
				.getByRole('menu')
				.getByRole('menuitem', { name: 'Add galleries' })
				.click();
			const dialog = page.getByRole('dialog', {
				name: 'Add galleries',
			});
			await expect(dialog).toBeVisible();
			return dialog;
		};
		// The shared Add media picker (album 1:1 ticket 09): each item is a
		// checkbox named by its title.
		const cardFor = (dialog, title) =>
			dialog.getByRole('checkbox', { name: new RegExp(`\\b${title}$`) });

		// Dark editor, dark picker: an admin-ui dialog inside the editor's dark
		// admin-ui root (ticket 09). Picks survive a new server search.
		const picker = await openPicker();
		await expect(
			picker
				.locator(
					'xpath=ancestor::*[contains(@class, "modula-admin-ui")]'
				)
				.last()
		).toHaveClass(/\bis-dark\b/);
		const search = picker.getByRole('searchbox', {
			name: 'Search galleries',
		});
		await search.fill('classicSlider');
		await expect(cardFor(picker, 'classicSlider')).toHaveCount(1, {
			timeout: 30000,
		});
		await cardFor(picker, 'classicSlider').check();
		await search.fill('customSlider');
		await expect(cardFor(picker, 'classicSlider')).toHaveCount(0, {
			timeout: 30000,
		});
		await cardFor(picker, 'customSlider').check();
		await expect(picker.getByText('2 selected')).toBeVisible();
		await picker.getByRole('button', { name: 'Add 2 galleries' }).click();
		await expect(picker).toBeHidden();

		// Insert keeps pick order; the members are an unsaved change until Save.
		const storedMembers = () =>
			page.evaluate(
				async (id) =>
					(
						await window.wp.apiFetch({
							path: `/modula/v2/album/${id}/members`,
						})
					).members.map((member) => member.id),
				albumId
			);
		await expectSaveStatus(page, 'unsaved');
		expect(await storedMembers()).toEqual([]);
		await saveEditor(page);
		expect(await storedMembers()).toEqual([classic.id, custom.id]);

		// After reopening, current members are marked and cannot be picked.
		await page.reload();
		const reopened = await openPicker();
		await reopened
			.getByRole('searchbox', { name: 'Search galleries' })
			.fill('classicSlider');
		const memberCard = cardFor(reopened, 'classicSlider');
		await expect(memberCard).toContainText('In album', {
			timeout: 30000,
		});
		await expect(memberCard).toHaveAttribute('aria-disabled', 'true');
		// Escape in the search field clears the search, so close with Close.
		await reopened.getByRole('button', { name: 'Close' }).click();
		await expect(reopened).toBeHidden();
	});
});

for (const appearance of APPEARANCES) {
	test(`Editor shell parity: album boot shell matches gallery before React (${appearance})`, async ({
		page,
	}) => {
		const album = catalog.albums?.betaMerge;
		expect(album?.editor).toBeTruthy();

		const galleryBoot = await openBootShell(
			page,
			gallery.editor,
			GALLERY_BUNDLE,
			appearance
		);
		const albumBoot = await openBootShell(
			page,
			album.editor,
			ALBUM_BUNDLE,
			appearance
		);
		expect(galleryBoot.mount).toBeTruthy();
		expect(galleryBoot.boot).toBeTruthy();
		expect(galleryBoot.wordmark?.maskImage).toContain(
			'modula-logo-black.webp'
		);
		// "Loading editor…" is announced, not shown.
		expect(galleryBoot.label).toEqual({
			position: 'absolute',
			width: '1px',
			height: '1px',
		});
		expect(albumBoot).toEqual(galleryBoot);
		await expect(page.locator('.modula-takeover__boot')).toContainText(
			'Loading editor…'
		);
	});
}

test('Editor shell parity: album desktop-only notice links to the album list URL', async ({
	page,
}) => {
	const album = catalog.albums?.betaMerge;
	await page.setViewportSize({ width: 800, height: 900 });

	// Before React: the PHP boot shell's notice.
	await page.route(ALBUM_BUNDLE, (route) => route.abort());
	let listUrl = '';
	try {
		await page.goto(album.editor, { waitUntil: 'domcontentloaded' });
		listUrl = await page.evaluate(() => window.modulaAlbumsEditor?.listUrl);
		// Albums live in the unified galleries and albums listing.
		expect(new URL(listUrl).search).toContain('post_type=modula-gallery');
		const bootNotice = page.locator('.modula-takeover__desktop-only');
		await expect(bootNotice).toBeVisible();
		await expect(page.locator('.modula-takeover__boot')).toBeHidden();
		await expect(bootNotice).toContainText('album editor');
		await expect(
			bootNotice.getByRole('link', { name: 'Back' })
		).toHaveAttribute('href', listUrl);
	} finally {
		await page.unroute(ALBUM_BUNDLE);
	}

	// After React: the shared notice component.
	await page.goto(album.editor);
	const notice = page.locator('.modula-takeover__desktop-only--mounted');
	await expect(notice).toBeVisible({ timeout: 60000 });
	await expect(notice).toContainText('album editor');
	await expect(notice.getByRole('link', { name: 'Back' })).toHaveAttribute(
		'href',
		listUrl
	);
});

test('Editor shell parity: a legacy albums appearance preference carries over', async ({
	page,
}) => {
	const album = catalog.albums?.betaMerge;
	// Only the former albums key is stored; the OS scheme stays light.
	await page.emulateMedia({ colorScheme: 'light' });
	await page.addInitScript(
		([sharedKey, legacyKey]) => {
			if (window.sessionStorage.getItem('modula-e2e-legacy-seeded')) {
				return;
			}
			window.sessionStorage.setItem('modula-e2e-legacy-seeded', '1');
			window.localStorage.removeItem(sharedKey);
			window.localStorage.setItem(legacyKey, 'dark');
		},
		[APPEARANCE_KEY, LEGACY_ALBUMS_APPEARANCE_KEY]
	);

	await page.goto(album.editor);
	await expect(page.locator('html')).toHaveAttribute(
		'data-modula-se-appearance',
		'dark'
	);
	await expect(page.locator('.modula-takeover__app').first()).toHaveAttribute(
		'data-appearance',
		'dark',
		{ timeout: 60000 }
	);
	expect(
		await page.evaluate(
			(key) => window.localStorage.getItem(key),
			APPEARANCE_KEY
		)
	).toBe('dark');
	// Lazy editor chunks must finish before navigating on, so served assets verify.
	await page.waitForLoadState('networkidle');

	// One preference: the gallery editor opens in the same appearance.
	await page.goto(gallery.editor);
	await expect(page.locator('.modula-takeover__app').first()).toHaveAttribute(
		'data-appearance',
		'dark',
		{ timeout: 60000 }
	);
	await page.waitForLoadState('networkidle');
});

test('Editor shell parity: the Albums editor translates shared shell strings', async ({
	page,
	context,
}) => {
	const album = catalog.albums?.betaMerge;
	// The owned MU fixture then serves Lite translations for the gallery editor
	// bundle, as a language pack would, to this actor only.
	await context.setExtraHTTPHeaders({
		'X-Modula-E2E-Shell-Translations': process.env.MODULA_E2E_RUN,
	});
	// The trigger's name is its own string since ticket 04; the menu keeps "Status".
	const statusTrigger = page
		.getByTestId('editor-document-status')
		.getByRole('button', { name: /Change status$/ });

	// The gallery editor proves the fixture; the album must read the same strings.
	for (const url of [gallery.editor, album.editor]) {
		await openEditor(page, url, 'light');
		await statusTrigger.click();
		await expect(
			page.getByRole('menu', { name: 'Status (E2E)' })
		).toBeVisible();
		await page.keyboard.press('Escape');
	}
});
