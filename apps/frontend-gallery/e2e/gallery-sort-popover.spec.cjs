const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	sortButton,
	sortPopover,
	reorderDialog,
	openGalleryReorder,
	reorderTiles,
	reorderTitles,
	moveReorderTile,
	reorderTileArrow,
	reorderTileArrows,
} = require('./gallery-reorder.cjs');
const { openItemEditor } = require('./item-editor.cjs');
const { saveEditor, saveState } = require('./editor-save.cjs');
const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const pro = process.env.MODULA_E2E_MODE === 'pro';
// The popover test chooses no sort mode. The save test puts the order back
// with a second save, so the shared gallery keeps its order for later specs.
const gallery = catalog.galleries.visible;

async function openEditor(page) {
	await page.goto(gallery.editor);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
}

/**
 * Moves the first tile one place forward and saves the order; the dialog
 * closes. The order is an unsaved change (ADR 0059) until the editor save,
 * which stores it.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<string[]>} The order before the move.
 */
async function swapFirstTwoAndSave(page) {
	const itemWrites = [];
	const onRequest = (request) => {
		if (
			request.method() === 'POST' &&
			/\/upload\/(save-merged-items|set-gallery-sorting|apply-sorting-and-order)/.test(
				decodeURIComponent(request.url())
			)
		) {
			itemWrites.push(request.url());
		}
	};
	page.on('request', onRequest);
	const dialog = await openGalleryReorder(page);
	const before = await reorderTitles(dialog);
	await moveReorderTile(dialog, before[0], 'forward');
	await dialog.getByRole('button', { name: 'Save order' }).click();
	await expect(dialog).toBeHidden();
	await expect(saveState(page)).toHaveAttribute(
		'data-save-status',
		'unsaved'
	);
	expect(itemWrites).toEqual([]);
	page.off('request', onRequest);
	await saveEditor(page);
	return before;
}

if (pro) {
	test('Sort opens its toolbar popover and the Reorder dialog (tickets 67, 71)', async ({
		page,
		evidence,
	}) => {
		await openEditor(page);
		const sort = sortButton(page);
		await expect(sort).toHaveAccessibleName(/^Sort\s*· Custom order$/);
		await expect(sort).toHaveAttribute('aria-expanded', 'false');

		await sort.click();
		const popover = sortPopover(page);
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

		const dialog = await openGalleryReorder(page);
		await expect(popover).toBeHidden();
		const tiles = reorderTiles(dialog);
		const count = await tiles.count();
		expect(count).toBeGreaterThan(2);
		await expect(dialog).toContainText(
			`${count} photos · drag a photo to its new place, or use the arrows.`
		);
		const close = dialog.getByRole('button', { name: 'Close reorder' });
		await expect(close).toBeFocused();
		await expect(
			dialog.getByRole('button', { name: 'Cancel' })
		).toBeVisible();
		await expect(
			dialog.getByRole('button', { name: 'Save order' })
		).toBeVisible();
		// The first tile has no backward arrow, the last no forward one.
		const order = await reorderTitles(dialog);
		await expect(
			dialog.getByRole('button', { name: `Move ${order[0]} backward` })
		).toHaveCount(0);
		await expect(
			dialog.getByRole('button', {
				name: `Move ${order[count - 1]} forward`,
			})
		).toHaveCount(0);
		await evidence.capture(page, 'reorder-dialog');

		// The shared gallery's few photos fit in one screen, so the dialog is
		// as tall as its grid: the scroll area neither adds a blank sunken
		// surface under the tiles nor scrolls (ticket 80).
		const reorderScroll = dialog.locator(
			'.modula-takeover__reorder-scroll'
		);
		const overflow = () =>
			reorderScroll.evaluate(
				(scroll) => scroll.scrollHeight - scroll.clientHeight
			);
		await expect
			.poll(() =>
				reorderScroll.evaluate(
					(scroll) =>
						scroll.clientHeight -
						scroll.querySelector('.modula-takeover__reorder-grid')
							.offsetHeight
				)
			)
			.toBeLessThanOrEqual(1);
		expect(await overflow()).toBeLessThanOrEqual(1);
		// With less room than the grid needs, the dialog stops at its max
		// height (100vh - 48px) and the grid scrolls inside it.
		const viewport = page.viewportSize();
		await page.setViewportSize({ width: viewport.width, height: 300 });
		try {
			await expect.poll(overflow).toBeGreaterThan(1);
			expect((await dialog.boundingBox()).height).toBeCloseTo(252, 0);
		} finally {
			await page.setViewportSize(viewport);
		}

		// An arrow with focus shows its pair, as a hover does (ticket 80).
		// The pointer leaves the tiles first: it may rest on one after the
		// popover's click.
		const firstArrows = reorderTileArrows(dialog, order[0]);
		await page.mouse.move(0, 0);
		await expect(firstArrows).toHaveCSS('opacity', '0');
		await reorderTileArrow(dialog, order[0], 'forward').focus();
		await expect(firstArrows).toHaveCSS('opacity', '1');

		// The arrows and a drag change the draft only.
		await moveReorderTile(dialog, order[0], 'forward');
		expect(await reorderTitles(dialog)).toEqual([
			order[1],
			order[0],
			...order.slice(2),
		]);
		const first = tiles.nth(0);
		const third = tiles.nth(2);
		const from = await first.boundingBox();
		const to = await third.boundingBox();
		await page.mouse.move(
			from.x + from.width / 2,
			from.y + from.height / 2
		);
		await page.mouse.down();
		await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
			steps: 12,
		});
		await page.mouse.up();
		expect(await reorderTitles(dialog)).toEqual([
			order[0],
			order[2],
			order[1],
			...order.slice(3),
		]);

		// Cancel drops the draft; focus goes back to Sort.
		await dialog.getByRole('button', { name: 'Cancel' }).click();
		await expect(dialog).toBeHidden();
		await expect(sort).toBeFocused();
		const reopened = await openGalleryReorder(page);
		expect(await reorderTitles(reopened)).toEqual(order);

		// Escape and Close drop it too.
		await moveReorderTile(reopened, order[0], 'forward');
		await page.keyboard.press('Escape');
		await expect(reorderDialog(page)).toBeHidden();
		await expect(sort).toBeFocused();
		expect(await reorderTitles(await openGalleryReorder(page))).toEqual(
			order
		);
		await reorderDialog(page)
			.getByRole('button', { name: 'Close reorder' })
			.click();
		await expect(reorderDialog(page)).toBeHidden();
		await expect(sort).toBeFocused();
	});

	test('Escape in Sort closes the popover, not the mode or panel behind it (ticket 79)', async ({
		page,
	}) => {
		await openEditor(page);
		const sort = sortButton(page);
		const popover = sortPopover(page);
		/**
		 * Opens Sort, presses Escape on its focused radio, and checks that
		 * only the popover closed.
		 */
		const escapeFromSort = async () => {
			await sort.click();
			await expect(
				popover.getByRole('radio', { name: 'Drag and drop reorder' })
			).toBeFocused();
			await page.keyboard.press('Escape');
			await expect(popover).toBeHidden();
			await expect(sort).toBeFocused();
		};

		const toolbar = page.locator('.modula-takeover__canvas-toolbar');
		await toolbar.getByRole('button', { name: 'Select multiple' }).click();
		const done = toolbar.getByRole('button', { name: 'Done selecting' });
		await expect(done).toHaveAttribute('aria-pressed', 'true');
		await escapeFromSort();
		await expect(done).toHaveAttribute('aria-pressed', 'true');
		// A second Escape, now outside the popover, leaves Select multiple.
		await page.keyboard.press('Escape');
		await expect(
			toolbar.getByRole('button', { name: 'Select multiple' })
		).toHaveAttribute('aria-pressed', 'false');

		await openItemEditor(
			page,
			page
				.getByRole('button', {
					name: 'Select image to edit',
					exact: true,
				})
				.first()
		);
		const imagePanel = page.locator('.modula-gallery-item-edit-panel');
		await expect(imagePanel).toBeVisible();
		await escapeFromSort();
		await expect(imagePanel).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(imagePanel).toBeHidden();
	});

	test('Select multiple keeps the canvas toolbar clear of the Add split (ticket 81)', async ({
		page,
		evidence,
	}) => {
		await openEditor(page);
		const toolbar = page.locator('.modula-takeover__canvas-toolbar');
		const row = toolbar.locator('.modula-takeover__canvas-toolbar-row');
		/**
		 * The row's height, its sideways overflow, and the toolbar controls
		 * that cross into the Add split's box.
		 */
		const layout = () =>
			row.evaluate((rowNode) => {
				const add = rowNode
					.querySelector('.modula-takeover__canvas-toolbar-right')
					.getBoundingClientRect();
				const crossing = [
					...rowNode.querySelectorAll(
						'.modula-takeover__canvas-toolbar-left button, .modula-takeover__canvas-toolbar-count'
					),
				].filter((control) => {
					const box = control.getBoundingClientRect();
					return (
						box.right > add.left &&
						box.left < add.right &&
						box.bottom > add.top &&
						box.top < add.bottom
					);
				});
				return {
					height: rowNode.offsetHeight,
					overflow: rowNode.scrollWidth - rowNode.clientWidth,
					crossing: crossing.map((control) =>
						control.textContent.trim()
					),
				};
			});

		await toolbar.getByRole('button', { name: 'Select multiple' }).click();
		await toolbar.getByRole('button', { name: 'Select all' }).click();
		await expect(
			toolbar.getByRole('button', { name: 'Deselect all' })
		).toBeVisible();
		// At 1440px with the settings panel open the row stays one line (the
		// fixture's 9 photos keep the counts to one digit): the Sort mode is
		// cut short on screen, and the button's name keeps all of it.
		expect(await layout()).toEqual({
			height: 60,
			overflow: 0,
			crossing: [],
		});
		await expect(sortButton(page)).toHaveAccessibleName(
			/^Sort\s*· Custom order$/
		);
		await evidence.capture(page, 'select-multiple-toolbar');

		// With no room even for "Sort ⌄", the controls go to a second line
		// rather than under Add.
		const viewport = page.viewportSize();
		await page.setViewportSize({ width: 1200, height: viewport.height });
		try {
			await expect
				.poll(async () => (await layout()).height)
				.toBeGreaterThan(60);
			const narrow = await layout();
			expect(narrow.overflow).toBe(0);
			expect(narrow.crossing).toEqual([]);
		} finally {
			await page.setViewportSize(viewport);
		}
	});

	test('Save order persists the Reorder dialog draft (ticket 71)', async ({
		page,
		evidence,
	}) => {
		// Opening the editor again reloads it from the saved gallery. The
		// page's lazy chunks are checked before the navigation drops them.
		const reopenEditor = async () => {
			await page.waitForLoadState('networkidle');
			await evidence.flush();
			await openEditor(page);
		};
		await openEditor(page);
		const order = await swapFirstTwoAndSave(page);
		const swapped = [order[1], order[0], ...order.slice(2)];
		try {
			await reopenEditor();
			const dialog = await openGalleryReorder(page);
			expect(await reorderTitles(dialog)).toEqual(swapped);
			await dialog.getByRole('button', { name: 'Cancel' }).click();
		} finally {
			// Swapping the first two again restores the saved order.
			await swapFirstTwoAndSave(page);
		}
		await reopenEditor();
		expect(await reorderTitles(await openGalleryReorder(page))).toEqual(
			order
		);
	});
} else {
	test('Lite keeps Sort out of the canvas toolbar', async ({ page }) => {
		await openEditor(page);
		await expect(
			page
				.locator('.modula-takeover__canvas-toolbar')
				.getByRole('button', { name: /^Sort/ })
		).toHaveCount(0);
	});
}
