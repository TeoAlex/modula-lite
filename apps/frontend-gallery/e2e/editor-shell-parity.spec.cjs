const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	SHELL_REGIONS,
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
const APPEARANCES = ['light', 'dark'];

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

			// Product exception: no Bulk edit; album actions use the shared style.
			const toolbar = page.locator('.modula-takeover__canvas-toolbar');
			await expect(
				toolbar.getByRole('button', { name: 'Bulk edit' })
			).toHaveCount(0);
			await expect(
				toolbar.getByRole('button', { name: 'Public result' })
			).toHaveClass(/modula-takeover__canvas-toolbar-action/);

			// Shared Add split with the album menu groups.
			await toolbar
				.getByRole('button', { name: 'Open add members menu' })
				.click();
			const menu = page.getByRole('menu');
			await expect(
				menu.getByRole('menuitem', { name: 'Add galleries' })
			).toBeVisible();
			await expect(
				menu.getByRole('menuitem', { name: 'Add albums' })
			).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(menu).toBeHidden();

			// Flush desktop artboard: no inset around the album canvas body.
			const bodyPadding = await page
				.locator('.modula-takeover__preview-wrap > *')
				.first()
				.evaluate((el) => window.getComputedStyle(el).padding);
			expect(bodyPadding).toBe('0px');
		});
	});
}
