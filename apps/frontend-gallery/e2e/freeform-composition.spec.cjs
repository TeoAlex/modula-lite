const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const gallery = catalog.galleries.visible;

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
async function readSettings(page) {
	return page.evaluate(
		async (id) =>
			window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/settings` }),
		gallery.id
	);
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

test('Custom Grid guides follow held gestures, cancellation and grouped Undo', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	await settings(page, {
		general: { type: 'custom-grid' },
		responsive: { enableResponsive: false },
		layout: { columns: 12, gutter: 8 },
	});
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
	await holdDrag(page, tiles.first(), before[1].x - before[0].x, 0);
	await expect(guide).toBeVisible();
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
	await expect.poll(() => rects(tiles)).not.toEqual(before);
	await page.getByRole('button', { name: /^Undo: Move tile/ }).click();
	await expect.poll(() => rects(tiles)).toEqual(before);
	const handle = tiles.first().locator('.react-resizable-handle-se');
	const box = await handle.boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + 80, box.y + 80, { steps: 8 });
	await expect(guide).toBeVisible();
	await expect(guide.locator('[data-modula-grid-span]')).toHaveText(
		/^\d+ × \d+$/
	);
	await evidence.capture(page, 'custom-grid-held-resize');
	await page.mouse.up();
	await expect(guide).toHaveCount(0);
});

test('Pro Freeform composes a mixed catalog, saves, reopens and paints the same desktop geometry', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	await page
		.getByRole('button', { name: 'Custom grid', exact: true })
		.click();
	const option = page.getByRole('option', { name: /^Freeform/ });
	if (process.env.MODULA_E2E_MODE !== 'pro') {
		await expect(option).toBeDisabled();
		await page.keyboard.press('Escape');
		return;
	}
	await expect(option).toBeEnabled();
	await page.keyboard.press('Escape');
	const rowsBefore = await page.evaluate(
		async ({ id, videoId }) => {
			const rows = await window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/images`,
			});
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
	await page.getByRole('button', { name: 'Masonry', exact: true }).click();
	await page.getByRole('option', { name: /^Freeform/ }).click();
	const tiles = page.locator('[data-modula-freeform-item]');
	await expect(tiles).toHaveCount(6);
	const surface = page.locator('.modula-freeform');
	await expect(
		surface.getByText('Freeform content', { exact: true })
	).toBeVisible();
	await expect(
		surface.getByText('Freeform shortcode', { exact: true })
	).toBeVisible();
	await expect
		.poll(async () => {
			const saved = await readSettings(page);
			return {
				type: saved.general.type,
				count: saved.freeform.placements.length,
			};
		})
		.toEqual({ type: 'freeform', count: 6 });
	await expect(
		page.locator('.modula-gallery-takeover__topbar-save-status')
	).toContainText(/saved/i);
	const before = await rects(tiles);
	expect(before[0].x).toBeLessThan(before[1].x);
	expect(before[1].x).toBeLessThan(before[2].x);
	let writes = 0;
	page.on('request', (req) => {
		if (
			req.url().includes(`/modula/v2/gallery/${gallery.id}/settings`) &&
			(req.method() === 'PATCH' ||
				req.headers()['x-http-method-override'] === 'PATCH')
		) {
			writes++;
		}
	});
	await holdDrag(page, tiles.nth(1), before[0].x - before[1].x + 30, 50);
	expect(writes).toBe(0);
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
	// The overlapping duplicate covers the first tile's south-east handle.
	const handle = tiles.first().locator('[data-freeform-resize="ne"]');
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
	await expect
		.poll(async () => {
			const saved = await readSettings(page);
			return saved.freeform.placements.map(({ x, y, w, h }) => ({
				x,
				y,
				w,
				h,
			}));
		})
		.toEqual(expectedCells);
	await expect(
		page.locator('.modula-gallery-takeover__topbar-save-status')
	).toContainText(/saved/i);
	const saved = await readSettings(page);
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
		await publicPage.goto(catalog.pages.visible);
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
