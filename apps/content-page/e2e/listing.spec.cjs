const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const buildPath = path.resolve(
	__dirname,
	'../../../.scratch/content-page/browser-build'
);
const visualsPath = path.resolve(
	__dirname,
	'../../../.scratch/content-page/visuals'
);

async function capture(page, name) {
	fs.mkdirSync(visualsPath, { recursive: true });
	await page.screenshot({
		path: path.join(visualsPath, `${name}.png`),
		animations: 'disabled',
	});
}

async function openListing(
	page,
	{
		save,
		listing,
		config = {},
		firstRow = {},
		secondRow = {},
		locale = {},
		savedView = {},
		globals = {},
	} = {}
) {
	const rows = [
		{
			id: 101,
			type: 'gallery',
			title: 'City lights',
			status: 'publish',
			slug: 'city-lights',
			date: '2001-07-15T14:35:27',
			timezone: 'Europe/Bucharest',
			isBeta: true,
			canEdit: true,
			canDelete: true,
			layoutLabel: 'Uniform grid',
			items: { images: 4, total: 4 },
			shortcode: '[modula id="101"]',
			editUrl: '/edit/101',
			viewUrl: 'https://modula.test/gallery/city-lights/',
			updatedAt: '2026-09-09T12:00:00',
		},
		{
			id: 102,
			type: 'album',
			title: 'Summer collection',
			status: 'draft',
			slug: 'summer',
			isBeta: false,
			canEdit: true,
			canDelete: true,
			layoutLabel: 'Grid',
			items: { galleries: 2, total: 2 },
			shortcode: '[modula-album id="102"]',
			editUrl: '/edit/102',
			updatedAt: '2026-09-08T12:00:00',
		},
	];
	Object.assign(rows[0], firstRow);
	Object.assign(rows[1], secondRow);
	await page.route('https://modula.test/**', async (route) => {
		const url = new URL(route.request().url());
		if (url.pathname === '/wp-components.css') {
			return route.fulfill({
				path: path.resolve(
					__dirname,
					'../../../node_modules/@wordpress/components/build-style/style.css'
				),
				contentType: 'text/css; charset=utf-8',
			});
		}
		if (url.pathname.startsWith('/assets/')) {
			const name = path.basename(url.pathname);
			return route.fulfill({
				path: path.join(buildPath, name),
				contentType: name.endsWith('.js')
					? 'application/javascript; charset=utf-8'
					: 'text/css; charset=utf-8',
			});
		}
		if (url.pathname === '/wp-json/modula/v2/listing/view') {
			return route.fulfill({ json: savedView });
		}
		if (url.pathname === '/wp-json/modula/v2/listing') {
			if (listing && (await listing(route, rows, url))) {
				return;
			}
			return route.fulfill({
				json: {
					rows,
					pagination: { total: 2, pages: 1, page: 1, perPage: 20 },
					totals: { rows: 2, items: 6 },
					sectionCounts: {
						all: 2,
						galleries: 1,
						albums: 1,
						proofing: 0,
					},
				},
			});
		}
		if (
			/^\/wp-json\/wp\/v2\/modula-(gallery|album)\/\d+$/.test(
				url.pathname
			)
		) {
			const changes = route.request().postDataJSON();
			if (save && (await save(route, changes))) {
				return;
			}
			const row = rows.find(
				(item) => item.id === Number(url.pathname.split('/').pop())
			);
			Object.assign(row, changes);
			return route.fulfill({
				json: {
					id: row.id,
					title: { rendered: row.title },
					slug: row.slug,
					status: row.status,
				},
			});
		}
		if (url.pathname.startsWith('/wp-json/')) {
			return route.fulfill({ json: {} });
		}
		const css = fs
			.readdirSync(buildPath)
			.filter((name) => name.endsWith('.css') && !name.includes('-rtl'));
		const bootstrap = {
			hasAlbums: true,
			isPro: true,
			canUseBulkEditor: true,
			standaloneUpsellUrl: 'https://modula.test/upgrade',
			extensionEntitlements: {
				'modula-standalone': { available: true, enabled: true },
			},
			...config,
		};
		return route.fulfill({
			contentType: 'text/html',
			body: `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/wp-components.css">${css.map((name) => `<link rel="stylesheet" href="/assets/${name}">`).join('')}<style>body{margin:0;background:#f0f0f1;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}</style></head><body><div id="modula-gallery-listing-root"></div><script>window.modulaListingTestLocale=${JSON.stringify(locale)};window.modulaGalleryListing=${JSON.stringify(bootstrap)};${Object.entries(
				globals
			)
				.map(
					([name, value]) =>
						`window.${name}=${JSON.stringify(value)};`
				)
				.join(
					''
				)}</script><script src="/assets/listing.js"></script></body></html>`,
		});
	});
	await page.goto('https://modula.test/');
	await expect(page.getByRole('row')).toHaveCount(3);
	return rows;
}

test('row shortcuts reveal without moving the row or its neighbors', async ({
	page,
}) => {
	await openListing(page);
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'City lights', exact: true }),
	});
	const nextRow = page.getByRole('row').filter({
		has: page.getByRole('link', {
			name: 'Summer collection',
			exact: true,
		}),
	});
	await page.mouse.move(0, 0);
	const before = await row.boundingBox();
	const nextBefore = await nextRow.boundingBox();
	await capture(page, 'listing-idle');
	await row.hover();
	await expect(
		row.getByRole('button', { name: 'Quick Edit', exact: true })
	).toBeVisible();
	expect(await row.boundingBox()).toEqual(before);
	expect(await nextRow.boundingBox()).toEqual(nextBefore);
	await capture(page, 'listing-hover');
});

for (const title of ['City lights', 'Summer collection']) {
	test(`saves title, status and slug for ${title} through the listing REST boundary`, async ({
		page,
	}) => {
		await openListing(page);
		const row = page.getByRole('row').filter({
			has: page.getByRole('link', { name: title, exact: true }),
		});
		await row.hover();
		await row
			.getByRole('button', { name: 'Quick Edit', exact: true })
			.click();
		const dialog = page.getByRole('dialog', {
			name: 'Quick edit',
			exact: true,
		});
		await dialog
			.getByRole('textbox', { name: 'Title', exact: true })
			.fill(`${title} revised`);
		await dialog
			.getByRole('combobox', { name: 'Status', exact: true })
			.selectOption('private');
		await dialog
			.getByRole('textbox', { name: 'URL slug', exact: true })
			.fill('revised-slug');
		await dialog.getByRole('button', { name: 'Save changes' }).click();
		await expect(dialog).toHaveCount(0);
		const updatedRow = page.getByRole('row').filter({
			has: page.getByRole('link', {
				name: `${title} revised`,
				exact: true,
			}),
		});
		await expect(
			updatedRow.getByText('Private', { exact: true })
		).toBeVisible();
		await updatedRow.hover();
		await updatedRow
			.getByRole('button', { name: 'Quick Edit', exact: true })
			.click();
		await expect(
			dialog.getByRole('textbox', { name: 'URL slug', exact: true })
		).toHaveValue('revised-slug');
	});
}

test('save errors preserve the draft, retry works, and pending saves cannot be dismissed or duplicated', async ({
	page,
}) => {
	let writes = 0;
	let releaseSave;
	const pending = new Promise((resolve) => {
		releaseSave = resolve;
	});
	await openListing(page, {
		save: async (route) => {
			writes++;
			if (writes === 1) {
				await route.fulfill({
					status: 500,
					json: {
						message: 'The server could not save this gallery.',
					},
				});
				return true;
			}
			await pending;
			return false;
		},
	});
	await page.getByRole('link', { name: 'City lights', exact: true }).focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	await dialog
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('Retry this title');
	await dialog.getByRole('button', { name: 'Save changes' }).click();
	await expect(dialog.getByRole('alert')).toHaveText(
		'The server could not save this gallery.'
	);
	await capture(page, 'modal-error');
	await expect(
		dialog.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('Retry this title');
	await dialog.getByRole('button', { name: 'Save changes' }).click();
	await expect(
		dialog.getByRole('button', { name: 'Saving…' })
	).toBeDisabled();
	await expect(
		dialog.getByRole('button', { name: 'Close', exact: true })
	).toBeDisabled();
	await expect(
		dialog.getByRole('button', { name: 'Cancel', exact: true })
	).toBeDisabled();
	await page.keyboard.press('Escape');
	await page.keyboard.press('Enter');
	await page.mouse.click(5, 5);
	await expect(dialog).toBeVisible();
	expect(writes).toBe(2);
	releaseSave();
	await expect(dialog).toHaveCount(0);
	await expect(
		page.getByRole('link', { name: 'Retry this title', exact: true })
	).toBeVisible();
});

test('Quick edit opens a focused modal and leaves the listing row intact', async ({
	page,
}) => {
	await openListing(page);
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'City lights', exact: true }),
	});
	await row.hover();
	const before = await row.boundingBox();
	const trigger = row.getByRole('button', {
		name: 'Quick Edit',
		exact: true,
	});
	await trigger.click();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	await expect(dialog).toBeVisible();
	await expect(
		dialog.getByRole('textbox', { name: 'Title', exact: true })
	).toBeFocused();
	await expect(
		dialog.getByRole('button', { name: 'Save changes' })
	).toBeDisabled();
	await capture(page, 'modal-desktop');
	// Use the physical table here: the accessible tree correctly hides it during editing.
	expect(await page.locator('tbody tr').first().boundingBox()).toEqual(
		before
	);
	await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
	await expect(dialog).toHaveCount(0);
	await expect(trigger).toBeFocused();
});

test('dirty dismissal retains edits until the user explicitly discards them', async ({
	page,
}) => {
	await openListing(page);
	await page.getByRole('link', { name: 'City lights', exact: true }).focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	await dialog
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('New city title');
	await page.keyboard.press('Escape');
	await expect(
		dialog.getByRole('button', { name: 'Keep editing', exact: true })
	).toBeFocused();
	await capture(page, 'modal-discard');
	await page.keyboard.press('Escape');
	await expect(
		dialog.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('New city title');
	await expect(
		dialog.getByRole('textbox', { name: 'Title', exact: true })
	).toBeFocused();
	await dialog.getByRole('button', { name: 'Close', exact: true }).click();
	await dialog
		.getByRole('button', { name: 'Keep editing', exact: true })
		.click();
	await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
	await dialog
		.getByRole('button', { name: 'Discard changes', exact: true })
		.click();
	await expect(dialog).toHaveCount(0);
	await expect(
		page.getByRole('link', { name: 'City lights', exact: true })
	).toBeVisible();
});

test('background refresh preserves dirty fields and modal focus stays contained', async ({
	page,
	context,
}) => {
	const rows = await openListing(page);
	await page.getByRole('link', { name: 'City lights', exact: true }).focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	await dialog
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('My unsaved title');
	rows[0].title = 'Background update';
	await context.setOffline(true);
	await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
	const refresh = page.waitForResponse((response) =>
		response.url().includes('/wp-json/modula/v2/listing?')
	);
	await context.setOffline(false);
	await refresh;
	await expect(
		dialog.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('My unsaved title');
	await expect(
		dialog.getByText('City lights', { exact: true })
	).toBeVisible();
	for (let step = 0; step < 10; step++) {
		await page.keyboard.press('Tab');
		expect(
			await dialog.evaluate((element) =>
				element.contains(document.activeElement)
			)
		).toBe(true);
	}
	await page.mouse.click(5, 5);
	await expect(dialog).toBeVisible();
	await expect(page.getByRole('searchbox')).toHaveCount(0);
});

test('View saved page keeps saved public state and Standalone access policy', async ({
	page,
}) => {
	await openListing(page, {
		config: { isPro: false, extensionEntitlements: {} },
	});
	await page.getByRole('link', { name: 'City lights', exact: true }).focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	const savedPage = dialog.getByRole('link', { name: /View saved page/ });
	await expect(savedPage).toHaveAttribute(
		'href',
		'https://modula.test/upgrade'
	);
	await expect(savedPage).toContainText('Pro');
	await dialog
		.getByRole('textbox', { name: 'URL slug', exact: true })
		.fill('not-saved');
	await dialog
		.getByRole('combobox', { name: 'Status', exact: true })
		.selectOption('draft');
	await expect(savedPage).toHaveAttribute(
		'href',
		'https://modula.test/upgrade'
	);
	await expect(
		dialog.getByText('Saved URL:', { exact: false })
	).toContainText('/gallery/city-lights/');
});

test('touch shortcuts and narrow modal remain usable with a short viewport', async ({
	browser,
}) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		reducedMotion: 'reduce',
	});
	const page = await context.newPage();
	await openListing(page);
	const trigger = page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first();
	await expect(trigger).toBeVisible();
	expect((await trigger.boundingBox()).height).toBeGreaterThanOrEqual(44);
	await trigger.tap();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	await expect(dialog).toBeVisible();
	const input = dialog.getByRole('textbox', { name: 'Title', exact: true });
	await input.fill(
		'A long translated gallery title that should fit without making the modal overflow'
	);
	await capture(page, 'modal-touch');
	expect((await dialog.boundingBox()).width).toBeLessThanOrEqual(358);
	expect(
		await dialog.evaluate(
			(element) => element.scrollWidth <= element.clientWidth
		)
	).toBe(true);
	await page.setViewportSize({ width: 390, height: 420 });
	await capture(page, 'modal-short-viewport');
	await expect(
		dialog.getByRole('button', { name: 'Save changes' })
	).toBeInViewport();
	await expect(
		dialog.getByRole('button', { name: 'Close', exact: true })
	).toBeInViewport();
	await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
	await expect(
		dialog.getByRole('button', { name: 'Keep editing' })
	).toBeInViewport();
	await capture(page, 'modal-touch-discard');
	await dialog.getByRole('button', { name: 'Keep editing' }).click();
	await page.route('**/wp-json/wp/v2/modula-gallery/101*', (route) =>
		route.fulfill({
			status: 500,
			contentType: 'application/json',
			body: JSON.stringify({
				message: 'The server could not save this gallery.',
			}),
		})
	);
	await dialog.getByRole('button', { name: 'Save changes' }).click();
	await expect(dialog.getByRole('alert')).toContainText(
		'The server could not save this gallery.'
	);
	await dialog.getByRole('alert').scrollIntoViewIfNeeded();
	await capture(page, 'modal-touch-error');
	await expect(
		dialog.getByRole('button', { name: 'Save changes' })
	).toBeInViewport();
	await context.close();
});

test('saved identity and Title preserve literal entity text consistently', async ({
	page,
}) => {
	await openListing(page, { firstRow: { title: 'Rock &amp;amp; Roll' } });
	await page
		.getByRole('link', { name: 'Rock &amp; Roll', exact: true })
		.focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'Quick edit',
		exact: true,
	});
	await expect(
		dialog.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('Rock &amp; Roll');
	await expect(
		dialog.getByText('Rock &amp; Roll', { exact: true })
	).toBeVisible();
});

test('long translated shortcuts wrap without hover shifts', async ({
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 900 });
	await openListing(page, {
		locale: {
			'': { domain: 'modula-best-grid-gallery', lang: 'de' },
			Edit: ['Galerie bearbeiten'],
			'Quick Edit': ['Schnellbearbeitung öffnen'],
			'Bulk Editor': ['Bildinformationen bearbeiten'],
			Trash: ['In Papierkorb verschieben'],
		},
	});
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'City lights', exact: true }),
	});
	await page.mouse.move(0, 0);
	const before = await row.boundingBox();
	await row.hover();
	await expect(
		row.getByRole('button', {
			name: 'Schnellbearbeitung öffnen',
			exact: true,
		})
	).toBeVisible();
	expect(await row.boundingBox()).toEqual(before);
	await capture(page, 'listing-translated');
});

for (const name of ['City lights', 'Summer collection']) {
	test(`03: filtered saved ${name} is removed with useful focus`, async ({
		page,
	}) => {
		await openListing(page, {
			secondRow: { status: 'publish' },
			listing: async (route, rows, url) => {
				const visible = rows.filter(
					(row) =>
						!url.searchParams.get('status') ||
						row.status === url.searchParams.get('status')
				);
				await route.fulfill({
					json: {
						rows: visible,
						pagination: {
							total: visible.length,
							pages: 1,
							page: 1,
							perPage: 20,
						},
						totals: { rows: visible.length, items: 6 },
					},
				});
				return true;
			},
		});
		await page
			.getByRole('button', { name: 'Published', exact: true })
			.click();
		await page
			.getByRole('menuitemradio', { name: 'Published', exact: true })
			.click();
		const row = page
			.getByRole('row')
			.filter({ has: page.getByRole('link', { name, exact: true }) });
		await row.hover();
		await row
			.getByRole('button', { name: 'Quick Edit', exact: true })
			.click();
		await page
			.getByRole('combobox', { name: 'Status', exact: true })
			.selectOption('draft');
		await page.getByRole('button', { name: 'Save changes' }).click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.getByRole('link', { name, exact: true })).toHaveCount(
			0
		);
		await expect(
			page
				.locator('.components-notice__content')
				.getByText(
					'Changes saved. This item no longer matches the status filter.',
					{ exact: true }
				)
		).toBeVisible();
		await expect(page.getByRole('searchbox')).toBeFocused();
	});
}

test('03: unsupported status is preserved and canonical server values determine sorted rows and saved URL', async ({
	page,
}) => {
	let writes = 0;
	await openListing(page, {
		firstRow: { status: 'pending' },
		save: async (route, changes) => {
			expect(changes).not.toHaveProperty('status');
			writes++;
			changes.title = 'Canonical title';
			changes.slug = 'canonical-slug';
			changes.viewUrl = 'https://modula.test/gallery/canonical-slug/';
			return false;
		},
		listing: async (route, rows) => {
			if (!writes) return false;
			await route.fulfill({
				json: {
					rows: [...rows].reverse(),
					pagination: { total: 2, pages: 1, page: 1, perPage: 20 },
					totals: { rows: 2, items: 6 },
				},
			});
			return true;
		},
	});
	await page.getByRole('link', { name: 'City lights', exact: true }).focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	await expect(
		page.getByRole('textbox', { name: 'Status', exact: true })
	).toHaveValue('pending');
	await expect(
		page.getByRole('textbox', { name: 'Status', exact: true })
	).toHaveAttribute('readonly', '');
	await page
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('Draft input');
	await page.getByRole('button', { name: 'Save changes' }).click();
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', {
			name: 'Canonical title',
			exact: true,
		}),
	});
	await expect(
		row.getByRole('button', { name: 'Quick Edit', exact: true })
	).toBeFocused();
	await expect(page.getByRole('row').last()).toContainText('Canonical title');
	await row.getByRole('button', { name: 'Quick Edit', exact: true }).click();
	await expect(
		page.getByRole('textbox', { name: 'URL slug', exact: true })
	).toHaveValue('canonical-slug');
	await expect(page.getByText('Saved URL:', { exact: false })).toContainText(
		'/gallery/canonical-slug/'
	);
	await expect(
		page.getByRole('link', { name: /View saved page/ })
	).toHaveCount(0);
});

test('03: refresh failure retries only the read and page movement is not blamed on filters', async ({
	page,
}) => {
	let writes = 0;
	let failRefresh = true;
	await openListing(page, {
		save: async () => {
			writes++;
			return false;
		},
		listing: async (route, rows) => {
			if (!writes) return false;
			await route.fulfill(
				failRefresh
					? { status: 500, json: { message: 'Refresh unavailable' } }
					: {
							json: {
								rows: rows.slice(1),
								pagination: {
									total: 2,
									pages: 2,
									page: 1,
									perPage: 1,
								},
								totals: { rows: 2, items: 6 },
							},
						}
			);
			return true;
		},
	});
	await page.getByRole('link', { name: 'City lights', exact: true }).focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.first()
		.click();
	await page
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('Moved title');
	await page.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(
		page
			.locator('.components-notice__content')
			.getByText(
				'Changes saved, but the listing could not be refreshed. Refresh the listing to see the saved values.',
				{ exact: true }
			)
	).toBeVisible();
	failRefresh = false;
	await page
		.getByRole('button', { name: 'Refresh listing', exact: true })
		.click();
	await expect(
		page
			.locator('.components-notice__content')
			.getByText(
				'Changes saved. This item is not visible in the current listing view.',
				{ exact: true }
			)
	).toBeVisible();
	await expect(page.getByRole('searchbox')).toBeFocused();
	expect(writes).toBe(1);
});

test('publication date uses site time, survives errors and supports discard without album expansion', async ({
	page,
}) => {
	let attempts = 0;
	const writes = [];
	await openListing(page, {
		save: async (route, changes) => {
			writes.push(changes);
			if (++attempts === 1) {
				await route.fulfill({
					status: 500,
					json: { message: 'Date save failed' },
				});
				return true;
			}
		},
	});
	const open = async () => {
		await page
			.getByRole('link', { name: 'City lights', exact: true })
			.focus();
		await page
			.getByRole('button', { name: 'Quick Edit', exact: true })
			.first()
			.click();
		return page.getByRole('dialog', { name: 'Quick edit', exact: true });
	};
	let dialog = await open();
	await expect(
		dialog.getByLabel('Publication date', { exact: true })
	).toHaveValue('2001-07-15T14:35:27');
	await expect(
		dialog.getByText(/Site timezone: Europe\/Bucharest/)
	).toBeVisible();
	await dialog
		.getByLabel('Publication date', { exact: true })
		.fill('1942-08-17T13:24:37');
	await dialog
		.getByRole('button', { name: 'Save changes', exact: true })
		.click();
	await expect(dialog.getByRole('alert')).toHaveText('Date save failed');
	await expect(
		dialog.getByLabel('Publication date', { exact: true })
	).toHaveValue('1942-08-17T13:24:37');
	await dialog
		.getByRole('button', { name: 'Save changes', exact: true })
		.click();
	await expect(dialog).toHaveCount(0);
	expect(writes).toEqual([
		{ date: '1942-08-17T13:24:37' },
		{ date: '1942-08-17T13:24:37' },
	]);
	dialog = await open();
	await expect(
		dialog.getByLabel('Publication date', { exact: true })
	).toHaveValue('1942-08-17T13:24:37');
	await dialog
		.getByLabel('Publication date', { exact: true })
		.fill('2050-01-01T12:00');
	await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
	await dialog
		.getByRole('button', { name: 'Discard changes', exact: true })
		.click();
	dialog = await open();
	await expect(
		dialog.getByLabel('Publication date', { exact: true })
	).toHaveValue('1942-08-17T13:24:37');
	await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
	await page
		.getByRole('link', { name: 'Summer collection', exact: true })
		.focus();
	await page
		.getByRole('button', { name: 'Quick Edit', exact: true })
		.nth(1)
		.click();
	await expect(
		page.getByLabel('Publication date', { exact: true })
	).toHaveCount(0);
});

// New gallery editor choice + New from preset (default-preset ticket 01).
const createConfig = {
	postNewUrl:
		'https://modula.test/wp-admin/post-new.php?post_type=modula-gallery',
	createGalleryNonce: 'gallery-nonce',
	settingsUrl:
		'https://modula.test/wp-admin/edit.php?post_type=modula-gallery&page=modula&section=galleries',
};
const presetConfig = {
	...createConfig,
	galleryPresets: [
		{ id: 12, title: 'Portfolio grid', summary: '3 columns · 15px' },
		{ id: 30, title: 'Wedding masonry' },
	],
	// wp_localize_script() stringifies top-level scalars.
	defaultGalleryPresetId: '12',
};

async function openNewGalleryChoice(page) {
	await page
		.getByRole('button', { name: 'New gallery', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'The editor, rebuilt from scratch',
	});
	await expect(dialog).toBeVisible();
	return dialog;
}

/**
 * Click inside the modal and return the post-new create URL it navigates to.
 *
 * @param {import('@playwright/test').Page} page  Page.
 * @param {() => Promise<void>}             click Click that starts the create.
 * @return {Promise<URL>} Create URL.
 */
async function createUrlAfter(page, click) {
	const request = page.waitForRequest((req) =>
		req.url().includes('/wp-admin/post-new.php')
	);
	await click();
	return new URL((await request).url());
}

test('New gallery editor choice stays plain without presets', async ({
	page,
}) => {
	await openListing(page, { config: createConfig });
	const dialog = await openNewGalleryChoice(page);
	await expect(
		dialog.getByRole('button', { name: /choose a starting preset/ })
	).toHaveCount(0);
	await expect(dialog.getByText('New gallery starts from')).toHaveCount(0);

	const url = await createUrlAfter(page, () =>
		dialog.getByRole('button', { name: 'Try the new editor' }).click()
	);
	expect(url.searchParams.get('modula_editor')).toBe('beta');
	expect(url.searchParams.has('modula_preset')).toBe(false);
});

test('New from preset arrows list presets, mark the default and keep the main click on it', async ({
	page,
}) => {
	await openListing(page, { config: presetConfig });
	const dialog = await openNewGalleryChoice(page);
	await expect(
		dialog.getByText(
			'New gallery starts from Portfolio grid, your default preset.'
		)
	).toBeVisible();

	await dialog
		.getByRole('button', { name: 'New editor: choose a starting preset' })
		.click();
	const menu = page.locator('.modula-editor-choice-modal__start-menu');
	await expect(menu.getByText('New editor: start from')).toBeVisible();
	await expect(
		menu.getByRole('menuitem', { name: /^Portfolio grid/ })
	).toContainText('Default · 3 columns · 15px');
	await expect(
		menu.getByRole('menuitem', { name: /^Wedding masonry/ })
	).toBeVisible();
	await expect(menu.getByRole('menuitem', { name: /^Blank/ })).toBeVisible();
	await expect(
		menu.getByRole('menuitem', {
			name: 'Choose the default preset in Settings',
		})
	).toBeVisible();
	await capture(page, 'new-from-preset-menu');

	// Esc closes the menu first; the modal stays open.
	await page.keyboard.press('Escape');
	await expect(menu).toHaveCount(0);
	await expect(dialog).toBeVisible();

	const url = await createUrlAfter(page, () =>
		dialog.getByRole('button', { name: 'Try the new editor' }).click()
	);
	expect(url.searchParams.get('modula_editor')).toBe('beta');
	expect(url.searchParams.has('modula_preset')).toBe(false);
});

for (const [label, pick, expected] of [
	[
		'new editor preset',
		{
			arrow: 'New editor: choose a starting preset',
			item: /^Wedding masonry/,
		},
		{ modula_editor: 'beta', modula_preset: '30' },
	],
	[
		'new editor Blank',
		{ arrow: 'New editor: choose a starting preset', item: /^Blank/ },
		{ modula_editor: 'beta', modula_preset: 'blank' },
	],
	[
		'classic preset',
		{
			arrow: 'Classic editor: choose a starting preset',
			item: /^Portfolio grid/,
		},
		{ modula_editor: 'classic', modula_default: '12' },
	],
]) {
	test(`New from preset ${label} creates with the matching URL arg`, async ({
		page,
	}) => {
		await openListing(page, { config: presetConfig });
		const dialog = await openNewGalleryChoice(page);
		await dialog.getByRole('button', { name: pick.arrow }).click();
		const url = await createUrlAfter(page, () =>
			page
				.locator('.modula-editor-choice-modal__start-menu')
				.getByRole('menuitem', { name: pick.item })
				.click()
		);
		for (const [key, value] of Object.entries(expected)) {
			expect(url.searchParams.get(key)).toBe(value);
		}
		expect(url.searchParams.get('_wpnonce')).toBe('gallery-nonce');
		const other =
			'beta' === expected.modula_editor
				? 'modula_default'
				: 'modula_preset';
		expect(url.searchParams.has(other)).toBe(false);
	});
}

test('New album editor choice never offers New from preset', async ({
	page,
}) => {
	await openListing(page, {
		config: {
			...presetConfig,
			canCreateAlbum: true,
			albumTakeoverAvailable: true,
			newAlbumUrl:
				'https://modula.test/wp-admin/post-new.php?post_type=modula-album',
		},
	});
	await page
		.getByRole('button', { name: 'New album', exact: true })
		.first()
		.click();
	const dialog = page.getByRole('dialog', {
		name: 'The editor, rebuilt from scratch',
	});
	await expect(dialog).toBeVisible();
	await expect(
		dialog.getByRole('button', { name: /choose a starting preset/ })
	).toHaveCount(0);
	await expect(dialog.getByText('New gallery starts from')).toHaveCount(0);
});

// Content header and content sections (content-page ticket 06).
const proSectionsConfig = {
	...createConfig,
	canCreateAlbum: true,
	newAlbumUrl:
		'https://modula.test/wp-admin/post-new.php?post_type=modula-album',
	presetsUrl:
		'https://modula.test/wp-admin/edit.php?post_type=modula-defaults',
	presetsCount: 4,
	licensesUrl:
		'https://modula.test/wp-admin/edit.php?post_type=modula-image-license',
	licensesCount: 2,
};
const liteSectionsConfig = {
	...createConfig,
	isPro: false,
	hasAlbums: false,
	upgradeUrl: 'https://modula.test/pricing',
	sectionImagesUrl: 'https://modula.test/images/',
};

/**
 * @param {import('@playwright/test').Page} page Page.
 * @return {import('@playwright/test').Locator} The content sections row.
 */
function sectionTabs(page) {
	return page.getByRole('navigation', { name: 'Content sections' });
}

/**
 * Waits for the next GET /listing and returns its query args.
 *
 * @param {import('@playwright/test').Page} page  Page.
 * @param {() => Promise<void>}             click Action that changes the list.
 * @return {Promise<URLSearchParams>} Query args.
 */
async function listingArgsAfter(page, click) {
	const request = page.waitForRequest(
		(req) =>
			'GET' === req.method() &&
			new URL(req.url()).pathname === '/wp-json/modula/v2/listing'
	);
	await click();
	return new URL((await request).url()).searchParams;
}

test('Pro: Content header and the six sections with counts', async ({
	page,
}) => {
	await openListing(page, {
		config: proSectionsConfig,
		listing: async (route, rows) => {
			await route.fulfill({
				json: {
					rows,
					pagination: { total: 2, pages: 1, page: 1, perPage: 20 },
					totals: { rows: 2, items: 6 },
					sectionCounts: {
						all: 33,
						galleries: 30,
						albums: 3,
						proofing: 2,
					},
				},
			});
			return true;
		},
	});

	await expect(
		page.getByRole('heading', { level: 1, name: 'Content' })
	).toBeVisible();
	await expect(
		page.getByRole('button', { name: 'New album', exact: true })
	).toBeVisible();
	await expect(
		page.getByRole('button', { name: 'New gallery', exact: true })
	).toBeVisible();

	const tabs = sectionTabs(page);
	await expect(tabs.getByRole('button')).toHaveText([
		'All(33)',
		'Galleries(30)',
		'Albums(3)',
		'Proofing(2)',
	]);
	await expect(tabs.getByRole('link')).toHaveText([
		'Presets(4)',
		'Licenses(2)',
	]);
	await expect(tabs.getByRole('link', { name: /^Presets/ })).toHaveAttribute(
		'href',
		proSectionsConfig.presetsUrl
	);
	await expect(tabs.getByRole('button', { name: /^All/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await capture(page, 'content-header-pro');
});

test('Pro: a section lists its rows, is saved with the view and sets the New buttons', async ({
	page,
}) => {
	await openListing(page, { config: proSectionsConfig });
	const tabs = sectionTabs(page);

	const savedView = page.waitForRequest(
		(req) =>
			'POST' === req.method() &&
			new URL(req.url()).pathname === '/wp-json/modula/v2/listing/view'
	);
	const args = await listingArgsAfter(page, () =>
		tabs.getByRole('button', { name: /^Albums/ }).click()
	);
	expect(args.get('section')).toBe('albums');
	expect(args.get('page')).toBe('1');
	expect((await savedView).postDataJSON().section).toBe('albums');
	await expect(tabs.getByRole('button', { name: /^Albums/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
	// Albums: New album only.
	await expect(
		page.getByRole('button', { name: 'New album', exact: true })
	).toBeVisible();
	await expect(
		page.getByRole('button', { name: 'New gallery', exact: true })
	).toHaveCount(0);

	// Proofing: no New button.
	const proofing = await listingArgsAfter(page, () =>
		tabs.getByRole('button', { name: /^Proofing/ }).click()
	);
	expect(proofing.get('section')).toBe('proofing');
	await expect(page.getByRole('button', { name: /^New / })).toHaveCount(0);

	// All sends no section.
	const all = await listingArgsAfter(page, () =>
		tabs.getByRole('button', { name: /^All/ }).click()
	);
	expect(all.has('section')).toBe(false);
});

test('Pro: the saved section opens; Albums is gone without the album CPT', async ({
	page,
}) => {
	const requested = [];
	page.on('request', (req) => {
		const url = new URL(req.url());
		if (url.pathname === '/wp-json/modula/v2/listing') {
			requested.push(url.searchParams.get('section'));
		}
	});
	await openListing(page, {
		config: proSectionsConfig,
		savedView: { section: 'proofing' },
	});
	await expect(
		sectionTabs(page).getByRole('button', { name: /^Proofing/ })
	).toHaveAttribute('aria-current', 'page');
	expect(requested).toContain('proofing');

	await page.unrouteAll({ behavior: 'ignoreErrors' });
	requested.length = 0;
	await openListing(page, {
		config: { ...proSectionsConfig, hasAlbums: false },
		savedView: { section: 'albums' },
	});
	await expect(
		sectionTabs(page).getByRole('button', { name: /^Albums/ })
	).toHaveCount(0);
	await expect(
		sectionTabs(page).getByRole('button', { name: /^All/ })
	).toHaveAttribute('aria-current', 'page');
	expect(requested).not.toContain('albums');
});

for (const [name, plan, title] of [
	['Albums', 'Trio', 'Group your galleries into albums'],
	['Proofing', 'Business', 'Let clients pick their favorite photos'],
	['Presets', 'Business', 'Start every gallery from saved settings'],
	['Licenses', 'Trio', 'Sell licenses for your photos'],
]) {
	test(`Lite: ${name} shows its section upsell in place of the list`, async ({
		page,
	}) => {
		await openListing(page, { config: liteSectionsConfig });
		const tabs = sectionTabs(page);
		const tab = tabs.getByRole('button', { name: `${name} PRO` });
		await expect(tab).toBeVisible();

		await tab.click();
		await expect(tab).toHaveAttribute('aria-current', 'page');
		const upsell = page.getByRole('region', { name: title });
		await expect(upsell).toBeVisible();
		await expect(upsell.getByText(`Included in ${plan}`)).toBeVisible();
		const upgrade = upsell.getByRole('link', {
			name: new RegExp(`^Get ${plan}`),
		});
		await expect(upgrade).toHaveAttribute(
			'href',
			liteSectionsConfig.upgradeUrl
		);
		await expect(upgrade).toHaveAttribute('target', '_blank');
		await expect(page.getByRole('row')).toHaveCount(0);
		// The upsell sections offer no New button.
		await expect(page.getByRole('button', { name: /^New / })).toHaveCount(
			0
		);
		await capture(page, `content-lite-upsell-${name.toLowerCase()}`);

		// Galleries brings the list back.
		await tabs.getByRole('button', { name: /^Galleries/ }).click();
		await expect(upsell).toHaveCount(0);
		await expect(page.getByRole('row')).toHaveCount(3);
	});
}

test('Lite: New album carries the PRO pill and opens the Albums upsell, not a create flow', async ({
	page,
}) => {
	const created = [];
	page.on('request', (req) => {
		if (req.url().includes('post-new.php')) {
			created.push(req.url());
		}
	});
	await openListing(page, { config: liteSectionsConfig });

	await expect(
		sectionTabs(page).getByRole('button', { name: /^All/ })
	).toHaveText('All(2)');
	await page.getByRole('button', { name: 'New album PRO' }).click();
	await expect(
		sectionTabs(page).getByRole('button', { name: 'Albums PRO' })
	).toHaveAttribute('aria-current', 'page');
	await expect(
		page.getByRole('region', { name: 'Group your galleries into albums' })
	).toBeVisible();
	await expect(
		page.getByRole('dialog', { name: 'The editor, rebuilt from scratch' })
	).toHaveCount(0);
	expect(created).toEqual([]);
});

test('Lite: New gallery opens the editor choice', async ({ page }) => {
	await openListing(page, { config: liteSectionsConfig });
	const dialog = await openNewGalleryChoice(page);
	await expect(dialog).toBeVisible();
});

test('the notifications bell shows when its avatar is printed', async ({
	page,
}) => {
	await openListing(page, {
		config: proSectionsConfig,
		globals: {
			modulaContentPageNotifications: {
				iconUrl: 'https://modula.test/images/bear.jpg',
			},
		},
	});
	await expect(
		page.getByRole('button', { name: /^Notifications/ })
	).toBeVisible();
});
