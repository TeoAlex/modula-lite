const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const {
	openPanelAccordion,
	openSettingsSection,
	settingSwitch,
	settingsPanel,
} = require('./settings-panel.cjs');
const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
const pro = process.env.MODULA_E2E_MODE === 'pro';
// The test patches the shared farOffscreen gallery, which lightbox-on-demand reads in the
// next mode. afterEach restores the changed keys on pass and failure without re-indenting the test.
let restoreSharedGallery = null;
test.afterEach(async () => {
	if (restoreSharedGallery) {
		await restoreSharedGallery();
		restoreSharedGallery = null;
	}
});

function pick(source, keys) {
	return Object.fromEntries(keys.map((key) => [key, source[key]]));
}

async function pinch(page, image) {
	const box = await image.boundingBox();
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	const session = await page.context().newCDPSession(page);
	try {
		for (const distance of [20, 35, 50, 70, 90]) {
			await session.send('Input.dispatchTouchEvent', {
				type: distance === 20 ? 'touchStart' : 'touchMove',
				touchPoints: [
					{ x: x - distance, y, id: 1 },
					{ x: x + distance, y, id: 2 },
				],
			});
		}
		await session.send('Input.dispatchTouchEvent', {
			type: 'touchEnd',
			touchPoints: [],
		});
	} finally {
		await session.detach();
	}
}

/**
 * Holds every request for the gallery's third image until `release()` is
 * called, so its lightbox slide is selected before its image loads.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<() => void>} Releases the held requests.
 */
async function holdThirdImage(page) {
	let release;
	const held = new Promise((resolve) => {
		release = resolve;
	});
	await page.route(/\/image-3\.jpg(\?|$)/, async (route) => {
		await held;
		await route.continue();
	});
	return release;
}

/**
 * Records the slide index of each `modula_fancybox_Carousel_reveal`.
 *
 * @param {import('@playwright/test').Page} page
 */
async function recordRevealedSlides(page) {
	await page.evaluate(() => {
		window.modulaE2eRevealedSlides = [];
		document.addEventListener('modula_fancybox_Carousel_reveal', (event) =>
			window.modulaE2eRevealedSlides.push(event.detail.payload?.index)
		);
	});
}

/**
 * From the first slide, selects the third while `holdThirdImage` holds its
 * image, releases it, and expects the slide revealed and zoomable; then
 * returns to the first slide.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} lightbox
 * @param {import('@playwright/test').Locator} image             The selected slide's image.
 * @param {() => void}                         releaseThirdImage
 */
async function expectZoomOnLateSlide(page, lightbox, image, releaseThirdImage) {
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(image).toHaveAttribute('src', /image-3\.jpg/);
	expect(await image.evaluate((img) => img.naturalWidth)).toBe(0);
	releaseThirdImage();
	await expect(image).toHaveClass(/modula-native-zoom-image/);
	await expect
		.poll(() => page.evaluate(() => window.modulaE2eRevealedSlides))
		.toContain(2);
	const zoomButton = lightbox.locator('.modula-fancybox-elevatezoom-button');
	await zoomButton.click();
	await image.hover();
	await expect(lightbox.locator('.modula-native-zoom-window')).toBeVisible();
	await zoomButton.click();
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('ArrowLeft');
	await expect(image).toHaveAttribute('src', /image-1\.jpg/);
}

test('saved lightbox zoom master and Trigger on hover control fitted-image gestures without changing hover or navigation', async ({
	page,
	evidence,
}, testInfo) => {
	const gallery = catalog.galleries.farOffscreen;
	await page.goto(gallery.editor);
	await expect(page.locator('main .modula-masonry-react')).toBeVisible();
	const original = await page.evaluate(
		(id) =>
			window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/settings` }),
		gallery.id
	);
	const patch = (data) =>
		page.evaluate(
			({ id, data }) =>
				window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
					method: 'PATCH',
					data,
				}),
			{ id: gallery.id, data }
		);
	restoreSharedGallery = () =>
		patch({
			lightbox: pick(original.lightbox, [
				'lightbox',
				'toolbar',
				'zoom',
				'close',
				'showNavigation',
				'showThumbnails',
				'clickSlide',
			]),
			...(pro
				? { zoom: pick(original.zoom, ['enableZoom', 'zoomOnHover']) }
				: {}),
		});
	await patch({
		lightbox: {
			lightbox: 'fancybox',
			toolbar: true,
			zoom: true,
			close: true,
			showNavigation: true,
			showThumbnails: false,
			clickSlide: false,
		},
		// Hover starts on so the editor's "Trigger on hover" toggle is what turns it off.
		...(pro ? { zoom: { enableZoom: true, zoomOnHover: true } } : {}),
	});
	async function openEditor() {
		await page.goto(gallery.editor);
		await openSettingsSection(page, 'Lightbox');
		await expect(
			page.locator('.modula-gallery-takeover__lightbox-preview-container')
		).toBeVisible();
	}
	// Resolves once the editor's autosave stores a zoom group matching `matches`.
	function zoomSaved(matches) {
		return page.waitForResponse(
			async (response) =>
				response
					.url()
					.includes(`/modula/v2/gallery/${gallery.id}/settings`) &&
				(response.request().method() === 'PATCH' ||
					response.request().headers()['x-http-method-override'] ===
						'PATCH') &&
				response.ok() &&
				matches((await response.json()).zoom ?? {})
		);
	}
	async function openHoverTriggerSwitch() {
		// Not in the Zoom box (ticket 20): More settings › Lightbox & Links.
		const links = await openPanelAccordion(
			settingsPanel(page),
			'Lightbox & Links'
		);
		return settingSwitch(links, 'Trigger on hover');
	}
	const measurements = [];
	for (const enabled of pro ? [false, true] : [true]) {
		await openEditor();
		if (pro) {
			const master = settingSwitch(
				settingsPanel(page),
				'Enable lightbox zoom'
			);
			const saved = zoomSaved((zoom) => zoom.enableZoom === enabled);
			await master.click();
			await saved;
			await expect(
				page.locator('.modula-takeover__topbar-save-status')
			).toHaveAttribute('data-save-status', 'saved');
			await openEditor();
			await expect(master).toHaveAttribute(
				'aria-checked',
				String(enabled)
			);
		}
		if (pro && enabled) {
			// "Trigger on hover" shows once zoom is on; hover is turned off here.
			const hover = await openHoverTriggerSwitch();
			await expect(hover).toHaveAttribute('aria-checked', 'true');
			const saved = zoomSaved((zoom) => zoom.zoomOnHover === false);
			await hover.click();
			await saved;
			await expect(
				page.locator('.modula-takeover__topbar-save-status')
			).toHaveAttribute('data-save-status', 'saved');
			await openEditor();
			await expect(await openHoverTriggerSwitch()).toHaveAttribute(
				'aria-checked',
				'false'
			);
		}
		const reopened = await page.evaluate(
			(id) =>
				window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
				}),
			gallery.id
		);
		expect(reopened.hover).toEqual(original.hover);
		if (pro) {
			expect(reopened.zoom.enableZoom).toBe(enabled);
			// Hover is turned off only in the zoom-on pass.
			expect(reopened.zoom.zoomOnHover).toBe(!enabled);
		}
		for (const touch of [false, true]) {
			const visitor = await evidence.anonymous(
				{ width: touch ? 700 : 1100, height: 500 },
				{ hasTouch: touch }
			);
			// Ticket 95: zoom reaches a slide whose image loads late.
			const lateSlide = pro && enabled && !touch;
			let releaseThirdImage = () => {};
			try {
				const publicPage = await visitor.newPage();
				if (lateSlide) {
					releaseThirdImage = await holdThirdImage(publicPage);
				}
				await publicPage.goto(catalog.pages.catalog);
				await recordRevealedSlides(publicPage);
				const root = publicPage.locator(`#modula-${gallery.id}`);
				await root.scrollIntoViewIfNeeded();
				await expect(
					root.locator('.modula-masonry-react')
				).toBeVisible();
				const trigger = root.locator(
					`.modula-item-link[data-image-id="${catalog.attachments[0].id}"]`
				);
				await trigger[touch ? 'tap' : 'click']();
				const lightbox = publicPage.locator(
					'.modula-fancybox-container'
				);
				await expect(lightbox).toBeVisible();
				const image = lightbox.locator(
					'.fancybox__slide.is-selected img:not(.is-clone)'
				);
				await expect(image).toHaveAttribute('src', /image-1\.jpg/);
				await expect
					.poll(() =>
						image.evaluate(
							(img) => img.complete && img.naturalWidth > 0
						)
					)
					.toBe(true);
				await publicPage.waitForTimeout(500);
				const fitted = await image.evaluate((img) => ({
					width: img.getBoundingClientRect().width,
					natural: img.naturalWidth,
				}));
				expect(fitted.natural).toBeGreaterThan(fitted.width * 1.2);
				await image[touch ? 'tap' : 'click']();
				await publicPage.waitForTimeout(500);
				const clicked = (await image.boundingBox()).width;
				measurements.push({ enabled, touch, fitted, clicked });
				if (enabled) {
					expect(clicked).toBeGreaterThan(fitted.width * 1.2);
				} else {
					expect(Math.abs(clicked - fitted.width)).toBeLessThan(2);
					const more = lightbox.getByRole('button', {
						name: 'More actions',
						exact: true,
					});
					if (await more.count()) await more.click();
					await expect(
						lightbox.locator(
							'[data-panzoom-action="toggleFull"], .modula-fancybox-elevatezoom-button'
						)
					).toHaveCount(0);
					if (await more.count()) await more.click();
					if (touch) {
						await image.tap();
						await image.tap();
						await pinch(publicPage, image);
					} else {
						await image.dblclick();
						await publicPage.keyboard.press('+');
					}
					await publicPage.waitForTimeout(500);
					expect(
						Math.abs(
							(await image.boundingBox()).width - fitted.width
						)
					).toBeLessThan(2);
				}
				if (pro && enabled && !touch) {
					// With Trigger on hover off, hovering alone does not magnify.
					const zoomWindow = lightbox.locator(
						'.modula-native-zoom-window'
					);
					await image.hover();
					await publicPage.waitForTimeout(500);
					await expect(zoomWindow).toBeHidden();
					// The add-on keeps its own toggle and produces a visible magnifier.
					const zoomButton = lightbox.locator(
						'.modula-fancybox-elevatezoom-button'
					);
					await zoomButton.click();
					await image.hover();
					await expect(zoomWindow).toBeVisible();
					await zoomButton.click();
					await expect(zoomWindow).toBeHidden();
				}
				await publicPage.keyboard.press('ArrowRight');
				await expect(image).toHaveAttribute('src', /image-2\.jpg/);
				await publicPage.keyboard.press('ArrowLeft');
				await expect(image).toHaveAttribute('src', /image-1\.jpg/);
				// The opening slide's image has loaded, so the lightbox says so.
				await expect
					.poll(() =>
						publicPage.evaluate(
							() => window.modulaE2eRevealedSlides
						)
					)
					.toContain(0);
				if (lateSlide) {
					await expectZoomOnLateSlide(
						publicPage,
						lightbox,
						image,
						releaseThirdImage
					);
				}
				await evidence.capture(
					publicPage,
					`zoom-${enabled}-${touch ? 'touch' : 'mouse'}`
				);
				await publicPage.keyboard.press('Escape');
				await expect(lightbox).toHaveCount(0);
			} finally {
				releaseThirdImage();
				await evidence.closeVisitor(visitor);
			}
		}
		// Use the same real saved setting path for close-on-click compatibility.
		await patch({ lightbox: { clickSlide: true } });
		const closeVisitor = await evidence.anonymous({
			width: 700,
			height: 650,
		});
		try {
			const publicPage = await closeVisitor.newPage();
			await publicPage.goto(catalog.pages.catalog);
			const root = publicPage.locator(`#modula-${gallery.id}`);
			await root.scrollIntoViewIfNeeded();
			await root.locator('.modula-item-link').first().click();
			const lightbox = publicPage.locator('.modula-fancybox-container');
			await expect(lightbox).toBeVisible();
			await lightbox
				.locator('.fancybox__slide.is-selected img:not(.is-clone)')
				.click();
			await expect(lightbox).toHaveCount(0);
		} finally {
			await evidence.closeVisitor(closeVisitor);
		}
		await patch({ lightbox: { clickSlide: false } });
	}
	await testInfo.attach('zoom-geometry', {
		body: JSON.stringify(measurements, null, 2),
		contentType: 'application/json',
	});
});
