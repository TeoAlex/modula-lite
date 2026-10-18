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
