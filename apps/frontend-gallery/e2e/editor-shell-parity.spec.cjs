const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	SHELL_REGIONS,
	SORT_PANEL_REGIONS,
	REORDER_LIST_REGIONS,
	captureShellRegions,
	compareShellRegions,
	takeoverSelector,
} = require('./editor-shell-regions.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const mode = process.env.MODULA_E2E_MODE;
const gallery = catalog.galleries.visible;
const APPEARANCE_KEY = 'modula-settings-editor-appearance';
const LEGACY_ALBUMS_APPEARANCE_KEY = 'modula-albums-editor-appearance';
const APPEARANCES = ['light', 'dark'];
const GALLERY_BUNDLE = '**/assets/js/admin/gallery-editor/index.js*';
const ALBUM_BUNDLE = '**/public/albums-editor/index.js*';

/**
 * Album regions that already render through the shared shell. Tickets that move
 * an album region onto the shared shell add its key here, so the scenario fails
 * whenever a converged region drifts from the gallery editor.
 *
 * @type {string[]}
 */
const ALBUM_CONVERGED_REGIONS = [
	'topbar',
	'topbarLeft',
	'topbarRight',
	'back',
	'backLabel',
	'title',
	'titleInput',
	'saveStatus',
	'shortcodeChip',
	'shortcodeText',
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
	'statusBar',
	'statusBarFacts',
	'statusBarHistory',
	'workspace',
	'sidebar',
	'rail',
	'railItem',
	'railFooter',
	'railHelp',
	'appearanceToggle',
	'settingsColumn',
	'panelHeader',
	'panelTitle',
	'drillRow',
];

/**
 * Rect fields compared per region where document copy legitimately differs
 * (Galleries/Albums, titles, shortcode text); styles are always compared.
 *
 * @type {Record<string, string[]>}
 */
const COPY_DEPENDENT_GEOMETRY = {
	topbarLeft: ['x', 'y', 'height'],
	topbarRight: ['y', 'height'],
	back: ['x', 'y', 'height'],
	backLabel: ['x', 'y', 'height'],
	title: ['y', 'height'],
	titleInput: ['y', 'height'],
	saveStatus: ['y', 'height'],
	shortcodeChip: ['y', 'height'],
	shortcodeText: ['y', 'height'],
	statusMenu: ['y', 'height'],
	statusTrigger: ['y', 'height'],
	statusDot: ['y', 'width', 'height'],
	// Toolbar actions, the Add split label and status-bar facts carry document copy.
	toolbarAction: ['x', 'y', 'height'],
	deviceSwitch: ['y', 'width', 'height'],
	deviceButton: ['y', 'width', 'height'],
	addSplit: ['y', 'height'],
	statusBarFacts: ['x', 'y', 'height'],
	statusBarHistory: ['y', 'height'],
};

/**
 * Sort & order rect fields compared where document content differs; styles are
 * always compared. Setup step: the "New images"/"New items" caption. Manual
 * list step: its description copy (header height and everything below it),
 * the member count (list height), titles, and album rows carrying an Edit
 * member action next to the drag handle.
 *
 * @type {Record<string, string[]>}
 */
const SORT_PANEL_COPY_GEOMETRY = {
	insertLabel: ['x', 'y', 'height'],
	reorderHeader: ['x', 'y', 'width'],
	reorderBody: ['x', 'width'],
	reorderList: ['x', 'width'],
	reorderRow: ['x', 'width', 'height'],
	reorderHandle: ['width', 'height'],
	reorderThumbWrap: ['x', 'width', 'height'],
	reorderThumb: ['x', 'width', 'height'],
	reorderMeta: ['x', 'height'],
	reorderLabel: ['x', 'height'],
	reorderRowActions: ['height'],
};

/**
 * Open Sort & order from the canvas toolbar and capture the setup step, then
 * the manual reorder step it opens.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<Record<string, any>>} Region captures of both steps.
 */
async function captureSortPanel(page) {
	await page
		.locator(takeoverSelector('canvas-toolbar'))
		.getByRole('button', { name: 'Sort', exact: true })
		.click();
	await expect(
		page.locator(SORT_PANEL_REGIONS.sortPanel).first()
	).toBeVisible({ timeout: 15000 });
	// The sort mode loads after the panel opens; capture once it is selected.
	await expect(
		page.locator(SORT_PANEL_REGIONS.sortButtonSelected).first()
	).toBeVisible({ timeout: 30000 });
	const setup = await captureShellRegions(page, SORT_PANEL_REGIONS);
	await page
		.locator(SORT_PANEL_REGIONS.sortManualCta)
		.getByRole('button')
		.click();
	await expect(
		page.locator(REORDER_LIST_REGIONS.reorderRow).first()
	).toBeVisible({ timeout: 15000 });
	const list = await captureShellRegions(page, REORDER_LIST_REGIONS);
	return { ...setup, ...list };
}

/**
 * Optional pre-change capture directory (`<mode>-gallery-shell-<appearance>.json`).
 * When set, the gallery shell must still match it.
 */
const baselineDir = process.env.MODULA_E2E_SHELL_BASELINE || '';

async function openEditor(page, url, appearance) {
	// localStorage is per test context; the user's stored preference is untouched.
	await page.addInitScript(
		([key, value]) => window.localStorage.setItem(key, value),
		[APPEARANCE_KEY, appearance]
	);
	await page.goto(url);
	await expect(page.locator(takeoverSelector('shell')).first()).toBeVisible({
		timeout: 60000,
	});
	await expect(
		page.locator(takeoverSelector('status-bar')).first()
	).toBeVisible({ timeout: 60000 });
	await expect(
		page.locator(takeoverSelector('topbar-save-status')).first()
	).toContainText('Saved', { timeout: 30000 });
	// Lazy editor chunks must finish before navigating on, so served assets verify.
	await page.waitForLoadState('networkidle');
}

/**
 * Status menu keyboard model and semantics, without changing the status.
 *
 * @param {import('@playwright/test').Page}   page
 * @param {{ status: string, label: string }} expected Current status and its label.
 */
async function expectStatusMenuKeyboard(page, expected) {
	const status = page.getByTestId('editor-document-status');
	await expect(status).toHaveAttribute('data-status', expected.status);
	const trigger = status.getByRole('button', { name: 'Status' });
	await expect(trigger).toContainText(expected.label);
	await trigger.focus();
	await page.keyboard.press('ArrowDown');
	const menu = page.getByRole('menu', { name: 'Status' });
	await expect(menu).toBeVisible();
	const items = menu.getByRole('menuitemradio');
	await expect(items.first()).toBeVisible();
	const checked = menu.getByRole('menuitemradio', { checked: true });
	await expect(checked).toHaveCount(1);
	await expect(checked).toBeFocused();
	await page.keyboard.press('End');
	await expect(items.last()).toBeFocused();
	await page.keyboard.press('Home');
	await expect(items.first()).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(items.last()).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	await trigger.click();
	await expect(menu).toBeVisible();
	await page.mouse.click(720, 600);
	await expect(menu).toBeHidden();
	await expect(status).toHaveAttribute('data-status', expected.status);
}

async function chooseStatus(page, label) {
	const status = page.getByTestId('editor-document-status');
	await status.getByRole('button', { name: 'Status' }).click();
	await page
		.getByRole('menu', { name: 'Status' })
		.getByRole('menuitemradio', { name: label })
		.click();
}

async function expectSaved(page) {
	await expect(
		page.locator(takeoverSelector('topbar-save-status')).first()
	).toContainText('Saved', { timeout: 30000 });
}

/**
 * Run `callback` against a test-owned Add New album (an auto-draft with no
 * members), then delete it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {(albumId: number) => Promise<void>} callback
 */
async function withNewAlbum(page, callback) {
	await page.goto('/wp-admin/post-new.php?post_type=modula-album');
	await expect(page.locator(takeoverSelector('shell')).first()).toBeVisible({
		timeout: 60000,
	});
	const albumId = Number(await page.locator('#post_ID').inputValue());
	expect(albumId).toBeGreaterThan(0);
	try {
		await callback(albumId);
	} finally {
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
				spinner: pick('.modula-takeover__boot-spinner', [
					'width',
					'height',
					'borderTopColor',
				]),
			};
		});
	} finally {
		await page.unroute(bundle);
	}
}

function writeCapture(testInfo, name, capture) {
	const file = testInfo.outputPath(`${name}.json`);
	fs.writeFileSync(file, JSON.stringify(capture, null, 2));
	return file;
}

for (const appearance of APPEARANCES) {
	test(`Editor shell parity: gallery shell baseline (${appearance})`, async ({
		page,
	}, testInfo) => {
		await openEditor(page, gallery.editor, appearance);
		const capture = await captureShellRegions(page);
		writeCapture(testInfo, `${mode}-gallery-shell-${appearance}`, capture);

		for (const key of [
			'topbar',
			'back',
			'title',
			'saveStatus',
			'shortcodeChip',
			'statusTrigger',
			'rail',
			'railFooter',
			'panelHeader',
			'toolbar',
			'deviceSwitch',
			'addSplit',
			'stage',
			'frame',
			'statusBar',
		]) {
			expect(capture[key], `gallery region ${key}`).toBeTruthy();
		}

		if (!baselineDir) {
			return;
		}
		const baseline = JSON.parse(
			fs.readFileSync(
				path.join(
					baselineDir,
					`${mode}-gallery-shell-${appearance}.json`
				)
			)
		);
		expect(
			compareShellRegions(baseline, capture, Object.keys(SHELL_REGIONS))
		).toEqual([]);
	});
}

test('Editor shell parity: gallery top bar behavior and copy', async ({
	page,
	context,
}) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openEditor(page, gallery.editor, 'light');

	const back = page.getByRole('link', { name: 'Back to Galleries' });
	await expect(back).toContainText('Galleries');
	expect(new URL(await back.getAttribute('href')).search).toContain(
		'post_type=modula-gallery'
	);

	const title = page.getByRole('textbox', { name: 'Gallery title' });
	await expect(title).toHaveAttribute('placeholder', 'Untitled gallery');
	await expect(
		page.getByRole('button', { name: 'Edit gallery title' })
	).toBeAttached();

	await page.getByRole('button', { name: 'Copy gallery shortcode' }).click();
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	expect(
		await page.evaluate(() => window.navigator.clipboard.readText())
	).toBe(`[modula id="${gallery.id}"]`);

	await expectStatusMenuKeyboard(page, {
		status: 'publish',
		label: 'Published',
	});
});

if (mode === 'pro') {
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
		const back = page.getByRole('link', { name: 'Back to Albums' });
		await expect(back).toContainText('Albums');
		const listUrl = await page.evaluate(
			() => window.modulaAlbumsEditor?.listUrl
		);
		expect(await back.getAttribute('href')).toBe(listUrl);
		expect(new URL(listUrl).search).toContain(
			'page=modula-gallery-listing'
		);

		const title = page.getByRole('textbox', { name: 'Album title' });
		await expect(title).toHaveAttribute('placeholder', 'Untitled album');
		await expect(
			page.getByRole('button', { name: 'Edit album title' })
		).toBeAttached();

		await page
			.getByRole('button', { name: 'Copy album shortcode' })
			.click();
		await expect(
			page.getByRole('button', { name: 'Copied' })
		).toBeVisible();
		expect(
			await page.evaluate(() => window.navigator.clipboard.readText())
		).toBe(`[modula-album id="${album.id}"]`);

		await expectStatusMenuKeyboard(page, {
			status: 'publish',
			label: 'Published',
		});

		const originalTitle = await title.inputValue();
		const originalStatus = await page
			.getByTestId('editor-document-status')
			.getAttribute('data-status');
		const renamed = `${originalTitle} (renamed)`;
		try {
			// Rename with Enter and change status, then reopen.
			await title.fill(renamed);
			await title.press('Enter');
			await expectSaved(page);
			await chooseStatus(page, 'Private');
			await expect(
				page.getByTestId('editor-document-status')
			).toHaveAttribute('data-status', 'private');
			await expectSaved(page);

			await page.reload();
			await expectSaved(page);
			await expect(
				page.getByRole('textbox', { name: 'Album title' })
			).toHaveValue(renamed);
			await expect(
				page.getByTestId('editor-document-status')
			).toHaveAttribute('data-status', 'private');
		} finally {
			// Let any in-flight editor save land, then restore the shared fixture
			// through the same REST route the editor uses.
			await expectSaved(page);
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

	test('Editor shell parity: a new album shows Draft, not auto-draft', async ({
		page,
	}) => {
		await withNewAlbum(page, async (albumId) => {
			await page.goto(`/wp-admin/post.php?post=${albumId}&action=edit`);
			const status = page.getByTestId('editor-document-status');
			await expect(status).toHaveAttribute('data-status', 'draft', {
				timeout: 60000,
			});
			await expect(
				status.getByRole('button', { name: 'Status' })
			).toHaveText(/^Draft/);
			await expect(page.getByText('auto-draft')).toHaveCount(0);
		});
	});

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
			await expect(
				toolbar.getByRole('button', { name: 'Sort' })
			).toHaveClass(/modula-takeover__canvas-toolbar-action/);

			// Shared Add split in menu-only mode: one "+ Add" that always
			// opens the album menu groups.
			const addSplit = toolbar.locator(
				'.modula-takeover__preview-add-split'
			);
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

			// Each row opens its picker and closes the menu.
			for (const [row, pickerTitle] of [
				['Add galleries', 'Add galleries'],
				['Add albums', 'Add nested albums'],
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
			const cardFor = (dialog, title) =>
				dialog.locator('.dataviews-view-grid__card', {
					hasText: title,
				});

			// Dark editor, dark picker; picks survive a new server search.
			const picker = await openPicker();
			await expect(picker).toHaveAttribute('data-appearance', 'dark');
			const search = picker.getByRole('searchbox', {
				name: 'Search galleries',
			});
			await search.fill('classicSlider');
			await expect(cardFor(picker, 'classicSlider')).toHaveCount(1, {
				timeout: 30000,
			});
			await cardFor(picker, 'classicSlider')
				.getByRole('checkbox')
				.check();
			await search.fill('customSlider');
			await expect(cardFor(picker, 'classicSlider')).toHaveCount(0, {
				timeout: 30000,
			});
			await cardFor(picker, 'customSlider').getByRole('checkbox').check();
			await expect(picker.getByText('2 selected')).toBeVisible();
			await picker
				.getByRole('button', { name: 'Insert galleries' })
				.click();
			await expect(picker).toBeHidden();

			// Insert keeps pick order and saves through the members autosave.
			await expect
				.poll(
					() =>
						page.evaluate(
							async (id) =>
								(
									await window.wp.apiFetch({
										path: `/modula/v2/album/${id}/members`,
									})
								).members.map((member) => member.id),
							albumId
						),
					{ timeout: 30000 }
				)
				.toEqual([classic.id, custom.id]);

			// After reopening, current members are marked and cannot be picked.
			await page.reload();
			const reopened = await openPicker();
			await reopened
				.getByRole('searchbox', { name: 'Search galleries' })
				.fill('classicSlider');
			const memberCard = cardFor(reopened, 'classicSlider');
			await expect(memberCard).toContainText('Already in this album', {
				timeout: 30000,
			});
			await expect(memberCard.getByRole('checkbox')).toBeDisabled();
			await reopened.getByRole('button', { name: 'Cancel' }).click();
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
			listUrl = await page.evaluate(
				() => window.modulaAlbumsEditor?.listUrl
			);
			// Albums live in the unified galleries and albums listing.
			expect(new URL(listUrl).search).toContain(
				'post_type=modula-gallery'
			);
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
		await expect(
			notice.getByRole('link', { name: 'Back' })
		).toHaveAttribute('href', listUrl);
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
		await expect(
			page.locator('.modula-takeover__app').first()
		).toHaveAttribute('data-appearance', 'dark', { timeout: 60000 });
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
		await expect(
			page.locator('.modula-takeover__app').first()
		).toHaveAttribute('data-appearance', 'dark', { timeout: 60000 });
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
		const docs = page.getByRole('link', { name: 'Documentation (E2E)' });
		const statusTrigger = page
			.getByTestId('editor-document-status')
			.getByRole('button', { name: 'Status (E2E)' });

		// The gallery editor proves the fixture; the album must read the same strings.
		for (const url of [gallery.editor, album.editor]) {
			await openEditor(page, url, 'light');
			await expect(docs).toBeVisible();
			await expect(docs).toContainText('Help (E2E)');
			await expect(statusTrigger).toBeVisible();
		}
	});

	for (const appearance of APPEARANCES) {
		test(`Editor shell parity: album Sort & order panel matches gallery (${appearance})`, async ({
			page,
		}, testInfo) => {
			const album = catalog.albums?.betaMerge;
			await openEditor(page, gallery.editor, appearance);
			const galleryPanel = await captureSortPanel(page);
			await openEditor(page, album.editor, appearance);
			const albumPanel = await captureSortPanel(page);
			writeCapture(
				testInfo,
				`${mode}-gallery-sort-${appearance}`,
				galleryPanel
			);
			writeCapture(
				testInfo,
				`${mode}-album-sort-${appearance}`,
				albumPanel
			);
			await page.screenshot({
				path: testInfo.outputPath(`album-sort-${appearance}.png`),
			});

			const keys = [
				...Object.keys(SORT_PANEL_REGIONS),
				...Object.keys(REORDER_LIST_REGIONS),
			];
			// Both panels must render every region, or a missing pair would compare as equal.
			for (const key of keys) {
				expect(galleryPanel[key], `gallery ${key}`).toBeTruthy();
				expect(albumPanel[key], `album ${key}`).toBeTruthy();
			}
			const differences = compareShellRegions(
				galleryPanel,
				albumPanel,
				keys,
				{ geometry: SORT_PANEL_COPY_GEOMETRY }
			);
			await testInfo.attach('album-vs-gallery-sort-panel', {
				body: JSON.stringify(differences, null, 2),
				contentType: 'application/json',
			});
			expect(differences).toEqual([]);
		});
	}
}
