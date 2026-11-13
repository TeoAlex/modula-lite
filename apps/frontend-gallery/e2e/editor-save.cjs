// The editor save (ADR 0059): the top bar's Save button and its save state.
// Settings are stored only by an editor save; a navigation away (reload, goto,
// the back link) with unsaved changes opens the browser's leave confirmation,
// which Playwright dismisses, so save before leaving. Ticket 10 of the
// explicit-save spec extends this step to every spec that edits in an editor.
const { expect } = require('@playwright/test');

const SAVE_STATUS = '.modula-takeover__topbar-save-status';

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The top bar's save state.
 */
function saveState(page) {
	return page.locator(SAVE_STATUS);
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
 * Press Save and wait until every unsaved change is stored.
 *
 * @param {import('@playwright/test').Page} page
 */
async function saveEditor(page) {
	await expect(saveButton(page)).toBeEnabled();
	await saveButton(page).click();
	await expect(saveState(page)).toHaveAttribute('data-save-status', 'saved', {
		timeout: 15000,
	});
	await expect(saveButton(page)).toBeDisabled();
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
	saveButton,
	saveEditor,
	saveState,
};
