const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

function imageLink(root, index) {
	return root.locator(
		`.modula-item-link[data-image-id="${catalog.attachments[index].id}"]`
	);
}

for (const width of [1440, 390]) {
	test(`a mounted gallery defers its lightbox until the first selected image action at ${width}px`, async ({
		evidence,
	}, testInfo) => {
		const visitor = await evidence.anonymous(
			{ width, height: 1000 },
			{ hasTouch: width === 390 }
		);
		try {
			const page = await visitor.newPage();
			const requests = [];
			page.on('request', (request) => {
				if (/modula-gallery.*\.(js|css)/.test(request.url())) {
					requests.push(request.url());
				}
			});
			await page.goto(catalog.pages.catalog);
			const root = page.locator(
				`#modula-${catalog.galleries.farOffscreen.id}`
			);
			await root.scrollIntoViewIfNeeded();
			await expect(root.locator('.modula-masonry-react')).toBeVisible();
			await page.waitForTimeout(500);
			const navigation = requests.slice();
			await testInfo.attach('navigation-requests', {
				body: JSON.stringify(navigation, null, 2),
				contentType: 'application/json',
			});
			expect(
				await page.evaluate(() => typeof window.ModulaFancybox)
			).toBe('undefined');
			const trigger = root.locator(
				`.modula-item-link[data-image-id="${catalog.attachments[2].id}"]`
			);
			await trigger[width === 390 ? 'tap' : 'click']();
			const lightbox = page.locator('.modula-fancybox-container');
			await expect(lightbox).toHaveCount(1);
			await expect(lightbox).toBeVisible();
			await expect(
				lightbox.locator(
					'.fancybox__slide.is-selected img:not(.is-clone)'
				)
			).toHaveAttribute('src', /image-3\.jpg/);
			expect(requests.length).toBeGreaterThan(navigation.length);
			await testInfo.attach('first-open-requests', {
				body: JSON.stringify(
					requests.slice(navigation.length),
					null,
					2
				),
				contentType: 'application/json',
			});
			await page.keyboard.press('Escape');
			await expect(lightbox).toHaveCount(0);
			const opened = requests.length;
			await root.locator('.modula-item-link').nth(1).click();
			await expect(lightbox).toBeVisible();
			expect(requests).toHaveLength(opened);
			await page.keyboard.press('Escape');
			await expect(lightbox).toHaveCount(0);
		} finally {
			await evidence.closeVisitor(visitor);
		}
	});
}

test('a failed lightbox download retries the original selected item', async ({
	evidence,
}) => {
	const visitor = await evidence.anonymous();
	try {
		const page = await visitor.newPage();
		await page.goto(catalog.pages.catalog);
		const root = page.locator(
			`#modula-${catalog.galleries.farOffscreen.id}`
		);
		await root.scrollIntoViewIfNeeded();
		await expect(root.locator('.modula-masonry-react')).toBeVisible();
		let failedUrl;
		const attempts = [];
		await page.route('**/assets/js/front/*.modula-gallery.js', (route) => {
			const url = route.request().url();
			attempts.push(url);
			if (!failedUrl) {
				failedUrl = url;
				return route.abort('failed');
			}
			return route.continue();
		});
		await root
			.locator(
				` .modula-item-link[data-image-id="${catalog.attachments[2].id}"]`
			)
			.click();
		const retry = root.getByRole('button', { name: 'Retry lightbox' });
		await expect(retry).toBeVisible();
		await retry.click();
		const lightbox = page.locator('.modula-fancybox-container');
		await expect(lightbox).toBeVisible();
		await expect(
			lightbox.locator('.fancybox__slide.is-selected img:not(.is-clone)')
		).toHaveAttribute('src', /image-3\.jpg/);
		expect(attempts.filter((url) => url === failedUrl)).toHaveLength(2);
		await expect(retry).toHaveCount(0);
		await page.keyboard.press('Escape');
		await expect(lightbox).toHaveCount(0);
	} finally {
		await evidence.closeVisitor(visitor);
	}
});

for (const destroy of [false, true]) {
	test(`a pending keyboard lightbox action ${destroy ? 'is cancelled by gallery destruction' : 'preserves selection and restores focus'}`, async ({
		evidence,
	}) => {
		const visitor = await evidence.anonymous();
		let release;
		const held = new Promise((resolve) => {
			release = resolve;
		});
		try {
			const page = await visitor.newPage();
			await page.goto(catalog.pages.catalog);
			const root = page.locator(
				`#modula-${catalog.galleries.farOffscreen.id}`
			);
			await root.scrollIntoViewIfNeeded();
			await expect(root.locator('.modula-masonry-react')).toBeVisible();
			let attempts = 0;
			await page.route(
				'**/assets/js/front/*.modula-gallery.js',
				async (route) => {
					attempts++;
					await held;
					await route.continue();
				}
			);
			const trigger = imageLink(root, 2);
			await trigger.focus();
			await trigger.press('Enter');
			await expect.poll(() => attempts).toBeGreaterThan(0);
			if (destroy) {
				await page.evaluate(
					(id) => window.ModulaGalleryDestroy(id),
					`modula-${catalog.galleries.farOffscreen.id}`
				);
			} else {
				await imageLink(root, 1).press('Enter');
			}
			release();
			const lightbox = page.locator('.modula-fancybox-container');
			if (destroy) {
				await page.waitForTimeout(750);
				await expect(lightbox).toHaveCount(0);
				await expect(root).not.toHaveClass(
					/modula-gallery-initialized/
				);
			} else {
				await expect(lightbox).toHaveCount(1);
				await expect(
					lightbox.locator(
						'.fancybox__slide.is-selected img:not(.is-clone)'
					)
				).toHaveAttribute('src', /image-3\.jpg/);
				await page.keyboard.press('Escape');
				await expect(lightbox).toHaveCount(0);
				await expect(trigger).toBeFocused();
			}
			expect(attempts).toBeGreaterThan(0);
		} finally {
			release();
			await evidence.closeVisitor(visitor);
		}
	});
}

test('lightbox settings save and reopen, and the preview releases focus for further edits', async ({
	page,
	evidence,
}) => {
	const gallery = catalog.galleries.farOffscreen;
	const preview = page.locator(
		'.modula-gallery-takeover__lightbox-preview-container'
	);
	async function openEditor() {
		await page.goto(gallery.editor);
		await page
			.getByRole('button', {
				name: 'Open Lightbox settings',
				exact: true,
			})
			.click();
		await expect(preview).toBeVisible();
	}
	async function saveArrows(enabled) {
		const saved = page.waitForResponse(
			async (response) =>
				response
					.url()
					.includes(`/modula/v2/gallery/${gallery.id}/settings`) &&
				(response.request().method() === 'PATCH' ||
					response.request().headers()['x-http-method-override'] ===
						'PATCH') &&
				response.ok() &&
				(await response.json()).lightbox.showNavigation === enabled
		);
		await page
			.getByRole('switch', { name: 'Prev and next arrows', exact: true })
			.click();
		await saved;
		await expect(
			page.locator('.modula-gallery-takeover__topbar-save-status')
		).toHaveText('Saved');
	}
	await openEditor();
	for (const enabled of [false, true]) {
		await saveArrows(enabled);
		await openEditor();
		await expect(
			page.getByRole('switch', {
				name: 'Prev and next arrows',
				exact: true,
			})
		).toHaveAttribute('aria-checked', String(enabled));
		const visitor = await evidence.anonymous();
		try {
			const publicPage = await visitor.newPage();
			await publicPage.goto(catalog.pages.catalog);
			const root = publicPage.locator(`#modula-${gallery.id}`);
			await root.scrollIntoViewIfNeeded();
			await expect(root.locator('.modula-masonry-react')).toBeVisible();
			await imageLink(root, 2).click();
			const lightbox = publicPage.locator('.modula-fancybox-container');
			await expect(lightbox).toBeVisible();
			await expect(
				lightbox.locator(
					'.fancybox__slide.is-selected img:not(.is-clone)'
				)
			).toHaveAttribute('src', /image-3\.jpg/);
			await expect(
				lightbox.locator('.fancybox__carousel .is-arrow')
			).toHaveCount(enabled ? 2 : 0);
			await evidence.capture(
				publicPage,
				`saved-lightbox-arrows-${enabled}`
			);
			await publicPage.keyboard.press('Escape');
			await expect(lightbox).toHaveCount(0);
		} finally {
			await evidence.closeVisitor(visitor);
		}
	}
	await evidence.capture(page, 'lightbox-editor-preview');
	const layout = page.getByRole('button', {
		name: 'Open Layout settings',
		exact: true,
	});
	await layout.focus();
	await layout.press('Enter');
	await expect(preview).toHaveCount(0);
	await expect(layout).toBeFocused();
	await page
		.getByRole('button', { name: 'Gallery layout', exact: true })
		.click();
	const gutter = page.getByRole('spinbutton', { name: 'Value', exact: true });
	const starting = await gutter.inputValue();
	const next = starting === '20' ? '24' : '20';
	await gutter.fill(next);
	await gutter.press('Tab');
	await expect(
		page.locator('.modula-gallery-takeover__topbar-save-status')
	).toHaveText('Saved');
	await expect(page.locator('main .modula-masonry-react')).toHaveCSS(
		'gap',
		`${next}px`
	);
	await evidence.capture(
		page,
		'preview-after-lightbox-close-and-layout-edit'
	);
});

if (process.env.MODULA_E2E_MODE === 'pro') {
	for (const destroy of [false, true]) {
		test(`a deeplink waiting for its full catalog ${destroy ? 'cannot reopen a destroyed gallery' : 'opens the selected off-page image'}`, async ({
			evidence,
		}) => {
			const visitor = await evidence.anonymous();
			let release;
			const held = new Promise((resolve) => {
				release = resolve;
			});
			try {
				const page = await visitor.newPage();
				const gallery = catalog.galleries.lightboxCatalog;
				let requestedUrl;
				const scripts = [];
				page.on('request', (request) => {
					if (request.resourceType() === 'script') {
						scripts.push(request.url());
					}
				});
				await page.route(
					`**/modula/v2/gallery/${gallery.id}/items*`,
					async (route) => {
						const url = route.request().url();
						if (
							['1', 'true'].includes(
								new URL(url).searchParams.get('all')
							)
						) {
							requestedUrl = url;
							await held;
						}
						await route.continue();
					}
				);
				await page.goto(
					`${catalog.pages.lightboxCatalog}#e2egallery-${gallery.id}-5`
				);
				await expect.poll(() => Boolean(requestedUrl)).toBe(true);
				const root = page.locator(`#modula-${gallery.id}`);
				await expect(root.locator('.modula-item')).toHaveCount(2);
				expect(
					await page.evaluate(() => typeof window.ModulaFancybox)
				).toBe('undefined');
				const before = scripts.length;
				if (destroy) {
					await page.evaluate(
						(id) => window.ModulaGalleryDestroy(id),
						`modula-${gallery.id}`
					);
				}
				const response = page.waitForResponse(
					(entry) => entry.url() === requestedUrl && entry.ok()
				);
				release();
				await response;
				if (destroy) {
					await page.waitForTimeout(750);
					await expect(
						page.locator('.modula-fancybox-container')
					).toHaveCount(0);
					expect(scripts).toHaveLength(before);
				} else {
					const lightbox = page.locator('.modula-fancybox-container');
					await expect(lightbox).toBeVisible();
					await expect(
						lightbox.locator(
							'.fancybox__slide.is-selected img:not(.is-clone)'
						)
					).toHaveAttribute('src', /image-5\.jpg/);
					await page.keyboard.press('Escape');
					await expect(lightbox).toHaveCount(0);
				}
			} finally {
				release();
				await evidence.closeVisitor(visitor);
			}
		});
	}
}
