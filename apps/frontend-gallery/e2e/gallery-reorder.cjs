// The gallery editor's Sort popover and Reorder dialog (tickets 67, 71, 80):
// "Sort · <mode> ⌄" in the canvas toolbar opens the popover; its "Open
// drag-and-drop reorder" opens a modal grid with Cancel and Save order.

const { expect } = require('@playwright/test');

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The toolbar's Sort button.
 */
function sortButton(page) {
	return page
		.locator('.modula-takeover__canvas-toolbar')
		.getByRole('button', { name: /^Sort\s*·/ });
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The Sort popover.
 */
function sortPopover(page) {
	return page.getByRole('dialog', { name: 'Sort and order' });
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The Reorder dialog.
 */
function reorderDialog(page) {
	return page.getByRole('dialog', { name: /^Reorder · / });
}

/**
 * Opens the Reorder dialog from the Sort popover and waits for its grid
 * (the gallery's items load with the editor).
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<import('@playwright/test').Locator>} The open dialog.
 */
async function openGalleryReorder(page) {
	await sortButton(page).click();
	await sortPopover(page)
		.getByRole('button', { name: 'Open drag-and-drop reorder' })
		.click();
	const dialog = reorderDialog(page);
	await expect(dialog).toBeVisible();
	await expect(reorderTiles(dialog).first()).toBeVisible();
	return dialog;
}

/**
 * @param {import('@playwright/test').Locator} dialog The Reorder dialog.
 * @return {import('@playwright/test').Locator} Its tiles, in draft order.
 */
function reorderTiles(dialog) {
	return dialog.getByRole('listitem');
}

/**
 * @param {import('@playwright/test').Locator} dialog The Reorder dialog.
 * @return {Promise<string[]>} The tiles' titles (their tooltips), in draft order.
 */
function reorderTitles(dialog) {
	return reorderTiles(dialog).evaluateAll((tiles) =>
		tiles.map((tile) => tile.getAttribute('title'))
	);
}

/**
 * Moves a tile one place with its arrow; the arrows show on hover (ticket
 * 80: a click on a transparent arrow would pass without it).
 *
 * @param {import('@playwright/test').Locator} dialog    The Reorder dialog.
 * @param {string}                             title     The tile's title.
 * @param {'backward'|'forward'}               direction
 */
async function moveReorderTile(dialog, title, direction) {
	await dialog.locator(`li[title="${title}"]`).hover();
	await expect(reorderTileArrows(dialog, title)).toHaveCSS('opacity', '1');
	await reorderTileArrow(dialog, title, direction).click();
}

/**
 * @param {import('@playwright/test').Locator} dialog    The Reorder dialog.
 * @param {string}                             title     The tile's title.
 * @param {'backward'|'forward'}               direction
 * @return {import('@playwright/test').Locator} The tile's arrow that way.
 */
function reorderTileArrow(dialog, title, direction) {
	return dialog.getByRole('button', { name: `Move ${title} ${direction}` });
}

/**
 * @param {import('@playwright/test').Locator} dialog The Reorder dialog.
 * @param {string}                             title  The tile's title.
 * @return {import('@playwright/test').Locator} The tile's pair of arrows,
 *                                              which shows and hides as one.
 */
function reorderTileArrows(dialog, title) {
	return dialog.locator(
		`li[title="${title}"] .modula-takeover__reorder-tile-arrows`
	);
}

module.exports = {
	sortButton,
	sortPopover,
	reorderDialog,
	openGalleryReorder,
	reorderTiles,
	reorderTitles,
	moveReorderTile,
	reorderTileArrow,
	reorderTileArrows,
};
