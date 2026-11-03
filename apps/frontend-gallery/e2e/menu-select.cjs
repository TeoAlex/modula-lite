// Menu selects in the gallery editor (ticket 21): a trigger button named
// "<Setting>: <chosen option>" opens a `menu` named after the setting, whose
// options are `menuitemradio` items. Native `selectOption` does not apply.

/**
 * @param {string} text
 * @return {string} Text with regular-expression characters escaped.
 */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @param {import('@playwright/test').Locator|import('@playwright/test').Page} scope
 * @param {string} setting Setting name, as the trigger starts with it.
 * @return {import('@playwright/test').Locator} The menu select's trigger.
 */
function menuSelect(scope, setting) {
	return scope.getByRole('button', {
		name: new RegExp(`^${escapeRegExp(setting)}: `),
	});
}

/**
 * @param {import('@playwright/test').Locator|import('@playwright/test').Page} scope
 * @param {string}                                                              setting
 * @param {string|RegExp}                                                       option  Option label; a RegExp also matches items with a plan badge.
 * @return {import('@playwright/test').Locator} The option item; the menu must be open.
 */
function menuSelectOption(scope, setting, option) {
	return scope
		.getByRole('menu', { name: setting, exact: true })
		.getByRole('menuitemradio', { name: option, exact: true });
}

/**
 * Opens the menu select and chooses an option by its label.
 *
 * @param {import('@playwright/test').Locator|import('@playwright/test').Page} scope
 * @param {string}                                                              setting
 * @param {string}                                                              option
 */
async function chooseMenuSelectOption(scope, setting, option) {
	await menuSelect(scope, setting).click();
	await menuSelectOption(scope, setting, option).click();
}

/**
 * @param {import('@playwright/test').Locator|import('@playwright/test').Page} scope
 * @param {string}                                                              setting
 * @return {Promise<string>} Label of the chosen option.
 */
async function menuSelectValue(scope, setting) {
	const name = await menuSelect(scope, setting).getAttribute('aria-label');
	return name.slice(setting.length + 2);
}

module.exports = {
	escapeRegExp,
	menuSelect,
	menuSelectOption,
	chooseMenuSelectOption,
	menuSelectValue,
};
