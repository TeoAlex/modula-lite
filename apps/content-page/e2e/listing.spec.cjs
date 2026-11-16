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
			productType: 'gallery:grid',
			productTypeName: 'Uniform grid',
			cover: { url: '', isVideo: false },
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
			productType: 'album:grid',
			productTypeName: 'Grid',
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
			body: `<!doctype html><html><head><meta charset="utf-8">${css.map((name) => `<link rel="stylesheet" href="/assets/${name}">`).join('')}<style>body{margin:0;background:#f0f0f1;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}</style></head><body><div id="modula-gallery-listing-root"></div><script>window.modulaListingTestLocale=${JSON.stringify(locale)};window.modulaGalleryListing=${JSON.stringify(bootstrap)};${Object.entries(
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

/**
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          label Segment label, without its count.
 * @return {import('@playwright/test').Locator} The status segment button.
 */
function statusSegment(page, label) {
	return page
		.getByRole('group', { name: 'Status', exact: true })
		.getByRole('button', { name: new RegExp(`^${label}`) });
}

/**
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          title The row's title as listed.
 * @return {import('@playwright/test').Locator} The row's Quick edit panel.
 */
function quickEditPanel(page, title) {
	return page.getByRole('form', {
		name: `Quick edit ${title}`,
		exact: true,
	});
}

/**
 * Opens Quick edit from the row's hover actions, by keyboard focus.
 *
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          title The row's title as listed.
 * @return {Promise<import('@playwright/test').Locator>} The panel.
 */
async function openQuickEdit(page, title) {
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', { name: title, exact: true }),
	});
	await row.getByRole('link', { name: title, exact: true }).focus();
	await row.getByRole('button', { name: 'Quick Edit', exact: true }).click();
	const panel = quickEditPanel(page, title);
	await expect(panel).toBeVisible();
	return panel;
}

/**
 * Picks a status from the panel's Status menu select.
 *
 * @param {import('@playwright/test').Locator} panel The Quick edit panel.
 * @param {string}                             label Published, Draft or Private.
 */
async function pickQuickEditStatus(panel, label) {
	await panel.getByRole('button', { name: /^Status/ }).click();
	await panel
		.page()
		.getByRole('menuitemradio', { name: label, exact: true })
		.click();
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
		const panel = quickEditPanel(page, title);
		await panel
			.getByRole('textbox', { name: 'Title', exact: true })
			.fill(`${title} revised`);
		await pickQuickEditStatus(panel, 'Private');
		await expect(
			panel.getByRole('button', { name: /^Status/ })
		).toContainText('Private');
		await panel
			.getByRole('textbox', { name: 'Link', exact: true })
			.fill('revised-slug');
		await panel.getByRole('button', { name: 'Save changes' }).click();
		await expect(panel).toHaveCount(0);
		await expect(
			page.getByRole('status').getByText('Changes saved.', {
				exact: true,
			})
		).toBeVisible();
		const updatedRow = page.getByRole('row').filter({
			has: page.getByRole('link', {
				name: `${title} revised`,
				exact: true,
			}),
		});
		await expect(
			updatedRow.getByText('Private', { exact: true })
		).toBeVisible();
		const reopened = await openQuickEdit(page, `${title} revised`);
		await expect(
			reopened.getByRole('textbox', { name: 'Link', exact: true })
		).toHaveValue('revised-slug');
	});
}

test('08: save errors show in the panel and keep the draft, retry works, and a pending save cannot be closed or repeated', async ({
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
	const panel = await openQuickEdit(page, 'City lights');
	await panel
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('Retry this title');
	await panel.getByRole('button', { name: 'Save changes' }).click();
	await expect(panel.getByRole('alert')).toHaveText(
		'The server could not save this gallery.'
	);
	await capture(page, 'quick-edit-error');
	await expect(
		panel.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('Retry this title');
	await panel.getByRole('button', { name: 'Save changes' }).click();
	await expect(panel.getByRole('button', { name: 'Saving…' })).toBeDisabled();
	await expect(
		panel.getByRole('button', { name: 'Cancel', exact: true })
	).toBeDisabled();
	await expect(panel.getByRole('alert')).toHaveCount(0);
	await page.keyboard.press('Escape');
	await page.keyboard.press('Enter');
	await page.mouse.click(5, 5);
	await expect(panel).toBeVisible();
	expect(writes).toBe(2);
	releaseSave();
	await expect(panel).toHaveCount(0);
	await expect(
		page.getByRole('link', { name: 'Retry this title', exact: true })
	).toBeVisible();
	await expect(
		page.getByRole('status').getByText('Changes saved.', { exact: true })
	).toBeVisible();
});

test('08: Quick edit opens under its row with the title focused and leaves the row intact', async ({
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
	const panel = quickEditPanel(page, 'City lights');
	await expect(panel).toBeVisible();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(
		panel.getByRole('textbox', { name: 'Title', exact: true })
	).toBeFocused();
	await expect(
		panel.getByRole('button', { name: 'Save changes' })
	).toBeDisabled();
	// The panel sits in the table row right under its listing row.
	expect(
		await panel.evaluate(
			(element) =>
				element.closest('tr').previousElementSibling.textContent
		)
	).toContain('City lights');
	expect(await row.boundingBox()).toEqual(before);
	await capture(page, 'quick-edit-desktop');
	await panel.getByRole('button', { name: 'Cancel', exact: true }).click();
	await expect(panel).toHaveCount(0);
	await expect(trigger).toBeFocused();
});

test('08: Escape closes without asking, drops the draft and returns focus to Quick Edit', async ({
	page,
}) => {
	await openListing(page);
	let panel = await openQuickEdit(page, 'City lights');
	await panel
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('New city title');
	await page.keyboard.press('Escape');
	await expect(panel).toHaveCount(0);
	await expect(
		page
			.getByRole('row')
			.filter({
				has: page.getByRole('link', {
					name: 'City lights',
					exact: true,
				}),
			})
			.getByRole('button', { name: 'Quick Edit', exact: true })
	).toBeFocused();
	panel = await openQuickEdit(page, 'City lights');
	await expect(
		panel.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('City lights');
	// Escape in the open Status menu closes only the menu.
	await panel.getByRole('button', { name: /^Status/ }).click();
	await expect(page.getByRole('menu')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(panel).toBeVisible();
});

test('08: only one Quick edit panel is open at a time', async ({ page }) => {
	await openListing(page);
	await openQuickEdit(page, 'City lights');
	await openQuickEdit(page, 'Summer collection');
	await expect(page.getByRole('form', { name: /^Quick edit/ })).toHaveCount(
		1
	);
	await expect(quickEditPanel(page, 'City lights')).toHaveCount(0);
});

test('background refresh preserves the draft in the open panel', async ({
	page,
	context,
}) => {
	const rows = await openListing(page);
	const panel = await openQuickEdit(page, 'City lights');
	await panel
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
	// The panel keeps the row it opened on, not the refreshed title.
	await expect(panel).toBeVisible();
	await expect(
		panel.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('My unsaved title');
});

test('08: Link shows the permalink prefix before the slug', async ({
	page,
}) => {
	await openListing(page, {
		firstRow: {
			permalinkPrefix: 'https://modula.test/gallery/',
			permalinkSuffix: '/',
		},
	});
	const panel = await openQuickEdit(page, 'City lights');
	const link = panel.getByRole('textbox', { name: 'Link', exact: true });
	await expect(link).toHaveValue('city-lights');
	await expect(link).toHaveAccessibleDescription('modula.test/gallery/');
});

test('touch shortcuts and the narrow Quick edit panel remain usable', async ({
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
	const panel = quickEditPanel(page, 'City lights');
	await expect(panel).toBeVisible();
	const input = panel.getByRole('textbox', { name: 'Title', exact: true });
	await input.fill(
		'A long translated gallery title that should fit without making the panel overflow'
	);
	await capture(page, 'quick-edit-touch');
	expect(
		await panel.evaluate(
			(element) => element.scrollWidth <= element.clientWidth
		)
	).toBe(true);
	await page.route('**/wp-json/wp/v2/modula-gallery/101*', (route) =>
		route.fulfill({
			status: 500,
			contentType: 'application/json',
			body: JSON.stringify({
				message: 'The server could not save this gallery.',
			}),
		})
	);
	await panel.getByRole('button', { name: 'Save changes' }).click();
	await expect(panel.getByRole('alert')).toContainText(
		'The server could not save this gallery.'
	);
	await panel.getByRole('alert').scrollIntoViewIfNeeded();
	await capture(page, 'quick-edit-touch-error');
	await expect(
		panel.getByRole('button', { name: 'Save changes' })
	).toBeInViewport();
	await context.close();
});

test('saved identity and Title preserve literal entity text consistently', async ({
	page,
}) => {
	await openListing(page, { firstRow: { title: 'Rock &amp;amp; Roll' } });
	// The panel is named with the same decoded title the row shows.
	const panel = await openQuickEdit(page, 'Rock &amp; Roll');
	await expect(
		panel.getByRole('textbox', { name: 'Title', exact: true })
	).toHaveValue('Rock &amp; Roll');
});

test('long translated shortcuts keep the row height on hover', async ({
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
				const status = url.searchParams.get('status');
				const visible = rows.filter(
					(row) => 'all' === status || row.status === status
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
		await statusSegment(page, 'Published').click();
		const row = page
			.getByRole('row')
			.filter({ has: page.getByRole('link', { name, exact: true }) });
		await row.hover();
		await row
			.getByRole('button', { name: 'Quick Edit', exact: true })
			.click();
		const panel = quickEditPanel(page, name);
		await pickQuickEditStatus(panel, 'Draft');
		await panel.getByRole('button', { name: 'Save changes' }).click();
		await expect(panel).toHaveCount(0);
		await expect(page.getByRole('link', { name, exact: true })).toHaveCount(
			0
		);
		await expect(
			page
				.getByRole('status')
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
	const panel = await openQuickEdit(page, 'City lights');
	await expect(
		panel.getByRole('textbox', { name: 'Status', exact: true })
	).toHaveValue('pending');
	await expect(
		panel.getByRole('textbox', { name: 'Status', exact: true })
	).toHaveAttribute('readonly', '');
	await panel
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('Draft input');
	await panel.getByRole('button', { name: 'Save changes' }).click();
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
		quickEditPanel(page, 'Canonical title').getByRole('textbox', {
			name: 'Link',
			exact: true,
		})
	).toHaveValue('canonical-slug');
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
	const panel = await openQuickEdit(page, 'City lights');
	await panel
		.getByRole('textbox', { name: 'Title', exact: true })
		.fill('Moved title');
	await panel.getByRole('button', { name: 'Save changes' }).click();
	await expect(panel).toHaveCount(0);
	await expect(
		page
			.getByRole('alert')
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
			.getByRole('status')
			.getByText(
				'Changes saved. This item is not visible in the current listing view.',
				{ exact: true }
			)
	).toBeVisible();
	await expect(page.getByRole('searchbox')).toBeFocused();
	expect(writes).toBe(1);
});

test('08: Quick edit shows the publication date and sends only the changed fields, without an untouched date', async ({
	page,
}) => {
	const writes = [];
	await openListing(page, {
		save: async (route, changes) => {
			writes.push(changes);
			return false;
		},
	});
	const panel = await openQuickEdit(page, 'City lights');
	await expect(
		panel.getByLabel('Publication date', { exact: true })
	).toHaveValue('2001-07-15T14:35:27');
	await expect(
		panel.getByText(/^Site timezone: Europe\/Bucharest\./)
	).toBeVisible();
	await panel
		.getByRole('textbox', { name: 'Link', exact: true })
		.fill('night-city');
	await panel
		.getByRole('button', { name: 'Save changes', exact: true })
		.click();
	await expect(panel).toHaveCount(0);
	expect(writes).toEqual([{ slug: 'night-city' }]);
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
	const menu = page.getByRole('menu', { name: 'New editor: start from' });
	await expect(
		menu.getByRole('group', { name: 'New editor: start from' })
	).toBeVisible();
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

	// Esc closes the menu first and returns focus to its arrow; the modal stays open.
	await page.keyboard.press('Escape');
	await expect(menu).toHaveCount(0);
	await expect(dialog).toBeVisible();
	await expect(
		dialog.getByRole('button', {
			name: 'New editor: choose a starting preset',
		})
	).toBeFocused();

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
				.getByRole('menu')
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

// The content table on admin-ui (content-page ticket 07).

/**
 * A /listing response with the counts and types the toolbar and column
 * filters read; pages follow `pagination.total` and the requested size.
 *
 * @param {Object} [overrides] Response fields to replace.
 * @return {Function} An `openListing` listing handler.
 */
function contentListing(overrides = {}) {
	return async (route, rows, url) => {
		const perPage = Number(url.searchParams.get('per_page')) || 20;
		const total = overrides.total ?? rows.length;
		await route.fulfill({
			json: {
				rows,
				pagination: {
					total,
					pages: Math.max(1, Math.ceil(total / perPage)),
					page: Number(url.searchParams.get('page')) || 1,
					perPage,
				},
				totals: { rows: 2, items: 6 },
				statusCounts: { publish: 1, draft: 1, private: 0, trash: 3 },
				segmentCounts: { all: 2, publish: 1, draft: 1, trash: 3 },
				productTypes: [
					{ key: 'album:grid', label: 'Grid', count: 1 },
					{ key: 'gallery:grid', label: 'Uniform grid', count: 1 },
				],
				sectionCounts: { all: 2, galleries: 1, albums: 1, proofing: 0 },
				...overrides.response,
			},
		});
		return true;
	};
}

/**
 * Waits for the next saved view (PUT /listing/view, sent as POST).
 *
 * @param {import('@playwright/test').Page} page Page.
 * @return {Promise<Object>} The saved view.
 */
async function nextSavedView(page) {
	const request = await page.waitForRequest(
		(req) =>
			'POST' === req.method() &&
			new URL(req.url()).pathname === '/wp-json/modula/v2/listing/view'
	);
	return request.postDataJSON();
}

/**
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          label Column head text.
 * @return {import('@playwright/test').Locator} The column head's filter trigger.
 */
function columnFilter(page, label) {
	return page
		.getByRole('columnheader', { name: new RegExp(`^${label}`) })
		.getByRole('button');
}

test('07: All is the default segment; a segment lists its statuses and is saved', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });

	await expect(statusSegment(page, 'All')).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(
		page.getByRole('group', { name: 'Status', exact: true })
	).toHaveText('All(2)Published(1)Drafts(1)Trash(3)');
	await expect(page.getByRole('button', { name: 'Clear trash' })).toHaveCount(
		0
	);

	const saved = nextSavedView(page);
	const drafts = await listingArgsAfter(page, () =>
		statusSegment(page, 'Drafts').click()
	);
	expect(drafts.get('status')).toBe('draft');
	expect(drafts.get('page')).toBe('1');
	expect((await saved).segment).toBe('draft');
	// The Status column filter only narrows All.
	await expect(columnFilter(page, 'Status')).toHaveCount(0);

	const trash = await listingArgsAfter(page, () =>
		statusSegment(page, 'Trash').click()
	);
	expect(trash.get('status')).toBe('trash');
	await expect(
		page.getByRole('button', { name: 'Clear trash' })
	).toBeVisible();
	await capture(page, 'content-table-trash');
});

test('07: the saved segment, column filters, sort and rows per page open the list', async ({
	page,
}) => {
	const requested = [];
	await openListing(page, {
		savedView: {
			segment: 'publish',
			columnFilters: { type: ['gallery:grid'], status: [] },
			sort: { field: 'title', direction: 'asc' },
			perPage: 50,
		},
		listing: async (route, rows, url) => {
			requested.push(url.searchParams);
			return contentListing()(route, rows, url);
		},
	});

	await expect
		.poll(() => {
			const last = requested[requested.length - 1];
			return [
				last.get('status'),
				last.get('productType'),
				last.get('orderby'),
				last.get('order'),
				last.get('per_page'),
			].join(' ');
		})
		.toBe('publish gallery:grid title asc 50');
	await expect(statusSegment(page, 'Published')).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(page.getByRole('button', { name: /^Sort/ })).toHaveText('A–Z');
	await expect(
		page.getByRole('button', { name: 'Show 50 per page' })
	).toBeVisible();
	await expect(columnFilter(page, 'Type')).toContainText('1');
});

test('07: the Type column filter lists the types present; a row type filters to it', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });

	await columnFilter(page, 'Type').click();
	const menu = page.getByRole('menu', { name: 'Filter by type' });
	await expect(menu.getByRole('menuitemcheckbox')).toHaveText([
		/^All types/,
		/^Grid/,
		/^Uniform grid/,
	]);
	const saved = nextSavedView(page);
	const filtered = await listingArgsAfter(page, () =>
		menu.getByRole('menuitemcheckbox', { name: /^Uniform grid/ }).click()
	);
	expect(filtered.get('productType')).toBe('gallery:grid');
	expect(filtered.get('page')).toBe('1');
	expect((await saved).columnFilters).toEqual({
		type: ['gallery:grid'],
		status: [],
	});
	// Checking keeps the menu open for the next pick.
	await expect(menu).toBeVisible();
	await capture(page, 'content-table-type-filter');
	await page.keyboard.press('Escape');
	await expect(columnFilter(page, 'Type')).toContainText('1');

	const byRow = await listingArgsAfter(page, () =>
		page
			.getByRole('button', { name: 'Show only Grid', exact: true })
			.click()
	);
	expect(byRow.get('productType')).toBe('album:grid');
});

test('07: the Status column filter narrows All and a segment clears it', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });

	await columnFilter(page, 'Status').click();
	const menu = page.getByRole('menu', { name: 'Filter by status' });
	await expect(menu.getByRole('menuitemcheckbox')).toHaveText([
		'Published',
		'Draft',
		'Private',
	]);
	const privateOnly = await listingArgsAfter(page, () =>
		menu.getByRole('menuitemcheckbox', { name: 'Private' }).click()
	);
	expect(privateOnly.get('status')).toBe('private');
	const both = await listingArgsAfter(page, () =>
		menu.getByRole('menuitemcheckbox', { name: 'Published' }).click()
	);
	expect(both.get('status')).toBe('private,publish');
	await expect(statusSegment(page, 'All')).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await page.keyboard.press('Escape');

	const published = await listingArgsAfter(page, () =>
		statusSegment(page, 'Published').click()
	);
	expect(published.get('status')).toBe('publish');
	const all = await listingArgsAfter(page, () =>
		statusSegment(page, 'All').click()
	);
	expect(all.get('status')).toBe('all');
});

test('07: Sort is a menu select of Newest first, Oldest first and A–Z', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });
	const trigger = page.getByRole('button', { name: /^Sort/ });
	await expect(trigger).toHaveText('Newest first');

	await trigger.click();
	const menu = page.getByRole('menu', { name: 'Sort' });
	await expect(menu.getByRole('menuitemradio')).toHaveText([
		'Newest first',
		'Oldest first',
		'A–Z',
	]);
	await expect(
		menu.getByRole('menuitemradio', { name: 'Newest first' })
	).toHaveAttribute('aria-checked', 'true');
	const saved = nextSavedView(page);
	const az = await listingArgsAfter(page, () =>
		menu.getByRole('menuitemradio', { name: 'A–Z' }).click()
	);
	expect(az.get('orderby')).toBe('title');
	expect(az.get('order')).toBe('asc');
	expect((await saved).sort).toEqual({ field: 'title', direction: 'asc' });
	await expect(trigger).toBeFocused();

	await trigger.click();
	const oldest = await listingArgsAfter(page, () =>
		menu.getByRole('menuitemradio', { name: 'Oldest first' }).click()
	);
	expect(oldest.get('orderby')).toBe('modified');
	expect(oldest.get('order')).toBe('asc');
});

test('07: footer pagination pages through and saves rows per page', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing({ total: 45 }) });
	await expect(page.getByText('1–20 of 45', { exact: true })).toBeVisible();

	const second = await listingArgsAfter(page, () =>
		page.getByRole('button', { name: 'Page 2', exact: true }).click()
	);
	expect(second.get('page')).toBe('2');
	await expect(
		page.getByRole('button', { name: 'Page 2', exact: true })
	).toHaveAttribute('aria-current', 'page');
	const third = await listingArgsAfter(page, () =>
		page.getByRole('button', { name: 'Next page' }).click()
	);
	expect(third.get('page')).toBe('3');

	await page.getByRole('button', { name: 'Show 20 per page' }).click();
	const saved = nextSavedView(page);
	const fifty = await listingArgsAfter(page, () =>
		page.getByRole('menuitemradio', { name: '50', exact: true }).click()
	);
	expect(fifty.get('per_page')).toBe('50');
	expect(fifty.get('page')).toBe('1');
	expect((await saved).perPage).toBe(50);
	await expect(page.getByText('45 items', { exact: true })).toBeVisible();
	await capture(page, 'content-table-footer');
});

test('07: hover and keyboard focus swap the item count for the row shortcuts', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'City lights', exact: true }),
	});
	const shortcuts = row.locator('.modula-admin-table__hover-actions');
	await page.mouse.move(0, 0);
	await expect(row.getByText('4 photos', { exact: true })).toBeVisible();
	await expect(shortcuts).toHaveCSS('opacity', '0');

	await row.getByRole('link', { name: 'City lights', exact: true }).hover();
	await expect(shortcuts).toHaveCSS('opacity', '1');
	await expect(row.getByText('4 photos', { exact: true })).toBeHidden();

	await page.mouse.move(0, 0);
	await expect(row.getByText('4 photos', { exact: true })).toBeVisible();
	await row.getByRole('link', { name: 'City lights', exact: true }).focus();
	await expect(shortcuts).toHaveCSS('opacity', '1');
	await page.keyboard.press('Tab');
	await expect(
		row.getByRole('button', { name: 'Edit', exact: true })
	).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(
		row.getByRole('button', { name: 'Quick Edit', exact: true })
	).toBeFocused();
	await expect(row.getByText('4 photos', { exact: true })).toBeHidden();
});

test('07: row checkboxes select; select-all on a mixed page opens the chooser', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });
	await page.getByRole('checkbox', { name: 'Select City lights' }).check();
	await expect(
		page.getByRole('toolbar', { name: 'Listing selection' })
	).toBeVisible();
	// The rest of the row does not select (the album's Status cell).
	await page.getByRole('cell', { name: 'Draft', exact: true }).click();
	await expect(
		page.getByRole('checkbox', { name: 'Select Summer collection' })
	).not.toBeChecked();
	await page.getByRole('checkbox', { name: 'Select City lights' }).uncheck();

	await page.getByRole('checkbox', { name: 'Select all' }).check();
	await expect(
		page.getByRole('dialog', { name: 'Select on this page' })
	).toBeVisible();
});

test('07: Lite: Save as preset carries the PRO pill and opens the Presets upsell', async ({
	page,
}) => {
	await openListing(page, {
		config: liteSectionsConfig,
		listing: contentListing(),
	});
	const row = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'City lights', exact: true }),
	});
	await row.hover();
	await row.getByRole('button', { name: 'Save as preset, PRO' }).click();
	await expect(
		page.getByRole('region', {
			name: 'Start every gallery from saved settings',
		})
	).toBeVisible();
});

// The license expired banner and the PRO expired badge (content-page ticket 09).

const RENEW_HREF =
	'https://modula.test/pricing?utm_source=modula-pro&utm_medium=gallery-editor-expired-banner&utm_campaign=renew&utm_content=v3';

/**
 * Compatible Pro with Pro-only Video and Slider galleries; City lights is a
 * Video gallery.
 *
 * @param {string} licenseState The license card's state.
 * @return {Object} `openListing` options.
 */
function proLicenseListing(licenseState) {
	return {
		config: {
			isPro: true,
			licenseState,
			proOnlyGalleryTypes: ['video', 'slider'],
			upgradeUrl: 'https://modula.test/pricing',
		},
		firstRow: {
			productType: 'gallery:video',
			productTypeName: 'Video gallery',
		},
	};
}

/**
 * A /listing handler that answers the PRO expired count request (one row per
 * page over the Pro-only types) with `count`, and records its arguments.
 *
 * @param {number}            count    Galleries that use PRO features, on every page.
 * @param {URLSearchParams[]} requests Count requests, filled in.
 * @return {Function} An `openListing` listing handler.
 */
function proExpiredCountListing(count, requests) {
	const list = contentListing();
	return async (route, rows, url) => {
		if (!url.searchParams.has('productType')) {
			return list(route, rows, url);
		}
		requests.push(url.searchParams);
		await route.fulfill({
			json: {
				rows: [],
				pagination: { total: count, pages: count, page: 1, perPage: 1 },
			},
		});
		return true;
	};
}

/**
 * @param {import('@playwright/test').Page} page Page.
 * @return {import('@playwright/test').Locator} The license expired banner.
 */
function licenseBanner(page) {
	return page
		.getByRole('status')
		.filter({ hasText: 'Your PRO license expired.' });
}

/**
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          title Row title.
 * @return {import('@playwright/test').Locator} That row's PRO expired badge.
 */
function proExpiredBadge(page, title) {
	return page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: title, exact: true }) })
		.getByText('PRO expired', { exact: true });
}

test('09: expired: the banner counts PRO galleries on every page, above the toolbar, and renews', async ({
	page,
}) => {
	const requests = [];
	await openListing(page, {
		...proLicenseListing('expired'),
		listing: proExpiredCountListing(7, requests),
	});

	const banner = licenseBanner(page);
	await expect(banner).toContainText(
		'Your PRO license expired. 7 galleries use PRO features. Visitors still see them, but you can’t edit them until you renew.'
	);
	expect(requests).toHaveLength(1);
	expect(Object.fromEntries(requests[0])).toEqual({
		section: 'galleries',
		status: 'all',
		productType: 'gallery:video,gallery:slider',
		per_page: '1',
	});

	const renew = banner.getByRole('link', { name: /^Renew PRO/ });
	await expect(renew).toHaveAttribute('href', RENEW_HREF);
	await expect(renew).toHaveAttribute('target', '_blank');

	const bannerBox = await banner.boundingBox();
	const toolbarBox = await page
		.getByRole('group', { name: 'Status', exact: true })
		.boundingBox();
	expect(bannerBox.y + bannerBox.height).toBeLessThanOrEqual(toolbarBox.y);
	await capture(page, 'content-page-09-license-expired');
});

test('09: expired: the PRO expired badge marks only Pro-only gallery types', async ({
	page,
}) => {
	await openListing(page, {
		...proLicenseListing('expired'),
		listing: proExpiredCountListing(1, []),
	});
	await expect(proExpiredBadge(page, 'City lights')).toBeVisible();
	await expect(proExpiredBadge(page, 'Summer collection')).toHaveCount(0);
});

test('09: renewal grace: the banner says the galleries can still be edited; the badge shows', async ({
	page,
}) => {
	await openListing(page, {
		...proLicenseListing('renewal_grace'),
		listing: proExpiredCountListing(1, []),
	});
	await expect(licenseBanner(page)).toContainText(
		'1 gallery uses PRO features. You can still edit it for a short while. Renew to keep editing it.'
	);
	await expect(
		licenseBanner(page).getByRole('link', { name: /^Renew PRO/ })
	).toHaveAttribute('href', RENEW_HREF);
	await expect(proExpiredBadge(page, 'City lights')).toBeVisible();
});

test('09: a valid license shows no banner, no badge and asks for no count', async ({
	page,
}) => {
	const requests = [];
	await openListing(page, {
		...proLicenseListing('active'),
		listing: proExpiredCountListing(7, requests),
	});
	await expect(licenseBanner(page)).toHaveCount(0);
	await expect(proExpiredBadge(page, 'City lights')).toHaveCount(0);
	expect(requests).toEqual([]);
});

test('09: without Pro there is no banner and no badge', async ({ page }) => {
	const requests = [];
	await openListing(page, {
		config: {
			...liteSectionsConfig,
			licenseState: 'none',
			upgradeUrl: 'https://modula.test/pricing',
		},
		firstRow: proLicenseListing('none').firstRow,
		listing: proExpiredCountListing(7, requests),
	});
	await expect(licenseBanner(page)).toHaveCount(0);
	await expect(proExpiredBadge(page, 'City lights')).toHaveCount(0);
	expect(requests).toEqual([]);
});

/**
 * Records trash and delete requests to the gallery and album REST routes
 * (apiFetch sends DELETE as POST with a method override). With `hold`, each
 * answer waits until `release()` is called.
 *
 * @param {import('@playwright/test').Page} page      Page.
 * @param {{ hold?: boolean }}              [options] Hold the answers.
 * @return {Promise<{ requests: Array<{ path: string, force: boolean }>, release: () => void }>} Recorded requests.
 */
async function lifecycleRequests(page, { hold = false } = {}) {
	const requests = [];
	let release = () => {};
	const released = hold
		? new Promise((resolve) => {
				release = resolve;
			})
		: Promise.resolve();
	await page.route(
		/\/wp-json\/wp\/v2\/modula-(gallery|album)\/\d+/,
		async (route) => {
			const request = route.request();
			const method =
				request.headers()['x-http-method-override'] || request.method();
			if ('DELETE' !== method) {
				return route.fallback();
			}
			const url = new URL(request.url());
			requests.push({
				path: url.pathname,
				force: 'true' === url.searchParams.get('force'),
			});
			await released;
			return route.fulfill({ json: { deleted: true } });
		}
	);
	return { requests, release: () => release() };
}

/**
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          title The row's title as listed.
 * @return {import('@playwright/test').Locator} The row's ⋮ button.
 */
function rowActionsButton(page, title) {
	return page
		.getByRole('row')
		.filter({ has: page.getByRole('link', { name: title, exact: true }) })
		.getByRole('button', { name: 'Actions', exact: true });
}

test('10: the ⋮ menu is an admin-ui menu: its groups, the View on site PRO badge, arrow keys and Escape', async ({
	page,
}) => {
	await openListing(page, {
		config: {
			extensionEntitlements: {
				'modula-standalone': { available: false, enabled: false },
			},
		},
	});
	const trigger = rowActionsButton(page, 'City lights');
	await trigger.click();
	const menu = page.getByRole('menu', { name: 'Actions' });
	await expect(menu).toBeVisible();
	await expect(menu.getByRole('group')).toHaveCount(3);
	await expect(menu.getByRole('menuitem').first()).toBeFocused();
	await expect(
		menu.getByRole('menuitem', { name: /^View on site/ })
	).toContainText('PRO');
	await page.keyboard.press('ArrowDown');
	await expect(menu.getByRole('menuitem').nth(1)).toBeFocused();
	await capture(page, 'row-actions-menu');
	await page.keyboard.press('Escape');
	await expect(menu).toHaveCount(0);
	await expect(trigger).toBeFocused();
});

test('10: Move to trash asks first; Escape and an outside click cancel; the confirm stays busy until the request ends', async ({
	page,
}) => {
	await openListing(page);
	const lifecycle = await lifecycleRequests(page, { hold: true });
	const trigger = rowActionsButton(page, 'City lights');
	const confirm = page.getByRole('dialog', { name: 'Move to trash?' });
	const openConfirm = async () => {
		await trigger.click();
		await page
			.getByRole('menu', { name: 'Actions' })
			.getByRole('menuitem', { name: 'Move to trash' })
			.click();
		await expect(page.getByRole('menu')).toHaveCount(0);
		await expect(confirm).toBeVisible();
	};

	await openConfirm();
	await expect(confirm).toContainText('Move this gallery to the trash?');
	await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(confirm).toHaveCount(0);
	await expect(trigger).toBeFocused();

	await openConfirm();
	// The backdrop: outside the dialog's box.
	await page.mouse.click(4, 4);
	await expect(confirm).toHaveCount(0);
	expect(lifecycle.requests).toEqual([]);

	await openConfirm();
	await capture(page, 'row-trash-confirm');
	await confirm.getByRole('button', { name: 'Move to trash' }).click();
	await expect(
		confirm.getByRole('button', { name: 'Move to trash' })
	).toBeDisabled();
	await expect(
		confirm.getByRole('button', { name: 'Cancel' })
	).toBeDisabled();
	await page.keyboard.press('Escape');
	await page.mouse.click(4, 4);
	await expect(confirm).toBeVisible();
	lifecycle.release();
	await expect(confirm).toHaveCount(0);
	expect(lifecycle.requests).toEqual([
		{ path: '/wp-json/wp/v2/modula-gallery/101', force: false },
	]);
});

test('10: the bulk bar trashes a mixed selection after a confirm with the count', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });
	const lifecycle = await lifecycleRequests(page);
	await page.getByRole('checkbox', { name: 'Select City lights' }).check();
	await page
		.getByRole('checkbox', { name: 'Select Summer collection' })
		.check();
	const bar = page.getByRole('toolbar', { name: 'Listing selection' });
	await bar.getByRole('button', { name: 'Move to trash' }).click();
	const confirm = page.getByRole('dialog', { name: 'Move to trash?' });
	await expect(confirm).toContainText('Move 2 items to the trash?');
	await capture(page, 'bulk-trash-confirm');
	await confirm.getByRole('button', { name: 'Move to trash' }).click();
	await expect(confirm).toHaveCount(0);
	expect(lifecycle.requests).toEqual([
		{ path: '/wp-json/wp/v2/modula-gallery/101', force: false },
		{ path: '/wp-json/wp/v2/modula-album/102', force: false },
	]);
	await expect(bar).toHaveCount(0);
});

test('10: Clear trash confirms with the deletable count and deletes them permanently', async ({
	page,
}) => {
	const trashRows = [
		{ id: 201, type: 'gallery', status: 'trash', canDelete: true },
		{ id: 202, type: 'album', status: 'trash', canDelete: true },
		{ id: 203, type: 'gallery', status: 'trash', canDelete: false },
	];
	const listed = contentListing();
	await openListing(page, {
		listing: async (route, rows, url) => {
			if ('100' !== url.searchParams.get('per_page')) {
				return listed(route, rows, url);
			}
			await route.fulfill({
				json: {
					rows: trashRows,
					pagination: { total: 3, pages: 1, page: 1, perPage: 100 },
				},
			});
			return true;
		},
	});
	const lifecycle = await lifecycleRequests(page, { hold: true });
	await statusSegment(page, 'Trash').click();
	await page.getByRole('button', { name: 'Clear trash' }).click();
	const confirm = page.getByRole('dialog', { name: 'Clear trash?' });
	await expect(confirm).toContainText(
		'Permanently delete 2 items from the trash? This cannot be undone.'
	);
	await confirm.getByRole('button', { name: 'Clear trash' }).click();
	await expect(
		confirm.getByRole('button', { name: 'Clear trash' })
	).toBeDisabled();
	lifecycle.release();
	await expect(confirm).toHaveCount(0);
	expect(lifecycle.requests).toEqual([
		{ path: '/wp-json/wp/v2/modula-gallery/201', force: true },
		{ path: '/wp-json/wp/v2/modula-album/202', force: true },
	]);
});

test('10: the select-all chooser is a dialog: Galleries selects the galleries; Escape and an outside click cancel', async ({
	page,
}) => {
	await openListing(page, { listing: contentListing() });
	const selectAll = page.getByRole('checkbox', { name: 'Select all' });
	const chooser = page.getByRole('dialog', { name: 'Select on this page' });

	await selectAll.check();
	await expect(chooser).toBeVisible();
	await capture(page, 'select-all-chooser');
	await page.keyboard.press('Escape');
	await expect(chooser).toHaveCount(0);
	await expect(
		page.getByRole('checkbox', { name: 'Select City lights' })
	).not.toBeChecked();

	await selectAll.check();
	await page.mouse.click(4, 4);
	await expect(chooser).toHaveCount(0);

	await selectAll.check();
	await chooser.getByRole('button', { name: 'Galleries' }).click();
	await expect(chooser).toHaveCount(0);
	await expect(
		page.getByRole('checkbox', { name: 'Select City lights' })
	).toBeChecked();
	await expect(
		page.getByRole('checkbox', { name: 'Select Summer collection' })
	).not.toBeChecked();
});

// Pro's Bulk Editor on admin-ui (content-page ticket 11); its dialog has its
// own mocked-REST suite in Pro (`npm run test:bulk-editor-browser`).
test('11: the Bulk Editor hover action hands the gallery to Pro, never on albums', async ({
	page,
}) => {
	await page.addInitScript(() => {
		window.modulaBulkEditorOpened = [];
		window.modula = {
			bulkEditor: {
				open: (id) => window.modulaBulkEditorOpened.push(id),
			},
		};
	});
	await openListing(page, { listing: contentListing() });
	const gallery = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'City lights', exact: true }),
	});
	const album = page.getByRole('row').filter({
		has: page.getByRole('link', { name: 'Summer collection', exact: true }),
	});

	await album.hover();
	await expect(
		album.getByRole('button', { name: 'Bulk Editor', exact: true })
	).toHaveCount(0);
	await gallery.hover();
	await gallery
		.getByRole('button', { name: 'Bulk Editor', exact: true })
		.click();
	expect(await page.evaluate(() => window.modulaBulkEditorOpened)).toEqual([
		101,
	]);
});
