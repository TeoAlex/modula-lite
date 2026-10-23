const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	SHELL_REGIONS,
	captureShellRegions,
	compareShellRegions,
	takeoverSelector,
} = require('./editor-shell-regions.cjs');

// The Albums editor half lives in parked/album-editor-shell-parity.spec.cjs.

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const mode = process.env.MODULA_E2E_MODE;
const gallery = catalog.galleries.visible;
const APPEARANCE_KEY = 'modula-settings-editor-appearance';
const APPEARANCES = ['light', 'dark'];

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
		page.locator(takeoverSelector('canvas-device-pill')).first()
	).toBeVisible({ timeout: 60000 });
	await expect(
		page.locator(takeoverSelector('topbar-save-status')).first()
	).toHaveAttribute('data-save-status', 'saved', { timeout: 30000 });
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
	const trigger = status.getByRole('button', {
		name: `Status: ${expected.label}. Change status`,
	});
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
			'historyTrigger',
			'saveStatus',
			'undoRedo',
			'title',
			'rename',
			'embedTrigger',
			'statusTrigger',
			'rail',
			'railFooter',
			'settingsColumn',
			'panel',
			'panelAccordion',
			'toolbar',
			'deviceSwitch',
			'addSplit',
			'stage',
			'frame',
		]) {
			expect(capture[key], `gallery region ${key}`).toBeTruthy();
		}

		// The header column above the settings panel spans the panel exactly,
		// and the canvas starts under the header's third column.
		const {
			historyColumn,
			settingsColumn,
			canvasColumn,
			stage,
			previewColumn,
			deviceSwitch,
		} = capture;
		expect(
			Math.abs(historyColumn.rect.x - settingsColumn.rect.x)
		).toBeLessThanOrEqual(1);
		expect(
			Math.abs(historyColumn.rect.width - settingsColumn.rect.width)
		).toBeLessThanOrEqual(1);
		expect(
			Math.abs(
				canvasColumn.rect.x -
					(historyColumn.rect.x + historyColumn.rect.width)
			)
		).toBeLessThanOrEqual(1);

		// No status bar, and the rail footer holds only the appearance menu.
		await expect(page.locator(takeoverSelector('status-bar'))).toHaveCount(
			0
		);
		const railFooter = page.locator(
			takeoverSelector('sidebar-rail-footer')
		);
		await expect(railFooter.getByRole('link')).toHaveCount(0);
		await expect(railFooter.getByRole('button')).toHaveCount(1);

		// The stage is the canvas's dark background in both appearances, and
		// the device pill floats 20px above its foot, centred on the preview.
		expect(stage.style.backgroundColor).toBe('rgb(28, 27, 25)');
		expect(
			Math.abs(
				deviceSwitch.rect.x +
					deviceSwitch.rect.width / 2 -
					(previewColumn.rect.x + previewColumn.rect.width / 2)
			)
		).toBeLessThanOrEqual(1);
		expect(
			Math.abs(
				previewColumn.rect.y +
					previewColumn.rect.height -
					(deviceSwitch.rect.y + deviceSwitch.rect.height) -
					20
			)
		).toBeLessThanOrEqual(1);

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

	// The link reads "Back" (maintainer's decision); its name keeps the target.
	const back = page.getByRole('link', { name: 'Back to Galleries' });
	await expect(back).toHaveText('Back');
	expect(new URL(await back.getAttribute('href')).search).toContain(
		'post_type=modula-gallery'
	);

	await expectEmbedRows(page);
	await expectStatusMenuKeyboard(page, {
		status: 'publish',
		label: 'Published',
	});
});

test('Editor shell parity: the device pill switches the preview viewport', async ({
	page,
}) => {
	await openEditor(page, gallery.editor, 'light');
	const pill = page.getByRole('group', { name: 'Preview on' });
	const card = page.locator(takeoverSelector('preview-card')).first();
	const wrap = page.locator(takeoverSelector('preview-wrap')).first();
	const viewports = [
		{ name: 'Tablet preview', modifier: /preview-wrap--tablet/ },
		{ name: 'Mobile preview', modifier: /preview-wrap--mobile/ },
		{ name: 'Desktop preview', modifier: null },
	];

	await expect(
		pill.getByRole('button', { name: 'Desktop preview' })
	).toHaveAttribute('aria-pressed', 'true');
	for (const viewport of viewports) {
		const button = pill.getByRole('button', { name: viewport.name });
		await button.click();
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		await expect(pill.locator('button[aria-pressed="true"]')).toHaveCount(
			1
		);
		if (viewport.modifier) {
			await expect(wrap).toHaveClass(viewport.modifier);
		} else {
			await expect(wrap).not.toHaveClass(/preview-wrap--(tablet|mobile)/);
		}
		// The frontend gallery still renders inside the frame, on the stage:
		// no paper behind it on any device.
		await expect(wrap.locator('.modula-gallery').first()).toBeVisible();
		await expect(card).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		await expect(
			wrap.locator('.modula-gallery-takeover__live-preview')
		).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	}
});

test('Editor shell parity: Add opens the Add media dialog', async ({
	page,
}) => {
	await openEditor(page, gallery.editor, 'light');
	const add = page.getByRole('button', { name: 'Add', exact: true });
	const libraryPage = page.waitForResponse(
		(response) =>
			response.url().includes('/wp/v2/media') &&
			response.url().includes('per_page=40') &&
			response.request().method() === 'GET'
	);
	await add.click();

	const dialog = page.getByRole('dialog', { name: 'Add images and videos' });
	await expect(dialog).toBeVisible();
	await expect(
		dialog.getByRole('tab', { name: 'Media library' })
	).toHaveAttribute('aria-selected', 'true');
	// One bounded REST page of images, not the WordPress media frame.
	expect((await libraryPage).ok()).toBe(true);
	await expect(page.locator('.media-modal:visible')).toHaveCount(0);
	await expect(
		dialog.getByRole('searchbox', { name: 'Search media' })
	).toBeVisible();
	await expect(dialog.getByRole('combobox', { name: 'Date' })).toBeVisible();
	// Folders has not launched, so the dialog has no folder filter (ticket 19).
	await expect(dialog.getByRole('combobox', { name: 'Folder' })).toHaveCount(
		0
	);
	await expect(
		dialog.getByRole('button', { name: 'Add images', exact: true })
	).toBeDisabled();

	// Focus starts on Close; Shift+Tab past the first control (the selected
	// tab) wraps to the dialog's last control instead of leaving it.
	await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
	for (let i = 0; i < 3; i++) {
		await page.keyboard.press('Shift+Tab');
		expect(
			await dialog.evaluate((node) =>
				node.contains(node.ownerDocument.activeElement)
			)
		).toBe(true);
	}

	const videoTab = dialog.getByRole('tab', { name: /Video link/ });
	await videoTab.click();
	if (mode !== 'pro') {
		await expect(videoTab).toContainText('PRO');
		await expect(
			dialog.getByRole('link', { name: 'See plans' })
		).toBeVisible();
	}

	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(add).toBeFocused();
});

/**
 * Embed popover: Shortcode and PHP rows copy the gallery's codes.
 *
 * @param {import('@playwright/test').Page} page
 */
async function expectEmbedRows(page) {
	const readClipboard = () =>
		page.evaluate(() => window.navigator.clipboard.readText());
	const embed = page.getByRole('button', { name: 'Embed', exact: true });
	await embed.click();
	const dialog = page.getByRole('dialog', { name: 'Embed this gallery' });
	await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();

	await dialog
		.getByRole('button', { name: 'Copy gallery shortcode' })
		.click();
	await expect(dialog.getByRole('status').first()).toHaveText('Copied');
	expect(await readClipboard()).toBe(`[modula id="${gallery.id}"]`);
	await dialog.getByRole('button', { name: 'Copy PHP code' }).click();
	expect(await readClipboard()).toBe(
		`<?php echo do_shortcode( '[modula id="${gallery.id}"]' ); ?>`
	);

	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(embed).toBeFocused();
}

test('Editor shell parity: gallery rename saves on Enter and blur, Escape cancels', async ({
	page,
}) => {
	await openEditor(page, gallery.editor, 'light');
	const saveState = page.locator(takeoverSelector('topbar-save-status'));
	const heading = page.getByRole('banner').getByRole('heading', { level: 1 });
	const rename = page.getByRole('button', { name: 'Rename gallery' });
	const input = page.getByRole('textbox', { name: 'Gallery title' });
	const original = (await heading.textContent()).trim();
	const renamed = `${original} (renamed)`;
	const titleWrite = () =>
		page.waitForResponse(
			(response) =>
				response.url().includes(`modula-gallery/${gallery.id}`) &&
				response.request().method() !== 'GET' &&
				response.ok(),
			{ timeout: 15000 }
		);

	await rename.click();
	await expect(input).toBeFocused();
	await expect(input).toHaveValue(original);
	await input.fill('Discarded title');
	await page.keyboard.press('Escape');
	await expect(heading).toHaveText(original);
	await expect(rename).toBeFocused();

	await rename.click();
	await input.fill(renamed);
	const renameSaved = titleWrite();
	await page.keyboard.press('Enter');
	await expect(heading).toHaveText(renamed);
	await expect(rename).toBeFocused();
	await renameSaved;
	await expect(saveState).toHaveAttribute('data-save-status', 'saved');
	await page.reload();
	await expect(heading).toHaveText(renamed, { timeout: 60000 });

	// Blur saves too; this also restores the fixture's title.
	await rename.click();
	await input.fill(original);
	const restoreSaved = titleWrite();
	await page.getByRole('link', { name: 'Back to Galleries' }).focus();
	await expect(heading).toHaveText(original);
	await restoreSaved;
	await expect(saveState).toHaveAttribute('data-save-status', 'saved');
	await page.reload();
	await expect(heading).toHaveText(original, { timeout: 60000 });
});
