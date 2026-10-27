// Steps shared by the gallery and Albums halves of editor-shell-parity
// (`editor-shell-parity.spec.cjs`, `album-editor-shell-parity.spec.cjs`). Both
// editors render the shared shell, so one opener and one status menu check
// serve both.
const fs = require('fs');
const { expect } = require('./evidence.cjs');
const { takeoverSelector } = require('./editor-shell-regions.cjs');

const APPEARANCE_KEY = 'modula-settings-editor-appearance';
const APPEARANCES = ['light', 'dark'];

/**
 * Open an editor in the given appearance and wait until it is saved and idle.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url        Editor URL.
 * @param {string}                          appearance Stored preference for this context.
 */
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

/**
 * Write a region capture into the test's output folder.
 *
 * @param {import('@playwright/test').TestInfo} testInfo
 * @param {string}                              name     File name without `.json`.
 * @param {Record<string, any>}                 capture
 * @return {string} The written file.
 */
function writeCapture(testInfo, name, capture) {
	const file = testInfo.outputPath(`${name}.json`);
	fs.writeFileSync(file, JSON.stringify(capture, null, 2));
	return file;
}

module.exports = {
	APPEARANCE_KEY,
	APPEARANCES,
	openEditor,
	expectStatusMenuKeyboard,
	writeCapture,
};
