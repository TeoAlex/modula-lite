// The gallery editor preview (ticket 51): a click on a tile only selects it
// and shows its toolbar ("Selected item"); the toolbar's first button
// ("Edit image", "Edit video", "Edit shortcode", "Edit content block") opens
// the item's panel.

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The selected tile's toolbar.
 */
function selectedItemToolbar(page) {
	return page.getByRole('toolbar', { name: 'Selected item', exact: true });
}

/**
 * Selects a tile, then opens its panel from the toolbar.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} selectButton The tile's select button ("Select image to edit", …).
 * @param {Object}                             [clickOptions] Passed to the select click, e.g. a `position` clear of overlapping tiles.
 */
async function openItemEditor(page, selectButton, clickOptions) {
	await selectButton.click(clickOptions);
	await selectedItemToolbar(page)
		.getByRole('button', { name: /^Edit / })
		.click();
}

module.exports = { openItemEditor, selectedItemToolbar };
