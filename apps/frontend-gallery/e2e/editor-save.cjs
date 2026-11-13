// The editor save (ADR 0059), shared by the gallery editor and the Albums
// editor specs: the top bar's Save button, Cmd/Ctrl+S and the save state.
//
// Neither editor stores anything by itself: a spec that edits and then reads
// the frontend, the database or the REST API, or reloads, saves first with
// `saveEditor`. Leaving with unsaved changes opens the browser's leave
// confirmation. No shared helper answers it: Playwright dismisses an unhandled
// dialog, which cancels the navigation, so a spec that did not expect the
// confirmation fails there. A spec that leaves with unsaved changes on purpose
// answers it with `leaveEditor`.
const { expect } = require('@playwright/test');

const SAVE_STATUS = '.modula-takeover__topbar-save-status';
const SAVE_TIMEOUT = 15000;

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The top bar's save state.
 */
function saveState(page) {
	return page.locator(SAVE_STATUS).first();
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The top bar's Save button.
 */
function saveButton(page) {
	return page
		.getByRole('banner')
		.getByRole('button', { name: 'Save', exact: true });
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The top bar's Retry button, shown after a failed save.
 */
function retryButton(page) {
	return page
		.getByRole('banner')
		.getByRole('button', { name: 'Retry', exact: true });
}

/**
 * Assert the save state (`saved`, `saving`, `unsaved` or `error`).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          status
 * @param {{ timeout?: number }}            [options]
 */
async function expectSaveStatus(page, status, options = {}) {
	await expect(saveState(page)).toHaveAttribute(
		'data-save-status',
		status,
		options
	);
}

/**
 * Assert that nothing is unsaved: the state reads Saved and Save is disabled.
 * For an editor that was just opened, undone back to its saved state or saved
 * by `saveEditor`; it never presses Save.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          [timeout] Milliseconds.
 */
async function expectSaved(page, timeout = 30000) {
	await expectSaveStatus(page, 'saved', { timeout });
	await expect(saveButton(page)).toBeDisabled();
}

/**
 * Start a save without waiting for it: the Save button, or Cmd/Ctrl+S. For a
 * spec that holds or fails the save's requests, or saves during a gesture.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ shortcut?: boolean }}          [options] `shortcut` sends Cmd/Ctrl+S instead of pressing Save.
 */
async function pressSave(page, { shortcut = false } = {}) {
	await expect(saveButton(page)).toBeEnabled();
	if (shortcut) {
		await page.keyboard.press('ControlOrMeta+s');
		return;
	}
	await saveButton(page).click();
}

/**
 * Wait until a started save (or Retry) ends. Saved passes; Error fails the
 * step with the save state's text, which carries the server's message.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ timeout?: number }}            [options]
 */
async function waitForSave(page, { timeout = SAVE_TIMEOUT } = {}) {
	let status = null;
	await expect
		.poll(
			async () => {
				status = await saveState(page).getAttribute('data-save-status');
				return status;
			},
			{ timeout, message: 'the editor save ends in Saved or Error' }
		)
		.toMatch(/^(saved|error)$/);
	if (status === 'error') {
		const text = (await saveState(page).innerText()).trim();
		throw new Error(`The editor save failed: ${text}`);
	}
	await expect(saveButton(page)).toBeDisabled();
}

/**
 * Save the editor and wait until every unsaved change is stored.
 *
 * @param {import('@playwright/test').Page}          page
 * @param {{ shortcut?: boolean, timeout?: number }} [options] `shortcut` sends Cmd/Ctrl+S instead of pressing Save.
 */
async function saveEditor(page, { shortcut = false, timeout } = {}) {
	await pressSave(page, { shortcut });
	await waitForSave(page, { timeout });
}

/**
 * Press Retry after a failed save and wait until the rest is stored.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ timeout?: number }}            [options]
 */
async function retrySave(page, { timeout } = {}) {
	await retryButton(page).click();
	await waitForSave(page, { timeout });
}

/**
 * Leave the editor with unsaved changes on purpose, accepting the leave
 * confirmation. Fails when no confirmation was asked.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url  Where to go.
 */
async function leaveEditor(page, url) {
	let asked = null;
	const accept = async (dialog) => {
		asked = dialog.type();
		await dialog.accept();
	};
	page.on('dialog', accept);
	try {
		await page.goto(url);
	} finally {
		page.off('dialog', accept);
	}
	expect(asked).toBe('beforeunload');
}

/**
 * Listen for settings writes of one gallery; `count()` reads how many were
 * sent so far.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 * @return {{ count: () => number }} Settings writes counter.
 */
function countSettingsWrites(page, galleryId) {
	let writes = 0;
	page.on('request', (request) => {
		if (
			request
				.url()
				.includes(`/modula/v2/gallery/${galleryId}/settings`) &&
			(request.method() === 'PATCH' ||
				request.headers()['x-http-method-override'] === 'PATCH')
		) {
			writes++;
		}
	});
	return { count: () => writes };
}

module.exports = {
	SAVE_STATUS,
	countSettingsWrites,
	expectSaveStatus,
	expectSaved,
	leaveEditor,
	pressSave,
	retryButton,
	retrySave,
	saveButton,
	saveEditor,
	saveState,
	waitForSave,
};
