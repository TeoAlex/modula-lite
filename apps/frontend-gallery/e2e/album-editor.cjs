// Steps shared by the Albums editor specs.
const { expect } = require('./evidence.cjs');
const { takeoverSelector } = require('./editor-shell-regions.cjs');
const { expectSaved } = require('./editor-save.cjs');

/**
 * Open a new Beta album as a site owner does: the Content header's New album
 * (its plus is an icon, not part of the name; content-page ticket 06), then
 * "Try the new editor" in the editor choice (ADR 0054: only an album that
 * stores `_modula_beta` opens the Albums editor). The album is an auto-draft
 * owned by the run's administrator, so run cleanup removes it if a test does not.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<number>} The new album's ID, with the Albums editor open.
 */
async function openNewBetaAlbum(page) {
	await page.goto('/wp-admin/edit.php?post_type=modula-gallery');
	// An empty listing repeats New album under its message; the header's comes first.
	await page
		.getByRole('button', { name: 'New album', exact: true })
		.first()
		.click();
	await page
		.getByRole('dialog', { name: 'The editor, rebuilt from scratch' })
		.getByRole('button', { name: 'Try the new editor' })
		.click();
	await expect(page.locator(takeoverSelector('shell')).first()).toBeVisible({
		timeout: 60000,
	});
	const albumId = Number(await page.locator('#post_ID').inputValue());
	expect(albumId).toBeGreaterThan(0);
	return albumId;
}

/** A Custom grid tile on the canvas, which is the visitor's (album-frontend ticket 13). */
const customGridTile =
	'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)';

/**
 * Drag a Custom grid tile by an offset. It grabs below the kind label, which
 * covers a 1×1 tile's centre; a press there opens the member panel instead.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} tile
 * @param {number}                             dx   Pixels right.
 * @param {number}                             dy   Pixels down.
 */
async function dragCustomGridTile(page, tile, dx, dy) {
	await expect(tile).toBeVisible();
	const box = await tile.boundingBox();
	expect(box).toBeTruthy();
	const grabX = box.x + box.width / 2;
	const grabY = box.y + box.height * 0.8;
	await page.mouse.move(grabX, grabY);
	await page.mouse.down();
	await page.mouse.move(grabX + dx, grabY + dy, { steps: 12 });
	await page.mouse.up();
}

module.exports = {
	openNewBetaAlbum,
	// Kept for the album specs that import it from here.
	expectSaved,
	customGridTile,
	dragCustomGridTile,
};
