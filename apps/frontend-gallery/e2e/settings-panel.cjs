// The gallery editor's settings panel: the rail's "Open <Section> settings"
// buttons switch the section shown in the `complementary` landmark named
// "Settings". "More settings" groups are accordions whose panels are not
// landmarks, so they are reached through the toggle's `aria-controls`.
const { escapeRegExp } = require('./menu-select.cjs');

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The settings panel.
 */
function settingsPanel(page) {
	return page.getByRole('complementary', { name: 'Settings', exact: true });
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string}                          section Rail title, e.g. "Layout".
 * @return {Promise<import('@playwright/test').Locator>} The settings panel.
 */
async function openSettingsSection(page, section) {
	await page
		.getByRole('button', { name: `Open ${section} settings`, exact: true })
		.click();
	return settingsPanel(page);
}

/**
 * Expands a "More settings" accordion unless it is already open.
 *
 * @param {import('@playwright/test').Locator} panel
 * @param {string}                             title Accordion title; a plan badge may follow it.
 * @return {Promise<import('@playwright/test').Locator>} The accordion's panel.
 */
async function openPanelAccordion(panel, title) {
	const toggle = panel.getByRole('button', {
		name: new RegExp(`^${escapeRegExp(title)}(\\s*PRO)?$`),
	});
	if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
		await toggle.click();
	}
	const id = await toggle.getAttribute('aria-controls');
	return panel.locator(`[id="${id}"]`);
}

module.exports = { settingsPanel, openSettingsSection, openPanelAccordion };
