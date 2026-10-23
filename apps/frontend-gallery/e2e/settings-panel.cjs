// The gallery editor's settings panel: the rail's "Open <Section> settings"
// buttons switch the section shown in the `complementary` landmark named
// "Settings". "More settings" groups are accordions whose panels are not
// landmarks, so they are reached through the toggle's `aria-controls`.
// Find rows' controls by role and name through the helpers below: row
// classes differ by row kind (a toggle with an upsell foot is a stacked row).
// Only an unnamed device-tab slider is reached through its row.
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

/**
 * @param {import('@playwright/test').Locator} scope
 * @param {string}                             label Row label; toggles carry it as their name.
 * @return {import('@playwright/test').Locator} The setting's switch.
 */
function settingSwitch(scope, label) {
	return scope.getByRole('switch', { name: label, exact: true });
}

/**
 * A labelled row names its slider. A row with device tabs ("Spacing") names
 * only its device switch, so its slider is found through that row; the
 * switch starts on Desktop. A label must match only one of the two kinds;
 * strict mode fails a locator that matches both.
 *
 * @param {import('@playwright/test').Locator} scope
 * @param {string}                             label Row label or device-switch name.
 * @return {import('@playwright/test').Locator} The setting's slider.
 */
function settingSlider(scope, label) {
	const deviceRowSlider = scope
		.locator('.modula-settings-editor__field-row--device-tabs')
		.filter({
			has: scope.page().getByRole('group', { name: label, exact: true }),
		})
		.getByRole('slider');
	return scope
		.getByRole('slider', { name: label, exact: true })
		.or(deviceRowSlider);
}

/**
 * The first box of a width × height row also takes the row's label
 * ("Custom dimensions Width"), so each box is found by its own label.
 *
 * @param {import('@playwright/test').Locator} scope
 * @param {'Width'|'Height'}                   dimension
 * @return {import('@playwright/test').Locator} The number box.
 */
function dimensionInput(scope, dimension) {
	return scope.getByLabel(dimension, { exact: true });
}

/**
 * @param {import('@playwright/test').Locator} scope The Layout panel.
 * @return {import('@playwright/test').Locator} The desktop Spacing (gutter) slider.
 */
function spacingSlider(scope) {
	return settingSlider(scope, 'Spacing');
}

/**
 * Shows the Layout section, where the Spacing slider is.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<import('@playwright/test').Locator>} The desktop Spacing (gutter) slider.
 */
async function openSpacingSlider(page) {
	return spacingSlider(await openSettingsSection(page, 'Layout'));
}

/**
 * The Motion tab's Hover menu select (Motion ticket 03): its trigger is
 * named "Hover: <choice>". It replaced the Hover effects section.
 */
const MOTION_HOVER_SETTING = 'Hover';

/**
 * Shows the Motion section, whose hub holds the Hover menu.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<import('@playwright/test').Locator>} The panel to look for `MOTION_HOVER_SETTING` in.
 */
async function openMotionHover(page) {
	return openSettingsSection(page, 'Motion');
}

module.exports = {
	settingsPanel,
	openSettingsSection,
	openPanelAccordion,
	MOTION_HOVER_SETTING,
	openMotionHover,
	settingSwitch,
	settingSlider,
	dimensionInput,
	spacingSlider,
	openSpacingSlider,
};
