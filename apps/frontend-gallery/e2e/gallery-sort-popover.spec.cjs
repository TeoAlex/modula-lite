const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const pro = process.env.MODULA_E2E_MODE === 'pro';
// Read-only: the spec opens the popover and the Reorder view but chooses no
// sort mode, so the shared gallery keeps its order for later specs.
const gallery = catalog.galleries.visible;

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The canvas toolbar.
 */
function toolbar(page) {
	return page.locator('.modula-takeover__canvas-toolbar');
}

async function openEditor(page) {
	await page.goto(gallery.editor);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
}

if (pro) {
	test('Sort opens its toolbar popover and the Reorder view (ticket 67)', async ({
		page,
		evidence,
	}) => {
		await openEditor(page);
		const sort = toolbar(page).getByRole('button', {
			name: /^Sort\s*· Custom order$/,
		});
		await expect(sort).toHaveAttribute('aria-expanded', 'false');

		await sort.click();
		const popover = page.getByRole('dialog', { name: 'Sort and order' });
		await expect(popover).toBeVisible();
		const sortBy = popover.getByRole('radiogroup', { name: 'Sort by' });
		const custom = sortBy.getByRole('radio', {
			name: 'Drag and drop reorder',
		});
		await expect(sortBy.getByRole('radio')).toHaveCount(8);
		await expect(custom).toHaveAttribute('aria-checked', 'true');
		await expect(custom).toBeFocused();
		await expect(
			popover.getByRole('group', {
				name: 'Where to add new images in the gallery list',
			})
		).toBeVisible();
		await evidence.capture(page, 'sort-popover');

		// Arrows move focus only: choosing would re-sort and save.
		await page.keyboard.press('ArrowDown');
		await expect(
			sortBy.getByRole('radio', { name: 'Date created — newest first' })
		).toBeFocused();
		await expect(custom).toHaveAttribute('aria-checked', 'true');
		await page.keyboard.press('Escape');
		await expect(popover).toBeHidden();
		await expect(sort).toBeFocused();

		await sort.click();
		await popover
			.getByRole('button', { name: 'Open drag-and-drop reorder' })
			.click();
		await expect(popover).toBeHidden();
		await expect(sort).toBeFocused();
		await expect(
			page.locator('.modula-gallery-reorder-sidebar')
		).toContainText('Reorder gallery');
		await evidence.capture(page, 'reorder-view');
	});
} else {
	test('Lite keeps Sort out of the canvas toolbar', async ({ page }) => {
		await openEditor(page);
		await expect(
			toolbar(page).getByRole('button', { name: /^Sort/ })
		).toHaveCount(0);
	});
}
