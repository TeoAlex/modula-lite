const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { customGridTile, dragCustomGridTile } = require('./album-editor.cjs');
const { saveButton, saveEditor, saveState } = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

/**
 * Unified Albums editor history: settings + custom-grid layout share one stack
 * with undo/redo, jump (truncates), and clear. History continues across an
 * editor save, with the unsaved-again rule. Restored cells survive reopen.
 */
if (process.env.MODULA_E2E_MODE !== 'pro') {
	test('Lite mode has no album unified editor history journey', async ({
		page,
	}) => {
		await page.goto(catalog.pages.visible);
		await expect(
			page.locator('.modula-gallery-initialized, .modula-items').first()
		).toBeVisible();
	});
} else {
	test('album settings and custom-grid history undo jump clear and reopen', async ({
		page,
		evidence,
	}, testInfo) => {
		const album = catalog.albums?.betaCustomGridMembers;
		expect(album?.id).toBeTruthy();
		expect(album?.editor).toBeTruthy();
		expect(album?.galleryA).toBeTruthy();
		expect(album?.galleryB).toBeTruthy();

		await page.goto(album.editor);
		await expect(
			page.locator('.modula-album-takeover__shell').first()
		).toBeVisible({ timeout: 60000 });
		await expect(page.locator(customGridTile).first()).toBeVisible({
			timeout: 60000,
		});

		// The shared top bar's Undo and Redo (Lite editor-redesign tickets 04
		// and 16 moved them from the status bar).
		const historyButtons = page
			.getByRole('group', { name: 'Undo and redo' })
			.getByRole('button');
		const undoBtn = historyButtons.first();
		const redoBtn = historyButtons.last();
		await expect(undoBtn).toBeDisabled();
		await expect(redoBtn).toBeDisabled();

		const membersBefore = await page.evaluate(async (albumId) => {
			return window.wp.apiFetch({
				path: `/modula/v2/album/${albumId}/members`,
			});
		}, album.id);
		const cellBefore = Object.fromEntries(
			(membersBefore?.members || []).map((row) => [
				String(row.id),
				{
					gridX: row.gridX,
					gridY: row.gridY,
					width: row.width,
					height: row.height,
				},
			])
		);
		expect(cellBefore[String(album.galleryA)]).toEqual({
			gridX: 3,
			gridY: 2,
			width: 1,
			height: 1,
		});
		expect(cellBefore[String(album.galleryB)]).toEqual({
			gridX: 0,
			gridY: 0,
			width: 2,
			height: 2,
		});

		// Settings step: toggle responsive in Layout hub.
		await page
			.getByRole('button', { name: 'Open Layout settings' })
			.click();
		const responsiveToggle = page.getByRole('switch', {
			name: /^Responsive$/,
		});
		await expect(responsiveToggle).toBeVisible({ timeout: 15000 });
		const responsiveBefore = await responsiveToggle.getAttribute(
			'aria-checked'
		);
		await responsiveToggle.click();
		await expect(responsiveToggle).not.toHaveAttribute(
			'aria-checked',
			responsiveBefore
		);
		await expect(undoBtn).toBeEnabled({ timeout: 5000 });

		await undoBtn.click();
		await expect(responsiveToggle).toHaveAttribute(
			'aria-checked',
			responsiveBefore
		);
		await expect(redoBtn).toBeEnabled();
		await redoBtn.click();
		await expect(responsiveToggle).not.toHaveAttribute(
			'aria-checked',
			responsiveBefore
		);

		// Layout step: drag a custom-grid tile.
		const tileA = page
			.locator(customGridTile)
			.filter({
				has: page.locator(`[data-modula-image-id="${album.galleryA}"]`),
			})
			.first();
		const tileFallback = page.locator(customGridTile).nth(1);
		const dragTarget = (await tileA.count()) > 0 ? tileA : tileFallback;
		await dragCustomGridTile(page, dragTarget, 120, 40);

		await expect(undoBtn).toBeEnabled({ timeout: 5000 });
		await expect(undoBtn).toHaveAccessibleName(/^Undo: .*(Move|Resize)/i);
		// A drag keeps the settings open; a press on the tile would open its
		// member panel instead (album-frontend ticket 13).
		await expect(responsiveToggle).toBeVisible();

		// History continues across an editor save (explicit-save ticket 08):
		// undoing past the save point leaves unsaved changes, and redoing back
		// to it reads saved again.
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await saveEditor(page);
		await expect(undoBtn).toBeEnabled();
		await undoBtn.click();
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await expect(saveButton(page)).toBeEnabled();
		await redoBtn.click();
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'saved'
		);
		await expect(saveButton(page)).toBeDisabled();

		// History popover: open, jump to an earlier step, truncate later.
		const historyTrigger = page.locator(
			'.modula-takeover__topbar-history-trigger'
		);
		await historyTrigger.click();
		const popover = page.locator('.modula-takeover__history-popover');
		await expect(popover).toBeVisible();
		// The list starts with "Original settings"; jump to the Responsive step.
		const pastEntry = popover
			.locator('.modula-takeover__history-entry.is-past')
			.filter({ hasText: 'Responsive' });
		await expect(pastEntry).toBeVisible();
		await pastEntry.click();
		await expect(popover).toBeHidden();
		await expect(redoBtn).toBeDisabled();
		await expect(undoBtn).toHaveAccessibleName(/^Undo: Responsive/);
		await expect(responsiveToggle).not.toHaveAttribute(
			'aria-checked',
			responsiveBefore
		);

		// Another settings change: nothing is sent, history stays.
		await responsiveToggle.click();
		await expect(undoBtn).toBeEnabled({ timeout: 5000 });
		await page.waitForTimeout(1500);
		await expect(undoBtn).toBeEnabled();
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);

		// Clear history.
		await historyTrigger.click();
		await expect(popover).toBeVisible();
		await popover.getByRole('button', { name: 'Clear history' }).click();
		const confirm = page.getByRole('dialog', { name: 'Clear history?' });
		await expect(confirm).toBeVisible();
		await confirm.getByRole('button', { name: 'Clear history' }).click();
		await expect(undoBtn).toBeDisabled({ timeout: 5000 });
		await expect(redoBtn).toBeDisabled();
		// Clearing history keeps the unsaved changes; save before leaving.
		await saveEditor(page);

		// Persist a known layout via members PUT, reopen, cells survive.
		await page.evaluate(
			async ({ albumId, galleryA, galleryB, membersDoc }) => {
				const nextMembers = (membersDoc?.members || []).map((row) => {
					if (Number(row.id) === Number(galleryA)) {
						return {
							...row,
							width: 1,
							height: 1,
							gridX: 1,
							gridY: 0,
						};
					}
					if (Number(row.id) === Number(galleryB)) {
						return {
							...row,
							width: 2,
							height: 2,
							gridX: 0,
							gridY: 1,
						};
					}
					return row;
				});
				return window.wp.apiFetch({
					path: `/modula/v2/album/${albumId}/members`,
					method: 'PUT',
					data: { members: nextMembers },
				});
			},
			{
				albumId: album.id,
				galleryA: album.galleryA,
				galleryB: album.galleryB,
				membersDoc: membersBefore,
			}
		);

		await page.goto(album.editor);
		await expect(page.locator(customGridTile).first()).toBeVisible({
			timeout: 60000,
		});

		const membersAfter = await page.evaluate(async (albumId) => {
			return window.wp.apiFetch({
				path: `/modula/v2/album/${albumId}/members`,
			});
		}, album.id);
		const cellAfter = Object.fromEntries(
			(membersAfter?.members || []).map((row) => [
				String(row.id),
				{
					gridX: row.gridX,
					gridY: row.gridY,
					width: row.width,
					height: row.height,
				},
			])
		);
		expect(cellAfter[String(album.galleryA)]).toEqual({
			gridX: 1,
			gridY: 0,
			width: 1,
			height: 1,
		});
		expect(cellAfter[String(album.galleryB)]).toEqual({
			gridX: 0,
			gridY: 1,
			width: 2,
			height: 2,
		});

		await evidence.capture(page, 'album-unified-history-reopen');
		await testInfo.attach('album-unified-history-summary', {
			body: Buffer.from(
				JSON.stringify(
					{
						albumId: album.id,
						responsiveBefore,
						cellBefore,
						cellAfter,
					},
					null,
					2
				),
				'utf8'
			),
			contentType: 'application/json',
		});
	});
}
