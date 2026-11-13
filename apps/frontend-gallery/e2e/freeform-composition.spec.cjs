const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');
const {
	chooseMenuSelectOption,
	menuSelect,
	menuSelectOption,
} = require('./menu-select.cjs');
const {
	openSettingsSection,
	openSpacingSlider,
} = require('./settings-panel.cjs');
const { openItemEditor, selectedItemToolbar } = require('./item-editor.cjs');
const {
	countSettingsWrites,
	saveButton,
	saveEditor,
	saveState,
} = require('./editor-save.cjs');
const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
// Custom Grid/Freeform rewrites settings and rows, so it owns a dedicated gallery
// and page; the shared `visible` gallery stays Masonry for later specs.
const gallery = catalog.galleries.freeform;

async function settings(page, settingsPatch) {
	return page.evaluate(
		async ({ id, patch }) =>
			window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/settings`,
				method: 'PATCH',
				data: patch,
			}),
		{ id: gallery.id, patch: settingsPatch }
	);
}
async function openEditor(page) {
	await page.goto(gallery.editor);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
}
/**
 * Opens the gallery type menu and checks the Freeform option. Lite lists it
 * under "Needs PRO": choosable, but choosing it opens the upsell.
 *
 * @param {import('@playwright/test').Page} page
 * @param {boolean}                         available Pro can choose Freeform.
 */
async function expectFreeformOption(page, available) {
	await menuSelect(page, 'Type').click();
	const option = menuSelectOption(page, 'Type', /^Freeform/);
	await expect(option).toBeEnabled();
	await expect(option).toHaveAccessibleName(
		available ? 'Freeform' : /^Freeform\s*PRO$/
	);
	await page.keyboard.press('Escape');
}
async function readSettings(page) {
	return page.evaluate(
		async (id) =>
			window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/settings` }),
		gallery.id
	);
}
async function catalogRows(page, items) {
	return page.evaluate(
		async ({ id, rows }) => {
			if (rows) {
				await window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/upload/save-merged-items`,
					method: 'POST',
					data: { items: rows },
				});
			}
			return window.wp
				.apiFetch({
					path: `/modula/v2/gallery/${id}/images`,
				})
				.catch((error) => {
					throw new Error(JSON.stringify(error));
				});
		},
		{ id: gallery.id, rows: items }
	);
}

// Hold only transport acknowledgement: the owned WordPress write still completes normally.
async function holdNextSave(page, endpoint = 'settings') {
	const url = `**/modula/v2/gallery/${gallery.id}/${endpoint}*`;
	let releaseResponse;
	let receiveResponse;
	let finishResponse;
	const released = new Promise((resolve) => {
		releaseResponse = resolve;
	});
	const received = new Promise((resolve) => {
		receiveResponse = resolve;
	});
	const finished = new Promise((resolve) => {
		finishResponse = resolve;
	});
	let held = false;
	const handler = async (route) => {
		if (route.request().method() === 'GET' || held) {
			await route.continue();
			return;
		}
		held = true;
		let failure;
		try {
			const response = await route.fetch();
			expect(response.ok()).toBe(true);
			receiveResponse();
			await released;
			await route.fulfill({ response });
		} catch (error) {
			failure = error;
			receiveResponse(error);
		} finally {
			finishResponse(failure);
		}
	};
	await page.route(url, handler);
	return {
		get received() {
			return received.then((error) => {
				if (error) {
					throw error;
				}
			});
		},
		release: async () => {
			releaseResponse();
			const error = await finished;
			if (error) {
				throw error;
			}
		},
		close: async () => {
			releaseResponse();
			try {
				const error = held ? await finished : null;
				if (error) {
					throw error;
				}
			} finally {
				await page.unroute(url, handler);
			}
		},
	};
}

test('Gallery save state keeps a Custom grid move and settings unsaved until Save and recovers a failed Save with Retry', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	await settings(page, {
		general: { type: 'custom-grid', width: '100%', shuffle: false },
		responsive: { enableResponsive: false },
		layout: { columns: 12, gutter: 10 },
	});
	const rows = (await catalogRows(page)).slice(0, 3).map((row, i) => ({
		...row,
		width: 3,
		height: 4,
		gridX: i * 4,
		gridY: 0,
	}));
	await catalogRows(page, rows);
	await page.reload();
	const gutter = await openSpacingSlider(page);
	const indicator = saveState(page);
	const tiles = page.locator(
		'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)'
	);
	await expect(tiles).toHaveCount(3);
	const settingsWrites = countSettingsWrites(page, gallery.id);
	let heldItems;
	let heldSave;
	try {
		await gutter.fill('12');
		await gutter.press('Tab');
		await expect(indicator).toHaveText('Unsaved changes');
		await gutter.fill('24');
		await gutter.press('Tab');
		// A Custom grid move is an unsaved change too (explicit-save 03):
		// nothing is sent until Save, which stores items, then settings.
		heldItems = await holdNextSave(page, 'upload/save-merged-items');
		const beforeItems = await rects(tiles);
		await holdDrag(page, tiles.first(), 70, 0);
		await page.mouse.up();
		await expect
			.poll(async () => (await rects(tiles))[0].x)
			.toBeGreaterThan(beforeItems[0].x);
		await expect(indicator).toHaveText('Unsaved changes');
		expect(settingsWrites.count()).toBe(0);
		expect((await readSettings(page)).layout.gutter).toBe(10);
		heldSave = await holdNextSave(page);
		await saveButton(page).click();
		await heldItems.received;
		await expect(indicator).toHaveText('Saving…');
		await expect(saveButton(page)).toBeDisabled();
		expect(settingsWrites.count()).toBe(0);
		await heldItems.release();
		await heldSave.received;
		await expect(indicator).toHaveText('Saving…');
		await heldSave.release();
		await expect(indicator).toHaveAttribute('data-save-status', 'saved');
		expect(settingsWrites.count()).toBe(1);
		expect((await readSettings(page)).layout.gutter).toBe(24);
		const latest = await rects(tiles);
		await page.reload();
		await expect.poll(() => rects(tiles)).toEqual(latest);
		await openSettingsSection(page, 'Layout');
		const failureUrl = `**/modula/v2/gallery/${gallery.id}/settings*`;
		const failure = 'E2E: save unavailable; your edits are retained.';
		let failed = false;
		const rejectOnce = async (route) => {
			if (route.request().method() === 'GET' || failed) {
				await route.continue();
				return;
			}
			failed = true;
			await route.fulfill({
				status: 503,
				contentType: 'application/json',
				body: JSON.stringify({
					code: 'e2e_save_unavailable',
					message: failure,
					data: { status: 503 },
				}),
			});
		};
		await page.route(failureUrl, rejectOnce);
		const retry = page
			.getByRole('banner')
			.getByRole('button', { name: 'Retry', exact: true });
		try {
			await gutter.fill('36');
			await gutter.press('Tab');
			await saveButton(page).click();
			await expect(indicator).toHaveText(failure);
			await expect(retry).toBeVisible();
		} finally {
			await page.unroute(failureUrl, rejectOnce);
		}
		await expect(gutter).toHaveValue('36');
		await holdDrag(page, tiles.last(), 70, 0);
		await page.mouse.up();
		// A move after the failure sends nothing and keeps the failure shown.
		await expect(indicator).toHaveText(failure);
		// The drag only selects the tile (ticket 51); the settings panel stays.
		await openSettingsSection(page, 'Layout');
		await gutter.fill('48');
		await gutter.press('Tab');
		await expect(indicator).toHaveText(failure);
		expect((await readSettings(page)).layout.gutter).toBe(24);
		// Retry sends the settings as they are now, from the failed part on;
		// the move (items, saved before settings) waits for the next Save.
		await retry.click();
		await expect(indicator).toHaveAttribute('data-save-status', 'unsaved');
		await expect(retry).toBeHidden();
		expect((await readSettings(page)).layout.gutter).toBe(48);
		await saveEditor(page);
		const recovered = await rects(tiles);
		await evidence.capture(page, 'save-status-recovered-current-document');
		await page.reload();
		await expect.poll(() => rects(tiles)).toEqual(recovered);
		await openSettingsSection(page, 'Layout');
		await expect(gutter).toHaveValue('48');
	} finally {
		await heldItems?.close();
		await heldSave?.close();
	}
});

async function prepareThreeTileFreeform(page) {
	const rows = (await catalogRows(page)).slice(0, 3);
	await settings(page, {
		general: { type: 'grid', width: '100%', shuffle: false },
		freeform: { placements: [] },
	});
	await catalogRows(page, rows);
	const placements = rows.map((row, i) => ({
		id: row.freeformId || `${row.id}:0`,
		x: i * 8,
		y: 0,
		w: 6,
		h: 4,
		z: i,
	}));
	await settings(page, {
		general: { type: 'freeform' },
		layout: { gutter: 10 },
		freeform: { placements },
	});
	await page.reload();
	return placements;
}

test('Freeform Save acknowledgement preserves an active resize and the latest composition', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		return;
	}
	const placements = await prepareThreeTileFreeform(page);
	const surface = page.locator('.modula-freeform');
	const tiles = surface.locator('[data-modula-freeform-item]');
	await expect(tiles).toHaveCount(3);
	const settingsWrites = countSettingsWrites(page, gallery.id);
	const held = await holdNextSave(page);
	try {
		await holdDrag(page, tiles.last(), -50, 70);
		await page.mouse.up();
		// A move is an unsaved change: nothing is sent until Save.
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await page.waitForTimeout(1500);
		expect(settingsWrites.count()).toBe(0);
		expect((await readSettings(page)).freeform.placements).toEqual(
			placements
		);
		await page.keyboard.press('ControlOrMeta+s');
		await held.received;
		const afterA = await rects(tiles);
		const handle = await selectedTileHandle(page, tiles.first(), 'se');
		await handle.scrollIntoViewIfNeeded();
		const box = await handle.boundingBox();
		const anchor = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		await page.mouse.move(anchor.x, anchor.y);
		await page.mouse.down();
		await page.mouse.move(anchor.x + 60, anchor.y + 90, { steps: 6 });
		const live = await rects(tiles);
		const guide = page.locator('[data-modula-grid-guide]');
		await expect(guide).toBeVisible();
		await evidence.capture(page, 'freeform-resize-during-save');
		await held.release();
		await expect(guide).toBeVisible();
		await expect.poll(() => rects(tiles)).toEqual(live);
		await page.mouse.move(anchor.x + 105, anchor.y + 120, { steps: 6 });
		let completed = await rects(tiles);
		expect(completed[0].w).toBeGreaterThan(live[0].w);
		await page.mouse.up();
		// The resize made during the save stays unsaved; the save stored A only.
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		expect((await readSettings(page)).freeform.placements[0]).toEqual(
			placements[0]
		);
		await saveEditor(page);
		const pitch = ((await surface.boundingBox()).width + 10) / 24;
		const savedResize = (await readSettings(page)).freeform.placements[0];
		expect({ w: savedResize.w, h: savedResize.h }).toEqual({
			w: 6 + Math.round(105 / pitch),
			h: 4 + Math.round(120 / pitch),
		});
		await page.getByRole('button', { name: /^Undo: Resize tile/ }).click();
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'unsaved'
		);
		await expect.poll(() => rects(tiles)).toEqual(afterA);
		await expect(
			page.getByRole('button', { name: /^Undo: Move tile/ })
		).toBeEnabled();
		await page.getByRole('button', { name: /^Redo: Resize tile/ }).click();
		await expect.poll(() => rects(tiles)).toEqual(completed);
		// Back at the saved state: nothing to save.
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'saved'
		);
		await expect(saveButton(page)).toBeDisabled();
		const dragAck = await holdNextSave(page);
		try {
			await holdDrag(page, tiles.nth(1), 0, 65);
			await page.mouse.up();
			await saveButton(page).click();
			await dragAck.received;
			// The save of B is held; another move completes and C stays live across its acknowledgement.
			await holdDrag(page, tiles.first(), 0, 65);
			await page.mouse.up();
			await holdDrag(page, tiles.last(), -50, 65);
			const liveDrag = await rects(tiles);
			await expect(guide).toBeVisible();
			await dragAck.release();
			await expect(guide).toBeVisible();
			await expect.poll(() => rects(tiles)).toEqual(liveDrag);
			await page.mouse.up();
			completed = await rects(tiles);
			await expect(saveState(page)).toHaveAttribute(
				'data-save-status',
				'unsaved'
			);
			await saveEditor(page);
		} finally {
			await dragAck.close();
		}
		await holdDrag(page, tiles.first(), 0, 65);
		await expect(saveState(page)).toHaveAttribute(
			'data-save-status',
			'saved'
		);
		await page.keyboard.press('Escape');
		await page.mouse.up();
		await expect.poll(() => rects(tiles)).toEqual(completed);
		await expect(guide).toHaveCount(0);
		const saved = await readSettings(page);
		await page.reload();
		await expect.poll(() => rects(tiles)).toEqual(completed);
		const visitor = await evidence.anonymous();
		try {
			const publicPage = await visitor.newPage();
			await publicPage.goto(catalog.pages.freeform);
			await assertDevicePaint(
				publicPage.locator(`#modula-${gallery.id} .modula-freeform`),
				saved.freeform.placements,
				'desktop'
			);
			await evidence.capture(publicPage, 'freeform-save-latest-visitor');
		} finally {
			await evidence.closeVisitor(visitor);
		}
	} finally {
		await held.close();
	}
});

// Native start/movement; terminal ordering below is deliberately controlled.
async function beginReleaseGesture(page, target, dx, dy) {
	await target.scrollIntoViewIfNeeded();
	await target.evaluate((node) => {
		node.addEventListener(
			'pointerdown',
			(event) => {
				node.dataset.e2ePointerId = String(event.pointerId);
			},
			{ once: true }
		);
	});
	const box = await target.boundingBox();
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	const pointerId = Number(await target.getAttribute('data-e2e-pointer-id'));
	await target.evaluate((node) =>
		node.removeAttribute('data-e2e-pointer-id')
	);
	await page.mouse.move(x + dx, y + dy);
	return { pointerId, clientX: x + dx, clientY: y + dy };
}

async function terminalEvents(page, pointer, types) {
	await page.evaluate(
		({ pointer, types }) => {
			for (const type of types) {
				window.dispatchEvent(
					new PointerEvent(type, { ...pointer, bubbles: true })
				);
			}
		},
		{ pointer, types }
	);
}

test('Freeform prompt release survives capture loss exactly once through history and persistence', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		return;
	}
	const placements = await prepareThreeTileFreeform(page);
	const surface = page.locator('.modula-freeform');
	const tiles = surface.locator('[data-modula-freeform-item]');
	await expect(tiles).toHaveCount(3);
	const indicator = page.locator('.modula-takeover__topbar-save-status');
	const guide = page.locator('[data-modula-grid-guide]');
	await expect(indicator).toHaveAttribute('data-save-status', 'saved');
	const held = await holdNextSave(page);
	let completed;
	try {
		const releases = [
			{ handle: null, lossFirst: true },
			{ handle: null, lossFirst: false },
			{ handle: 'se', lossFirst: true },
			{ handle: 'se', lossFirst: false },
		];
		for (const [index, release] of releases.entries()) {
			const before = await rects(tiles);
			const pitch = ((await surface.boundingBox()).width + 10) / 24;
			const target = release.handle
				? await selectedTileHandle(page, tiles.first(), release.handle)
				: tiles.first();
			const pointer = await beginReleaseGesture(
				page,
				target,
				pitch * 2,
				pitch * 2
			);
			const live = await rects(tiles);
			expect(live[0]).not.toEqual(before[0]);
			expect(live.slice(1)).toEqual(before.slice(1));
			const otherPointer = {
				...pointer,
				pointerId: pointer.pointerId + 1,
			};
			await target.evaluate((node, pointer) => {
				node.dispatchEvent(
					new PointerEvent('pointerdown', {
						...pointer,
						button: 0,
						bubbles: true,
					})
				);
			}, otherPointer);
			await terminalEvents(page, otherPointer, [
				'pointermove',
				'pointercancel',
				'pointerup',
				'lostpointercapture',
			]);
			await expect(guide).toBeVisible();
			await expect.poll(() => rects(tiles)).toEqual(live);
			if (release.lossFirst) {
				await terminalEvents(page, pointer, ['lostpointercapture']);
				await expect(guide).toBeVisible();
			}
			if (index === 0) {
				await expect(indicator).toHaveAttribute(
					'data-save-status',
					'saved'
				);
				expect((await readSettings(page)).freeform.placements).toEqual(
					placements
				);
			}
			if (index === 2) {
				// Acknowledging A must preserve completed B and the provisional resize C.
				await held.release();
				await expect(guide).toBeVisible();
				await expect.poll(() => rects(tiles)).toEqual(live);
			}
			await terminalEvents(page, pointer, [
				'pointerup',
				'lostpointercapture',
				'pointerup',
				'pointercancel',
			]);
			await page.mouse.up();
			await expect.poll(() => rects(tiles)).toEqual(live);
			await expect(guide).toHaveCount(0);
			if (index === 0) {
				await expect(indicator).toHaveText('Unsaved changes', {
					timeout: 350,
				});
			}
			const label = release.handle ? 'Resize tile' : 'Move tile';
			await page
				.getByRole('button', { name: new RegExp(`^Undo: ${label}`) })
				.click();
			await expect.poll(() => rects(tiles)).toEqual(before);
			if (index === 0) {
				await expect(
					page.getByRole('button', { name: 'Undo', exact: true })
				).toBeDisabled();
			}
			await page
				.getByRole('button', { name: new RegExp(`^Redo: ${label}`) })
				.click();
			await expect.poll(() => rects(tiles)).toEqual(live);
			completed = live;
			if (index === 0) {
				// Save the first release; its acknowledgement lands during a later gesture.
				await page.keyboard.press('ControlOrMeta+s');
				await held.received;
				await expect(indicator).toHaveText('Saving…');
			}
		}
		// The releases after the first save are unsaved changes until the next one.
		await expect(indicator).toHaveAttribute('data-save-status', 'unsaved');
		await saveEditor(page);
		const saved = await readSettings(page);
		expect(saved.freeform.placements[0]).toEqual({
			...placements[0],
			x: 4,
			y: 4,
			w: 10,
			h: 8,
		});
		expect(saved.freeform.placements.slice(1)).toEqual(placements.slice(1));
		for (const cancellation of ['Escape', 'pointercancel', 'blur']) {
			const pointer = await beginReleaseGesture(
				page,
				tiles.first(),
				0,
				65
			);
			await terminalEvents(page, pointer, ['lostpointercapture']);
			await expect(guide).toBeVisible();
			switch (cancellation) {
				case 'Escape':
					await page.keyboard.press('Escape');
					break;
				case 'pointercancel':
					await terminalEvents(page, pointer, ['pointercancel']);
					break;
				case 'blur':
					await page.evaluate(() =>
						window.dispatchEvent(new Event('blur'))
					);
					break;
				default:
					throw new Error(`Unknown cancellation: ${cancellation}`);
			}
			await terminalEvents(page, pointer, [
				'pointerup',
				'lostpointercapture',
			]);
			await page.mouse.up();
			await expect(guide).toHaveCount(0);
			await expect.poll(() => rects(tiles)).toEqual(completed);
			await expect(indicator).toHaveAttribute(
				'data-save-status',
				'saved'
			);
		}
		await page.getByRole('button', { name: /^Undo: Resize tile/ }).click();
		expect((await rects(tiles))[0].w).toBeLessThan(completed[0].w);
		await page.getByRole('button', { name: /^Redo: Resize tile/ }).click();
		await expect.poll(() => rects(tiles)).toEqual(completed);
		await expect(indicator).toHaveAttribute('data-save-status', 'saved');
		await tiles.last().click();
		await expect(
			tiles
				.last()
				.locator('.modula-gallery-preview-item-admin__select-hit')
		).toHaveAttribute('aria-pressed', 'true');
		await evidence.capture(page, 'freeform-safe-release-completed');
		await page.reload();
		await expect.poll(() => rects(tiles)).toEqual(completed);
		expect((await readSettings(page)).freeform.placements).toEqual(
			saved.freeform.placements
		);
		const visitor = await evidence.anonymous();
		try {
			const publicPage = await visitor.newPage();
			await publicPage.goto(catalog.pages.freeform);
			await assertDevicePaint(
				publicPage.locator(`#modula-${gallery.id} .modula-freeform`),
				saved.freeform.placements,
				'desktop'
			);
			await evidence.capture(publicPage, 'freeform-safe-release-visitor');
		} finally {
			await evidence.closeVisitor(visitor);
		}
	} finally {
		await page.mouse.up();
		await held.close();
	}
});

test('Freeform lifecycle preserves surviving duplicate geometry across catalog changes and reopen', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		return;
	}
	const original = await catalogRows(page);
	// Earlier tests may leave pinned identities; copying one would duplicate an occurrence.
	original.forEach((row) => delete row.freeformId);
	await settings(page, {
		general: { type: 'grid', shuffle: false },
		freeform: { placements: [] },
	});
	await catalogRows(page, [original[0], { ...original[0] }, original[1]]);
	await page.reload();
	await chooseMenuSelectOption(page, 'Type', 'Freeform');
	await saveEditor(page);
	expect((await readSettings(page)).freeform.placements).toHaveLength(3);
	const firstSession = (await readSettings(page)).freeform.placements;
	await page
		.locator('[data-modula-freeform-item]')
		.first()
		.locator('.modula-gallery-preview-item-admin__select-hit')
		.click();
	// Removal is immediate and one history step (tickets 10 and 12).
	await selectedItemToolbar(page)
		.getByRole('button', { name: 'Remove from gallery', exact: true })
		.click();
	await expect(page.locator('[data-modula-freeform-item]')).toHaveCount(2);
	// The removal and the pruned placements wait for Save (explicit-save 04).
	expect(await catalogRows(page)).toHaveLength(3);
	await saveEditor(page);
	expect(await catalogRows(page)).toHaveLength(2);
	expect((await readSettings(page)).freeform.placements).toEqual(
		firstSession.slice(1)
	);
	// The pruned placement adds no settings step of its own.
	await expect(page.getByRole('button', { name: /^Undo:/ })).toHaveAttribute(
		'aria-label',
		'Undo: Remove image'
	);
	await settings(page, {
		general: { type: 'grid' },
		freeform: { placements: [] },
	});
	await catalogRows(page, [original[0], { ...original[0] }, original[1]]);
	await page.reload();
	const placements = [
		{ id: `${original[0].id}:0`, x: 1, y: 12, w: 7, h: 4, z: 4 },
		{ id: `${original[0].id}:1`, x: 5, y: 3, w: 9, h: 6, z: 7 },
		{ id: `${original[1].id}:0`, x: 0, y: 10, w: 8, h: 6, z: 2 },
	];
	await settings(page, {
		general: { type: 'freeform', shuffle: false },
		layout: { gutter: 10 },
		responsive: { enableResponsive: false },
		freeform: { placements },
	});
	const pinned = await catalogRows(page);
	expect(pinned.map((row) => row.freeformId)).toEqual(
		placements.map((p) => p.id)
	);
	await settings(page, {
		general: { type: 'custom-grid' },
		captions: { titleColor: '#123456' },
	});
	await catalogRows(page, [pinned[1], pinned[2], original[2]]);
	await settings(page, { general: { type: 'freeform' } });
	const saved = await readSettings(page);
	expect(saved.freeform.placements.slice(0, 2)).toEqual(placements.slice(1));
	expect(saved.freeform.placements[2]).toMatchObject({
		id: `${original[2].id}:0`,
		x: 0,
		y: 16,
		w: 8,
		z: 8,
	});
	await page.reload();
	await assertDevicePaint(
		page.locator('.modula-freeform'),
		saved.freeform.placements,
		'desktop'
	);
	await evidence.capture(page, 'freeform-lifecycle-reopened');
	const lifecycle = wordpress('freeform-lifecycle', {
		MODULA_E2E_GALLERY: String(gallery.id),
	});
	expect(lifecycle.duplicate).toEqual(saved.freeform.placements);
	expect(lifecycle.original).toEqual(saved.freeform.placements);
	expect(lifecycle.preset).toEqual(saved.freeform.placements);
	expect(lifecycle.classicType).toBe('custom-grid');
	expect(lifecycle.classic).toEqual(saved.freeform.placements);
	expect(lifecycle.reconverted).toEqual(saved.freeform.placements);
	// The duplicate's reset arrangement takes the preset's slots too (ADR 0051).
	expect(lifecycle.freshPreset).toEqual(saved.freeform.placements);
	expect(lifecycle.sourceFabricated).toEqual({
		status: 'rejected',
		recommendation: false,
		unchanged: true,
	});
	expect(lifecycle.sourceSynced).toHaveLength(2);
	expect(lifecycle.sourceSynced[0]).toEqual(lifecycle.sourceInitial);
	expect(lifecycle.sourceSynced[1]).toMatchObject({
		x: 0,
		y: 16,
		w: 8,
		z: 7,
	});
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(catalog.pages.freeform);
		await assertDevicePaint(
			publicPage.locator(`#modula-${gallery.id} .modula-freeform`),
			saved.freeform.placements,
			'desktop'
		);
		await evidence.capture(publicPage, 'freeform-lifecycle-visitor');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('A Freeform gallery whose stored placements need reconciling opens with nothing unsaved (explicit-save 03)', async ({
	page,
}) => {
	await openEditor(page);
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		return;
	}
	// Rows without occurrence ids and no placements: the editor derives both.
	const rows = (await catalogRows(page)).slice(0, 3).map((row) => {
		const next = { ...row };
		delete next.freeformId;
		return next;
	});
	await catalogRows(page, rows);
	await settings(page, {
		general: { type: 'freeform', width: '100%', shuffle: false },
		responsive: { enableResponsive: false },
		freeform: { placements: [] },
	});
	await page.reload();
	await expect(page.locator('[data-modula-freeform-item]')).toHaveCount(3);
	const itemsWrites = [];
	page.on('request', (request) => {
		if (
			request.method() === 'POST' &&
			request.url().includes('/upload/save-merged-items')
		) {
			itemsWrites.push(request.url());
		}
	});
	const settingsWrites = countSettingsWrites(page, gallery.id);
	// Past the former autosave delays.
	await page.waitForTimeout(1500);
	await expect(saveState(page)).toHaveAttribute('data-save-status', 'saved');
	await expect(saveButton(page)).toBeDisabled();
	expect(settingsWrites.count()).toBe(0);
	expect(itemsWrites).toEqual([]);
	expect((await readSettings(page)).freeform.placements).toEqual([]);
	// Nothing unsaved: reloading asks nothing.
	let leaveAsked = false;
	page.on('dialog', async (dialog) => {
		leaveAsked = true;
		await dialog.dismiss();
	});
	await page.reload();
	await expect(page.locator('[data-modula-freeform-item]')).toHaveCount(3);
	expect(leaveAsked).toBe(false);
});

test('Freeform availability restores composition after a controlled Pro off and on cycle', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		return;
	}
	const rows = await catalogRows(page);
	const fallbackRows = await catalogRows(page, [
		rows[0],
		{ ...rows[0] },
		rows[1],
	]);
	const placements = fallbackRows.map((row, i) => ({
		id: row.freeformId || `${row.id}:0`,
		x: i * 3,
		y: i * 2,
		w: 8,
		h: 6,
		z: 4 - i,
	}));
	await settings(page, {
		general: { type: 'freeform', shuffle: false },
		layout: { gutter: 10 },
		responsive: { enableResponsive: false },
		freeform: { placements },
	});
	await page.reload();
	await assertDevicePaint(
		page.locator('.modula-freeform'),
		placements,
		'desktop'
	);
	const snapshot = () =>
		wordpress('freeform-snapshot', {
			MODULA_E2E_GALLERY: String(gallery.id),
		});
	const before = snapshot();
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		wordpress('mode', { MODULA_E2E_MODE: 'lite' });
		await page.reload();
		await expect(
			page.locator('.modula-masonry-react .modula-item')
		).toHaveCount(placements.length);
		await expect(page.locator('[data-freeform-resize]')).toHaveCount(0);
		await expectFreeformOption(page, false);
		await publicPage.goto(catalog.pages.freeform);
		await expect(
			publicPage.locator(
				`#modula-${gallery.id} .modula-masonry-react .modula-item`
			)
		).toHaveCount(placements.length);
		await expect(publicPage.locator('.modula-freeform')).toHaveCount(0);
		await evidence.capture(publicPage, 'freeform-pro-off-lite-fallback');
		await publicPage.goto(catalog.pages.privateAccess);
		await expect(
			publicPage.locator(`#modula-${catalog.galleries.privateAccess.id}`)
		).toHaveCount(0);
		expect(snapshot()).toEqual(before);
		await settings(page, { general: { width: '98%' } });
		const offSaved = await readSettings(page);
		expect(offSaved.general.width).toBe('98%');
		expect(offSaved.general.type).toBe('freeform');
		expect(offSaved.freeform.placements).toEqual(placements);
	} finally {
		wordpress('mode', { MODULA_E2E_MODE: 'pro' });
		await evidence.closeVisitor(visitor);
	}
	await page.reload();
	await assertDevicePaint(
		page.locator('.modula-freeform'),
		placements,
		'desktop'
	);
	const restoredVisitor = await evidence.anonymous();
	try {
		const publicPage = await restoredVisitor.newPage();
		await publicPage.goto(catalog.pages.freeform);
		await assertDevicePaint(
			publicPage.locator(`#modula-${gallery.id} .modula-freeform`),
			placements,
			'desktop'
		);
		await evidence.capture(publicPage, 'freeform-pro-reactivated-visitor');
	} finally {
		await evidence.closeVisitor(restoredVisitor);
	}
});
// Freeform resize handles live on the selected tile's frame only, so select the tile first.
// The default press point stays near the top-left corner, clear of overlapping tiles.
async function selectedTileHandle(
	page,
	tile,
	handle,
	position = { x: 12, y: 12 }
) {
	const select = tile.locator(
		'.modula-gallery-preview-item-admin__select-hit'
	);
	if ((await select.getAttribute('aria-pressed')) !== 'true') {
		await select.click({ position });
	}
	await expect(select).toHaveAttribute('aria-pressed', 'true');
	return page.locator(
		`.modula-freeform-selection [data-freeform-resize="${handle}"]`
	);
}
// The selected tile's canvas toolbar repeats the stacking steps; this is the panel's box.
function stackingCard(page) {
	return page.locator('.modula-gallery-item-edit-panel__card', {
		has: page.getByRole('heading', { name: 'Stacking', exact: true }),
	});
}
async function rects(tiles) {
	return tiles.evaluateAll((nodes) =>
		nodes.map((node) => {
			const r = node.getBoundingClientRect();
			const origin = node
				.closest('.react-grid-layout, .modula-freeform')
				.getBoundingClientRect();
			return {
				x: Math.round(r.x - origin.x),
				y: Math.round(r.y - origin.y),
				w: Math.round(r.width),
				h: Math.round(r.height),
			};
		})
	);
}
async function holdDrag(page, tile, dx, dy) {
	await tile.scrollIntoViewIfNeeded();
	const box = await tile.boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(
		box.x + box.width / 2 + dx,
		box.y + box.height / 2 + dy,
		{ steps: 8 }
	);
}

// Observe actual paint and bounds, using the authored fixture as the expectation.
async function assertDevicePaint(surface, placements, device) {
	const width = Math.floor(
		await surface.evaluate((node) => node.getBoundingClientRect().width)
	);
	const pitch = (width + 10) / 24;
	let mobileTop = 0;
	const expected = placements.map((p) => {
		if (device === 'mobile') {
			const height = (width * p.h) / p.w;
			const rectangle = {
				x: 0,
				y: Math.round(mobileTop),
				w: width,
				h: Math.round(height),
			};
			mobileTop += height + 10;
			return rectangle;
		}
		return {
			x: Math.round(p.x * pitch),
			y: Math.round(p.y * pitch),
			w: Math.round(p.w * pitch - 10),
			h: Math.round(p.h * pitch - 10),
		};
	});
	const tiles = surface.locator('[data-modula-freeform-item]');
	await expect.poll(() => rects(tiles)).toEqual(expected);
	expect(
		await tiles.evaluateAll((nodes) =>
			nodes.map((n) => n.dataset.modulaFreeformItem)
		)
	).toEqual(placements.map((p) => p.id));
	const extent =
		device === 'mobile'
			? mobileTop - 10
			: Math.max(...placements.map((p) => p.y + p.h)) * pitch - 10;
	await expect
		.poll(() =>
			surface.evaluate((node) => node.getBoundingClientRect().height)
		)
		.toBeCloseTo(extent, 1);
	expect(
		await surface.evaluate((node) => node.scrollWidth <= node.clientWidth)
	).toBe(true);
	return width;
}

test('Custom Grid guides follow held gestures, cancellation and grouped Undo', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	await settings(page, {
		general: { type: 'custom-grid', width: '100%', shuffle: false },
		responsive: { enableResponsive: false },
		layout: { columns: 12, gutter: 8 },
	});
	const fixtureRows = await page.evaluate(
		async (id) =>
			window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/images` }),
		catalog.galleries.farOffscreen.id
	);
	// Explicit cells keep legacy position normalization out of gesture history.
	await catalogRows(
		page,
		fixtureRows.map((row, index) => ({
			...row,
			width: 4,
			height: 3,
			gridX: (index % 3) * 4,
			gridY: Math.floor(index / 3) * 3,
		}))
	);
	await page.reload();
	const tiles = page.locator(
		'.modula-custom-grid__rgl .react-grid-item:not(.react-grid-placeholder)'
	);
	await expect(tiles).toHaveCount(6);
	await page.setViewportSize({ width: 1440, height: 500 });
	const guide = page.locator('[data-modula-grid-guide]');
	await expect(guide).toHaveCount(0);
	const before = await rects(tiles);
	await holdDrag(page, tiles.last(), -80, -40);
	await expect(guide).toBeVisible();
	expect(
		await tiles.last().evaluate((node) => {
			for (
				let parent = node.parentElement;
				parent;
				parent = parent.parentElement
			) {
				if (parent.scrollTop > 0) {
					return true;
				}
			}
			return false;
		})
	).toBe(true);
	const outline = await guide.locator('div').nth(1).boundingBox();
	const grid = await page
		.locator('.modula-custom-grid__rgl .react-grid-layout')
		.boundingBox();
	expect(outline.x).toBeGreaterThanOrEqual(grid.x - 1);
	expect(outline.x + outline.width).toBeLessThanOrEqual(
		grid.x + grid.width + 1
	);
	const pitch = (grid.width + 8) / 12;
	expect((outline.x - grid.x) / pitch).toBeCloseTo(
		Math.round((outline.x - grid.x) / pitch),
		1
	);
	await evidence.capture(page, 'custom-grid-held-drag');
	await page.keyboard.press('Escape');
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
	await expect.poll(() => rects(tiles)).toEqual(before);
	await page.setViewportSize({ width: 1440, height: 900 });
	await holdDrag(page, tiles.first(), 0, 160);
	await expect(guide).toBeVisible();
	const proposed = await guide
		.locator('div')
		.nth(1)
		.evaluate((node) => {
			const r = node.getBoundingClientRect();
			const origin = node
				.closest('.modula-custom-grid__rgl')
				.getBoundingClientRect();
			return {
				x: Math.round(r.x - origin.x),
				y: Math.round(r.y - origin.y),
				w: Math.round(r.width),
				h: Math.round(r.height),
			};
		});
	await page.mouse.up();
	await expect.poll(async () => (await rects(tiles))[0]).toEqual(proposed);
	// An empty-row drop compacts back to the original position without history.
	await expect.poll(() => rects(tiles)).toEqual(before);
	const indicator = page.locator('.modula-takeover__topbar-save-status');
	await expect(indicator).toHaveAttribute('data-save-status', 'saved');
	const originalRows = await catalogRows(page);
	await holdDrag(page, tiles.first(), before[1].x - before[0].x, 0);
	await expect(guide).toBeVisible();
	await terminalEvents(page, { pointerId: 1 }, ['lostpointercapture']);
	await expect(guide).toBeVisible();
	expect(await catalogRows(page)).toEqual(originalRows);
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
	await expect.poll(() => rects(tiles)).not.toEqual(before);
	const moved = await rects(tiles);
	await terminalEvents(page, { pointerId: 1 }, [
		'lostpointercapture',
		'pointerup',
	]);
	await page.mouse.up();
	await expect.poll(() => rects(tiles)).toEqual(moved);
	await page.getByRole('button', { name: /^Undo: Move tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(before);
	await expect(
		page.getByRole('button', { name: 'Undo', exact: true })
	).toBeDisabled();
	await page.getByRole('button', { name: /^Redo: Move tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(moved);
	const handle = tiles.first().locator('.react-resizable-handle-se');
	const box = await handle.boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + 80, box.y + 80, { steps: 8 });
	await expect(guide).toBeVisible();
	await expect(guide.locator('[data-modula-grid-span]')).toHaveText(
		/^\d+ × \d+$/
	);
	await terminalEvents(page, { pointerId: 1 }, ['lostpointercapture']);
	await expect(guide).toBeVisible();
	await evidence.capture(page, 'custom-grid-held-resize');
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
	await expect.poll(() => rects(tiles)).not.toEqual(moved);
	const resized = await rects(tiles);
	await terminalEvents(page, { pointerId: 1 }, [
		'pointerup',
		'lostpointercapture',
	]);
	await page.mouse.up();
	await page.getByRole('button', { name: /^Undo: Resize tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(moved);
	await page.getByRole('button', { name: /^Undo: Move tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(before);
	await expect(
		page.getByRole('button', { name: 'Undo', exact: true })
	).toBeDisabled();
	await page.getByRole('button', { name: /^Redo: Move tile/ }).click();
	await page.getByRole('button', { name: /^Redo: Resize tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(resized);
	// The moves and resizes are unsaved changes until the editor save.
	await expect(indicator).toHaveAttribute('data-save-status', 'unsaved');
	expect(await catalogRows(page)).toEqual(originalRows);
	await saveEditor(page);
	const savedRows = await catalogRows(page);
	for (const cancellation of ['pointercancel', 'blur']) {
		await holdDrag(page, tiles.first(), 80, 0);
		await expect(guide).toBeVisible();
		await terminalEvents(page, { pointerId: 1 }, ['lostpointercapture']);
		await expect(guide).toBeVisible();
		await page.evaluate(
			(type) => window.dispatchEvent(new Event(type)),
			cancellation
		);
		await page.mouse.up();
		await expect(guide).toHaveCount(0);
		await expect.poll(() => rects(tiles)).toEqual(resized);
		expect(await catalogRows(page)).toEqual(savedRows);
		await expect(indicator).toHaveAttribute('data-save-status', 'saved');
	}
	await page.reload();
	await expect.poll(() => rects(tiles)).toEqual(resized);
	expect(await catalogRows(page)).toEqual(savedRows);
	await evidence.capture(page, 'custom-grid-safe-release-reopened');
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(catalog.pages.freeform);
		const surface = publicPage.locator(
			`#modula-${gallery.id} .modula-custom-grid`
		);
		const publicTiles = surface.locator('.modula-item-tiled');
		await expect(publicTiles).toHaveCount(savedRows.length);
		const width = (await surface.boundingBox()).width;
		const pitch = (width + 8) / 12;
		const rowPitch = Math.round(pitch - 8) + 8;
		const painted = await publicTiles.evaluateAll((nodes) =>
			nodes.map((node) => {
				const r = node.getBoundingClientRect();
				const origin = node.parentElement.getBoundingClientRect();
				return {
					x: r.x - origin.x,
					y: r.y - origin.y,
					w: r.width,
					h: r.height,
				};
			})
		);
		for (const [index, row] of savedRows.entries()) {
			expect(painted[index].x).toBeCloseTo(Number(row.gridX) * pitch, 1);
			expect(painted[index].y).toBeCloseTo(
				Number(row.gridY) * rowPitch,
				1
			);
			expect(painted[index].w).toBeCloseTo(
				Number(row.width) * pitch - 8,
				1
			);
			expect(painted[index].h).toBeCloseTo(
				Number(row.height) * rowPitch - 8,
				1
			);
		}
		await expect(
			publicPage.locator('[data-modula-grid-guide]')
		).toHaveCount(0);
		await evidence.capture(publicPage, 'custom-grid-safe-release-visitor');
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('Pro Freeform composes a mixed catalog, saves, reopens and paints the same desktop geometry', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	const pro = process.env.MODULA_E2E_MODE === 'pro';
	await expectFreeformOption(page, pro);
	if (!pro) {
		return;
	}
	const rowsBefore = await page.evaluate(
		async ({ id, videoId }) => {
			const rows = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/images`,
			});
			// Earlier tests may leave pinned identities; copying one would duplicate an occurrence.
			rows.forEach((row) => delete row.freeformId);
			const videos = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${videoId}/images`,
			});
			const video = videos.find(
				(row) =>
					row.video_template || String(row.id).startsWith('video_')
			);
			const mixed = [
				rows[0],
				{ ...rows[0] },
				video,
				{
					itemKind: 'content_block',
					embeddedId: 'freeform-block',
					title: 'Freeform content',
					blockBodyHtml: '<p>Fixed tile content</p>',
				},
				{
					itemKind: 'shortcode',
					embeddedId: 'freeform-shortcode',
					shortcodeRaw: '[caption]Freeform shortcode[/caption]',
				},
				rows[1],
			];
			await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/upload/save-merged-items`,
				method: 'POST',
				data: { items: mixed },
			});
			return mixed;
		},
		{ id: gallery.id, videoId: catalog.galleries.videoSlider.id }
	);
	await settings(page, {
		general: { type: 'grid', shuffle: false },
		layout: { gutter: 10 },
		lightbox: { lightbox: 'fancybox' },
		freeform: { placements: [] },
	});
	await page.reload();
	await chooseMenuSelectOption(page, 'Type', 'Freeform');
	const tiles = page.locator('[data-modula-freeform-item]');
	await expect(tiles).toHaveCount(6);
	const surface = page.locator('.modula-freeform');
	await expect(
		surface.getByText('Freeform content', { exact: true })
	).toBeVisible();
	await expect(
		surface.getByText('Freeform shortcode', { exact: true })
	).toBeVisible();
	// The type and its first composition are stored by Save.
	expect((await readSettings(page)).general.type).toBe('grid');
	await saveEditor(page);
	const chosen = await readSettings(page);
	expect({
		type: chosen.general.type,
		count: chosen.freeform.placements.length,
	}).toEqual({ type: 'freeform', count: 6 });
	const before = await rects(tiles);
	expect(before[0].x).toBeLessThan(before[1].x);
	expect(before[1].x).toBeLessThan(before[2].x);
	const settingsWrites = countSettingsWrites(page, gallery.id);
	await holdDrag(page, tiles.nth(1), before[0].x - before[1].x + 30, 50);
	expect(settingsWrites.count()).toBe(0);
	const during = await rects(tiles);
	expect(during[1].x).toBeLessThan(before[1].x);
	expect(during.filter((_, i) => i !== 1)).toEqual(
		before.filter((_, i) => i !== 1)
	);
	await page.mouse.up();
	await page.getByRole('button', { name: /^Undo: Move tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(before);
	await page.getByRole('button', { name: /^Redo: Move tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(during);
	await holdDrag(page, tiles.nth(1), 50, 50);
	await page.keyboard.press('Escape');
	await page.mouse.up();
	await expect.poll(() => rects(tiles)).toEqual(during);
	// The overlapping duplicate covers the first tile's south-east corner.
	const handle = await selectedTileHandle(page, tiles.first(), 'ne');
	const handleBox = await handle.boundingBox();
	await page.mouse.move(
		handleBox.x + handleBox.width / 2,
		handleBox.y + handleBox.height / 2
	);
	await page.mouse.down();
	await page.mouse.move(handleBox.x + 75, handleBox.y - 75, { steps: 6 });
	await page.mouse.up();
	const resized = await rects(tiles);
	const extentBefore = await surface.evaluate(
		(node) => node.getBoundingClientRect().height
	);
	await holdDrag(page, tiles.last(), 0, 200);
	await page.mouse.up();
	await expect
		.poll(() =>
			surface.evaluate((node) => node.getBoundingClientRect().height)
		)
		.toBeGreaterThan(extentBefore + 150);
	await page.getByRole('button', { name: /^Undo: Move tile/ }).click();
	await expect
		.poll(() =>
			surface.evaluate((node) => node.getBoundingClientRect().height)
		)
		.toBe(extentBefore);
	await expect.poll(() => rects(tiles)).toEqual(resized);
	expect(resized[0].w).toBeGreaterThan(during[0].w);
	expect(resized.slice(1)).toEqual(during.slice(1));
	const editorPitch =
		((await surface.evaluate(
			(node) => node.getBoundingClientRect().width
		)) +
			10) /
		24;
	const expectedCells = resized.map((r) => ({
		x: Math.round(r.x / editorPitch),
		y: Math.round(r.y / editorPitch),
		w: Math.round((r.w + 10) / editorPitch),
		h: Math.round((r.h + 10) / editorPitch),
	}));
	// Moves and resizes send nothing until Save.
	expect(settingsWrites.count()).toBe(0);
	await saveEditor(page);
	expect(settingsWrites.count()).toBe(1);
	const saved = await readSettings(page);
	expect(
		saved.freeform.placements.map(({ x, y, w, h }) => ({ x, y, w, h }))
	).toEqual(expectedCells);
	expect(saved.freeform.placements).toHaveLength(6);
	expect(new Set(saved.freeform.placements.map((p) => p.id)).size).toBe(6);
	const imageRows = await page.evaluate(
		async (id) =>
			window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/images` }),
		gallery.id
	);
	expect(imageRows.filter((row) => row.id === rowsBefore[0].id)).toHaveLength(
		2
	);
	expect(imageRows[0].gridX).toBe(rowsBefore[0].gridX);
	await page.reload();
	await expect(tiles).toHaveCount(6);
	await expect.poll(() => rects(tiles)).toEqual(resized);
	await evidence.capture(page, 'freeform-editor-reopened');
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(catalog.pages.freeform);
		const publicSurface = publicPage.locator(
			`#modula-${gallery.id} .modula-freeform`
		);
		const publicTiles = publicSurface.locator(
			'[data-modula-freeform-item]'
		);
		await expect(publicTiles).toHaveCount(6);
		await expect(
			publicSurface.getByText('Freeform content', { exact: true })
		).toBeVisible();
		await expect(
			publicSurface.getByText('Freeform shortcode', { exact: true })
		).toBeVisible();
		await expect(
			publicPage.locator(
				'[data-modula-grid-guide], [data-freeform-resize]'
			)
		).toHaveCount(0);
		const styles = await publicTiles.evaluateAll((nodes) =>
			nodes.map((node) => ({
				id: node.dataset.modulaFreeformItem,
				left: parseFloat(node.style.left),
				top: parseFloat(node.style.top),
				width: parseFloat(node.style.width),
				height: parseFloat(node.style.height),
				z: Number(node.style.zIndex),
			}))
		);
		const width = await publicSurface.evaluate(
			(node) => node.getBoundingClientRect().width
		);
		const pitch = (width + 10) / 24;
		styles.forEach((tile, i) => {
			const p = saved.freeform.placements[i];
			expect(tile.id).toBe(p.id);
			expect(tile.left).toBeCloseTo(p.x * pitch, 1);
			expect(tile.top).toBeCloseTo(p.y * pitch, 1);
			expect(tile.width).toBeCloseTo(p.w * pitch - 10, 1);
			expect(tile.height).toBeCloseTo(p.h * pitch - 10, 1);
			expect(tile.z).toBe(p.z + 1);
		});
		await evidence.capture(publicPage, 'freeform-desktop-visitor');
		await publicTiles.nth(1).locator('a.modula-item-link').click();
		const lightbox = publicPage.locator('.modula-fancybox-container');
		await expect(lightbox).toBeVisible();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected')
		).toHaveAttribute('index', '1');
		await evidence.capture(publicPage, 'freeform-duplicate-lightbox');
		await publicPage.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('Freeform stacking, helper and automatic device output preserve the authored composition', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		await settings(page, { general: { type: 'custom-grid' } });
		await page.reload();
		await expectFreeformOption(page, false);
		return;
	}
	const ids = await page.evaluate(
		async ({ id, videoId }) => {
			const rows = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/images`,
			});
			// Earlier tests may leave pinned identities; copying one would duplicate an occurrence.
			rows.forEach((row) => delete row.freeformId);
			const videos = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${videoId}/images`,
			});
			const video = videos.find(
				(row) =>
					row.video_template || String(row.id).startsWith('video_')
			);
			const mixed = [
				rows[0],
				{ ...rows[0] },
				video,
				{
					id: 'freeform-block',
					embeddedId: 'freeform-block',
					itemKind: 'content_block',
					title: 'Freeform content',
					blockBodyHtml: '<p>Fixed tile content</p>',
				},
				{
					id: 'freeform-shortcode',
					embeddedId: 'freeform-shortcode',
					itemKind: 'shortcode',
					shortcodeRaw: '[caption]Freeform shortcode[/caption]',
				},
				rows[1],
			];
			await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/upload/save-merged-items`,
				method: 'POST',
				data: { items: mixed },
			});
			const stored = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/images`,
			});
			const counts = new Map();
			return stored.map((row) => {
				const key = String(row.embeddedId || row.id);
				const ordinal = counts.get(key) || 0;
				counts.set(key, ordinal + 1);
				// Prior lifecycle journeys can leave surviving occurrences with higher ordinals.
				return row.freeformId || `${key}:${ordinal}`;
			});
		},
		{ id: gallery.id, videoId: catalog.galleries.videoSlider.id }
	);
	const placements = [
		{ x: 0, y: 0, w: 8, h: 6 },
		{ x: 1, y: 1, w: 8, h: 6 },
		{ x: 16, y: 0, w: 8, h: 4 },
		{ x: 0, y: 7, w: 8, h: 8 },
		{ x: 8, y: 7, w: 8, h: 6 },
		{ x: 16, y: 7, w: 8, h: 6 },
	].map((p, i) => ({ ...p, id: ids[i], z: i }));
	await settings(page, {
		general: { type: 'freeform', shuffle: false },
		layout: { gutter: 10 },
		lightbox: { lightbox: 'fancybox' },
		freeform: { placements },
	});
	await page.reload();
	const surface = page.locator('.modula-freeform');
	const tiles = surface.locator('[data-modula-freeform-item]');
	await expect(tiles).toHaveCount(6);
	const before = await rects(tiles);
	await openItemEditor(
		page,
		tiles
			.first()
			.getByRole('button', { name: 'Select image to edit', exact: true }),
		{ position: { x: 30, y: 10 } }
	);
	await stackingCard(page)
		.getByRole('button', { name: 'Move forward', exact: true })
		.click();
	await expect
		.poll(() =>
			tiles.evaluateAll((nodes) =>
				nodes.map((n) => Number(n.style.zIndex))
			)
		)
		.toEqual([2, 1, 3, 4, 5, 6]);
	await page.getByRole('button', { name: /^Undo: Change stacking/ }).click();
	await expect
		.poll(() =>
			tiles.evaluateAll((nodes) =>
				nodes.map((n) => Number(n.style.zIndex))
			)
		)
		.toEqual([1, 2, 3, 4, 5, 6]);
	await page.getByRole('button', { name: /^Redo: Change stacking/ }).click();
	await stackingCard(page)
		.getByRole('button', { name: 'Bring to front', exact: true })
		.click();
	await stackingCard(page)
		.getByRole('button', { name: 'Move backward', exact: true })
		.click();
	await page.getByRole('button', { name: /^Undo: Change stacking/ }).click();
	await stackingCard(page)
		.getByRole('button', { name: 'Send to back', exact: true })
		.click();
	await page.getByRole('button', { name: /^Undo: Change stacking/ }).click();
	await expect
		.poll(() =>
			tiles.evaluateAll((nodes) =>
				nodes.map((n) => Number(n.style.zIndex))
			)
		)
		.toEqual([6, 1, 2, 3, 4, 5]);
	await expect.poll(() => rects(tiles)).toEqual(before);
	await saveEditor(page);
	expect(
		(await readSettings(page)).freeform.placements.map((p) => p.z)
	).toEqual([5, 0, 1, 2, 3, 4]);
	await page.setViewportSize({ width: 1440, height: 500 });
	await holdDrag(page, tiles.last(), -100, -50);
	const guide = page.locator('[data-modula-grid-guide]');
	await expect(guide).toBeVisible();
	await expect(guide.locator('[data-modula-grid-span]')).toHaveText('8 × 6');

	const outline = await guide.locator('div').nth(1).boundingBox();
	const moving = await tiles.last().boundingBox();
	for (const coordinate of ['x', 'y', 'width', 'height']) {
		expect(outline[coordinate]).toBeCloseTo(moving[coordinate], 0);
	}
	expect(
		await guide.evaluate((node) => getComputedStyle(node).pointerEvents)
	).toBe('none');
	await evidence.capture(page, 'freeform-held-guide-scrolled');
	await page.keyboard.press('Escape');
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
	await expect.poll(() => rects(tiles)).toEqual(before);
	const resize = await selectedTileHandle(page, tiles.last(), 'nw');
	const handle = await resize.boundingBox();
	await page.mouse.move(
		handle.x + handle.width / 2,
		handle.y + handle.height / 2
	);
	await page.mouse.down();
	await page.mouse.move(handle.x + 50, handle.y + 50, { steps: 5 });
	await expect(guide).toBeVisible();
	await expect(guide.locator('[data-modula-grid-span]')).not.toHaveText(
		'8 × 6'
	);
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
	await page.getByRole('button', { name: /^Undo: Resize tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(before);
	await page.setViewportSize({ width: 1440, height: 1000 });
	await page.reload();
	await expect(tiles).toHaveCount(6);
	await expect.poll(() => rects(tiles)).toEqual(before);
	await expect
		.poll(() => tiles.first().evaluate((n) => Number(n.style.zIndex)))
		.toBe(6);
	await evidence.capture(page, 'freeform-stacking-reopened');

	const saved = await readSettings(page);
	// A duplicate occurrence selects its own sidebar target, even after paint order changes.
	await tiles
		.nth(1)
		.getByRole('button', { name: 'Select image to edit', exact: true })
		.click({ position: { x: before[1].w - 30, y: before[1].h - 8 } });
	// The selected tile's canvas toolbar runs the same stacking step.
	await selectedItemToolbar(page)
		.getByRole('button', { name: 'Bring to front', exact: true })
		.click();
	await expect
		.poll(() => tiles.nth(1).evaluate((n) => Number(n.style.zIndex)))
		.toBe(6);
	await page.getByRole('button', { name: /^Undo: Change stacking/ }).click();
	await openItemEditor(
		page,
		tiles.nth(4).getByRole('button', { name: 'Select shortcode to edit' })
	);
	// The shortcode tile only shares edges with its neighbours, so a step has no overlapping image to pass.
	await expect(
		stackingCard(page).getByRole('button', {
			name: 'Move backward',
			exact: true,
		})
	).toBeDisabled();
	const sendToBack = stackingCard(page).getByRole('button', {
		name: 'Send to back',
		exact: true,
	});
	await expect(sendToBack).toBeEnabled();
	await selectedItemToolbar(page)
		.getByRole('button', { name: 'Send to back', exact: true })
		.click();
	await expect
		.poll(() => tiles.nth(4).evaluate((n) => Number(n.style.zIndex)))
		.toBe(1);
	await page.getByRole('button', { name: /^Undo: Change stacking/ }).click();
	await expect
		.poll(async () => (await readSettings(page)).freeform)
		.toEqual(saved.freeform);
	const undo = page.getByRole('button', { name: /^Undo/ }).first();
	const undoLabel = await undo.getAttribute('aria-label');
	const settingsWrites = [];
	page.on('request', (request) => {
		if (
			request.url().includes(`/gallery/${gallery.id}/settings`) &&
			request.method() !== 'GET'
		) {
			settingsWrites.push(request.method());
		}
	});
	const previewWidths = {};
	for (const device of ['tablet', 'mobile', 'desktop']) {
		await page
			.getByRole('button', {
				name: `${device[0].toUpperCase()}${device.slice(1)} preview`,
				exact: true,
			})
			.click();
		// The selected shortcode tile's frame carries the only handles, desktop only.
		await expect(page.locator('[data-freeform-resize]')).toHaveCount(
			device === 'desktop' ? 8 : 0
		);
		previewWidths[device] = await assertDevicePaint(
			surface,
			placements,
			device
		);
		await expect(undo).toHaveAttribute('aria-label', undoLabel);
		if (device !== 'desktop') {
			await expect(sendToBack).toBeDisabled();
		}
		await evidence.capture(page, `freeform-${device}-preview`);
	}
	expect(settingsWrites).toEqual([]);
	expect((await readSettings(page)).freeform).toEqual(saved.freeform);
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(catalog.pages.freeform);
		const publicSurface = publicPage.locator(
			`#modula-${gallery.id} .modula-freeform`
		);
		const publicHost = publicPage.locator(
			`#modula-${gallery.id} .modula-freeform-host`
		);
		const publicTiles = publicSurface.locator(
			'[data-modula-freeform-item]'
		);
		await expect(publicTiles).toHaveCount(6);
		await expect(
			publicPage.locator(
				'[data-modula-grid-guide], [data-freeform-resize], .modula-gallery-preview-item-admin'
			)
		).toHaveCount(0);
		for (const device of ['desktop', 'tablet', 'mobile']) {
			// Match the gallery container, including on a desktop page with a narrow gallery.
			await publicHost.evaluate((node, width) => {
				node.style.width = `${width}px`;
			}, previewWidths[device]);
			await assertDevicePaint(publicSurface, placements, device);
			await expect
				.poll(() =>
					publicTiles.evaluateAll((nodes) =>
						nodes.map((n) => Number(n.style.zIndex))
					)
				)
				.toEqual([6, 1, 2, 3, 4, 5]);
			await evidence.capture(publicPage, `freeform-${device}-visitor`);
		}
		await publicTiles.nth(1).locator('a.modula-item-link').click();
		const lightbox = publicPage.locator('.modula-fancybox-container');
		await expect(lightbox).toBeVisible();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected')
		).toHaveAttribute('index', '1');
		await publicPage.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
		await publicHost.evaluate((node) => {
			node.style.width = '430px';
		});
		await assertDevicePaint(publicSurface, placements, 'mobile');
		await expect(publicTiles).toHaveCount(6);
		await expect(
			publicSurface.getByText('Freeform content', { exact: true })
		).toBeVisible();
		await expect(
			publicSurface.getByText('Freeform shortcode', { exact: true })
		).toBeVisible();
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('Interaction guide fills the preview below a short catalog and keeps its bottom edge', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	// The dedicated gallery serves later tests, including the other edition's run.
	const original = await catalogRows(page);
	const id = original[0].id;
	await catalogRows(page, [
		{ ...original[0], width: 2, height: 2, gridX: 0, gridY: 0 },
	]);
	try {
		for (const type of process.env.MODULA_E2E_MODE === 'pro'
			? ['custom-grid', 'freeform']
			: ['custom-grid']) {
			await settings(page, {
				general: { type },
				layout: { columns: 12, gutter: 8 },
				freeform: {
					placements: [
						{ id: `${id}:0`, x: 0, y: 0, w: 8, h: 6, z: 0 },
					],
				},
			});
			await page.reload();
			const tile =
				type === 'freeform'
					? page.locator('[data-modula-freeform-item]')
					: page.locator(
							'.react-grid-item:not(.react-grid-placeholder)'
						);
			await expect(tile).toHaveCount(1);
			await holdDrag(page, tile, 90, 0);
			const guide = page.locator('[data-modula-grid-guide]');
			await expect(guide).toBeVisible();
			await evidence.capture(page, `${type}-short-catalog-guide`);
			const viewport = page.locator(
				'.modula-gallery-takeover__live-preview-gallery-scroll'
			);
			const frame = await viewport.boundingBox();
			await expect
				.poll(async () => {
					const box = await guide.boundingBox();
					return box.y + box.height;
				})
				.toBeGreaterThanOrEqual(frame.y + frame.height - 1);
			expect(
				await guide
					.locator('div')
					.first()
					.evaluate((node) =>
						parseFloat(getComputedStyle(node).borderBottomWidth)
					)
			).toBeGreaterThan(0);
			await viewport.evaluate((node) => {
				node.scrollTop = 80;
			});
			await expect
				.poll(async () => {
					const box = await guide.boundingBox();
					return box.y + box.height;
				})
				.toBeGreaterThanOrEqual(frame.y + frame.height - 1);
			await evidence.capture(
				page,
				`${type}-short-catalog-guide-scrolled`
			);
			await page.keyboard.press('Escape');
			await page.mouse.up();
			await expect(guide).toHaveCount(0);
		}
	} finally {
		await catalogRows(page, original);
	}
});

test('MCP Freeform selection reads back and reopens the saved Beta layout', async ({
	page,
	evidence,
}) => {
	const mode = process.env.MODULA_E2E_MODE;
	const selected = JSON.parse(
		fs.readFileSync(
			path.join(
				process.env.MODULA_E2E_RUN_DIR,
				mode,
				'abilities-freeform-selection.json'
			)
		)
	);
	const { native } = require('./abilities-client.cjs');
	await page.goto(selected.created.gallery.editor_url);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
	const reopened = await native(page, 'modula/read-gallery', {
		id: selected.created.gallery.id,
	});
	expect(reopened.gallery.settings.general.type).toBe(
		mode === 'pro'
			? 'freeform'
			: selected.read.gallery.settings.general.type
	);
	expect(reopened.items.map((row) => row.freeformId)).toEqual(
		selected.read.items.map((row) => row.freeformId)
	);
	if (mode === 'pro') {
		await expect(page.locator('.modula-freeform')).toBeVisible();
		await expect(page.locator('[data-modula-freeform-item]')).toHaveCount(
			1
		);
	} else {
		await expect(page.locator('.modula-freeform')).toHaveCount(0);
		expect(selected.outcome.recommendation.message).toContain('Freeform');
	}
	await evidence.capture(page, 'mcp-freeform-selected-layout-reopened');
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(selected.page.url);
		const surface = publicPage.locator(
			`#modula-${selected.created.gallery.id}`
		);
		await expect(surface.locator('.modula-item')).toHaveCount(1);
		await expect(surface.locator('.modula-freeform')).toHaveCount(
			mode === 'pro' ? 1 : 0
		);
		await evidence.capture(
			publicPage,
			'mcp-freeform-selected-layout-visitor'
		);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('MCP Freeform composition persists overlap, stacking and responsive catalog order', async ({
	page,
	evidence,
}) => {
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		await openEditor(page);
		await expect(page.locator('.modula-freeform')).toHaveCount(0);
		return;
	}
	const authored = JSON.parse(
		fs.readFileSync(
			path.join(
				process.env.MODULA_E2E_RUN_DIR,
				'pro',
				'abilities-freeform-authoring.json'
			)
		)
	);
	const id = authored.read.gallery.id;
	const placements = authored.read.gallery.settings.freeform.placements;
	const { native } = require('./abilities-client.cjs');
	await page.goto(authored.read.gallery.editor_url);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
	const reopened = await native(page, 'modula/read-gallery', { id });
	expect(reopened.gallery.settings.freeform.placements).toEqual(placements);
	expect(reopened.items.slice(0, 2).map((row) => row.id)).toEqual([
		reopened.items[0].id,
		reopened.items[0].id,
	]);
	expect(reopened.items[0].freeformId).not.toBe(reopened.items[1].freeformId);
	await assertDevicePaint(
		page.locator('.modula-freeform'),
		placements,
		'desktop'
	);
	await expect
		.poll(() =>
			page
				.locator('[data-modula-freeform-item]')
				.evaluateAll((nodes) =>
					nodes.map((node) => Number(node.style.zIndex) - 1)
				)
		)
		.toEqual(placements.map((p) => p.z));
	await evidence.capture(page, 'mcp-freeform-authored-editor-reopened');
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(authored.page.url);
		const surface = publicPage.locator(`#modula-${id} .modula-freeform`);
		const host = publicPage.locator(`#modula-${id} .modula-freeform-host`);
		for (const [device, width] of [
			['desktop', 1100],
			['tablet', 800],
			['mobile', 430],
		]) {
			await host.evaluate((node, pixels) => {
				node.style.width = `${pixels}px`;
			}, width);
			await assertDevicePaint(surface, placements, device);
			await evidence.capture(
				publicPage,
				`mcp-freeform-authored-${device}`
			);
		}
		await surface.locator('a.modula-item-link').nth(1).click();
		const lightbox = publicPage.locator('.modula-fancybox-container');
		await expect(lightbox).toBeVisible();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected')
		).toHaveAttribute('index', '1');
		await publicPage.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

test('MCP Freeform lifecycle keeps authored geometry through catalog, type and Pro availability changes', async ({
	page,
	evidence,
}) => {
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		await openEditor(page);
		await expect(page.locator('.modula-freeform')).toHaveCount(0);
		return;
	}
	const lifecycle = JSON.parse(
		fs.readFileSync(
			path.join(
				process.env.MODULA_E2E_RUN_DIR,
				'pro',
				'abilities-freeform-lifecycle.json'
			)
		)
	);
	const { placements } = lifecycle;
	expect(placements.map((p) => p.id)).toEqual(lifecycle.items);
	await page.goto(lifecycle.editorUrl);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
	await assertDevicePaint(
		page.locator('.modula-freeform'),
		placements,
		'desktop'
	);
	await evidence.capture(page, 'mcp-freeform-lifecycle-editor-reopened');
	const snapshot = () =>
		wordpress('abilities-freeform-snapshot', {
			MODULA_E2E_FREEFORM_ID: String(lifecycle.id),
		});
	const surface = (publicPage) =>
		publicPage.locator(`#modula-${lifecycle.id}`);
	const visitor = await evidence.anonymous();
	try {
		const publicPage = await visitor.newPage();
		await publicPage.goto(lifecycle.page.url);
		const host = surface(publicPage).locator('.modula-freeform-host');
		for (const [device, width] of [
			['desktop', 1100],
			['tablet', 800],
			['mobile', 430],
		]) {
			await host.evaluate((node, pixels) => {
				node.style.width = `${pixels}px`;
			}, width);
			await assertDevicePaint(
				surface(publicPage).locator('.modula-freeform'),
				placements,
				device
			);
			await evidence.capture(
				publicPage,
				`mcp-freeform-lifecycle-visitor-${device}`
			);
		}
		const before = snapshot();
		try {
			wordpress('mode', { MODULA_E2E_MODE: 'lite' });
			await publicPage.goto(lifecycle.page.url);
			await expect(
				surface(publicPage).locator(
					'.modula-masonry-react .modula-item'
				)
			).toHaveCount(placements.length);
			await expect(
				surface(publicPage).locator('.modula-freeform')
			).toHaveCount(0);
			await evidence.capture(
				publicPage,
				'mcp-freeform-lifecycle-pro-off-fallback'
			);
			expect(snapshot()).toEqual(before);
		} finally {
			wordpress('mode', { MODULA_E2E_MODE: 'pro' });
		}
		await publicPage.goto(lifecycle.page.url);
		await assertDevicePaint(
			surface(publicPage).locator('.modula-freeform'),
			placements,
			'desktop'
		);
		await evidence.capture(
			publicPage,
			'mcp-freeform-lifecycle-pro-reactivated'
		);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

// Computed frame of the first Freeform tile shell and its nested item.
function freeformTileFrame(tiles) {
	return tiles.first().evaluate((tile) => {
		const item = tile.querySelector(':scope > .modula-item');
		if (!item) {
			return { missing: 'nested .modula-item' };
		}
		const shell = window.getComputedStyle(tile);
		const inner = window.getComputedStyle(item);
		return {
			border: `${shell.borderTopWidth} ${shell.borderTopStyle} ${shell.borderTopColor}`,
			radius: shell.borderTopLeftRadius,
			shadow: shell.boxShadow,
			overflow: shell.overflow,
			innerBorder: inner.borderTopWidth,
			innerShadow: inner.boxShadow,
			innerRadius: inner.borderTopLeftRadius,
			innerOverflow: inner.overflow,
		};
	});
}

test.describe('Freeform Style frame', () => {
	test.skip(
		process.env.MODULA_E2E_MODE !== 'pro',
		'Freeform needs Compatible Pro'
	);
	test('Freeform tiles draw the Style frame once in the preview and on the visitor page', async ({
		page,
		evidence,
	}) => {
		await openEditor(page);
		const { style: originalStyle } = await readSettings(page);
		const framed = {
			border: '2px solid rgb(255, 0, 0)',
			radius: '12px',
			shadow: 'rgb(51, 51, 51) 0px 0px 8px 0px',
			// The rounded shell clips its content; its own shadow is never clipped.
			overflow: 'hidden',
			innerBorder: '0px',
			innerShadow: 'none',
			innerRadius: '0px',
			innerOverflow: 'hidden',
		};
		const plain = {
			border: expect.stringMatching(/^0px /),
			radius: '0px',
			shadow: 'none',
			overflow: 'hidden',
		};
		const visitor = await evidence.anonymous();
		try {
			await settings(page, {
				general: { type: 'freeform' },
				style: {
					borderSize: 2,
					borderColor: '#ff0000',
					borderRadius: 12,
					shadowSize: 8,
					shadowColor: '#333333',
				},
			});
			await page.reload();
			const previewTiles = page.locator(
				'.modula-freeform [data-modula-freeform-item]'
			);
			await expect
				.poll(() => freeformTileFrame(previewTiles))
				.toEqual(framed);
			await evidence.capture(page, 'freeform-style-frame-preview');

			const publicPage = await visitor.newPage();
			await publicPage.goto(catalog.pages.freeform);
			const publicTiles = publicPage.locator(
				`#modula-${gallery.id} .modula-freeform__tile`
			);
			await expect
				.poll(() => freeformTileFrame(publicTiles))
				.toEqual(framed);
			await evidence.capture(publicPage, 'freeform-style-frame-visitor');

			await settings(page, {
				style: { borderSize: 0, borderRadius: 0, shadowSize: 0 },
			});
			await page.reload();
			await expect
				.poll(() => freeformTileFrame(previewTiles))
				.toMatchObject(plain);
			await publicPage.reload();
			await expect
				.poll(() => freeformTileFrame(publicTiles))
				.toMatchObject(plain);
		} finally {
			await settings(page, { style: originalStyle });
			await evidence.closeVisitor(visitor);
		}
	});
});
