const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

// Modula › Extensions: which plan groups offer "Upgrade to <plan>" and the
// license card, by license state (extensions redesign, Lite 08). Lite alone
// offers every plan. With Compatible Pro the dev site's Business license
// covers every plan. Past renewal grace no plan offers an upgrade: the license
// card's Renew is the way back. Modula Settings › License (Lite 06, Pro 05)
// shows the same card with Compatible Pro, outside the page's Save.
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const catalog = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json')));
const EXTENSIONS =
	'/wp-admin/edit.php?post_type=modula-gallery&page=modula-addons';
// The visitor fixture reads the stored license as expired 30 days ago for
// this run's requests only; nothing is written.
const LICENSE_EXPIRED = { 'X-Modula-E2E-License-Expired': catalog.run };
const PLANS = ['Starter', 'Trio', 'Business'];
const SETTINGS = '/wp-admin/edit.php?post_type=modula-gallery&page=modula';
const LICENSE_ROUTE = '/modula-best-grid-gallery/v1/license';
const TABS_ROUTE = '/modula-best-grid-gallery/v1/general-settings-tabs';

test.use({ viewport: { width: 1440, height: 900 } });
test.describe.configure({ mode: 'serial' });

/**
 * Opens the Extensions page and waits for its table.
 *
 * @param {import('@playwright/test').Page} page
 * @return {Promise<Object[]>} The plan groups the extensions route answered.
 */
async function openExtensions(page) {
	const extensions = page.waitForResponse(
		(response) =>
			decodeURIComponent(response.url()).includes(
				'/modula-best-grid-gallery/v1/extensions'
			) && 'GET' === response.request().method()
	);
	await page.goto(EXTENSIONS);
	const groups = await (await extensions).json();
	await expect(page.getByRole('table', { name: 'Extensions' })).toBeVisible();
	for (const plan of PLANS) {
		await expect(
			page.getByRole('rowgroup', { name: `${plan} plan` })
		).toBeVisible();
	}

	return groups;
}

function upgradeLinks(page) {
	return page.getByRole('link', { name: /^Upgrade to / });
}

function switches(page) {
	return page.locator('[data-extension-switch]');
}

// Mode gates are declared on the group, so a skipped case never starts the
// evidence fixture (it requires a served plugin asset).
test.describe('Lite alone', () => {
	test.skip('lite' !== mode, 'Lite alone only.');

	test('every plan offers an upgrade, every switch is locked', async ({
		page,
		evidence,
	}) => {
		const groups = await openExtensions(page);
		expect(groups.map((group) => null !== group.upgrade_url)).toEqual([
			true,
			true,
			true,
		]);
		for (const plan of PLANS) {
			await expect(
				page
					.getByRole('rowgroup', { name: `${plan} plan` })
					.getByRole('link', { name: `Upgrade to ${plan}` })
			).toBeVisible();
		}
		await expect(upgradeLinks(page)).toHaveCount(3);
		await expect(page.locator('.modula-license-card')).toHaveCount(0);
		expect(await switches(page).count()).toBeGreaterThan(0);
		for (const toggle of await switches(page).all()) {
			await expect(toggle).toBeDisabled();
		}
		await evidence.capture(page, 'extensions-lite-1440');
	});
});

test.describe('Compatible Pro', () => {
	test.skip('pro' !== mode, 'Compatible Pro only.');

	test('active license: covered plans offer no upgrade', async ({
		page,
		evidence,
	}) => {
		const groups = await openExtensions(page);
		const card = page.locator('.modula-license-card');
		await expect(card).toBeVisible();
		await expect(card.getByRole('link', { name: /^Renew/ })).toHaveCount(0);
		// A plan offers an upgrade exactly when it is not covered.
		for (const group of groups) {
			expect(null === group.upgrade_url).toBe(group.covered);
			await expect(
				page
					.getByRole('rowgroup', { name: `${group.label} plan` })
					.getByRole('link', { name: `Upgrade to ${group.label}` })
			).toHaveCount(group.covered ? 0 : 1);
		}
		await evidence.capture(page, 'extensions-active-1440');
	});

	test('expired past renewal grace: no plan offers an upgrade, the card offers Renew', async ({
		page,
		context,
		evidence,
	}) => {
		await context.setExtraHTTPHeaders(LICENSE_EXPIRED);
		try {
			const groups = await openExtensions(page);
			expect(groups.map((group) => group.upgrade_url)).toEqual([
				null,
				null,
				null,
			]);
			expect(groups.map((group) => group.covered)).toEqual([
				false,
				false,
				false,
			]);

			const card = page.locator('.modula-license-card');
			await expect(
				card.getByText('Expired', { exact: true })
			).toBeVisible();
			await expect(
				card.getByRole('link', { name: /^Renew/ })
			).toBeVisible();
			await expect(
				card.getByRole('button', { name: 'Change key' })
			).toBeVisible();
			await expect(
				card.getByRole('button', { name: 'Deactivate license' })
			).toHaveCount(0);

			await expect(upgradeLinks(page)).toHaveCount(0);
			expect(await switches(page).count()).toBeGreaterThan(0);
			for (const toggle of await switches(page).all()) {
				await expect(toggle).toBeDisabled();
			}
			await evidence.capture(page, 'extensions-expired-1440');
		} finally {
			await context.setExtraHTTPHeaders({});
		}
	});
});

// Settings › License.

/**
 * Whether a response answers the given Modula route and method.
 *
 * @param {import('@playwright/test').Response} response
 * @param {string}                              route  Route path.
 * @param {string}                              method HTTP method.
 * @return {boolean}
 */
function answers(response, route, method) {
	return (
		decodeURIComponent(response.url()).includes(route) &&
		method === response.request().method()
	);
}

/**
 * Opens Modula Settings at a section address.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          section Section id.
 */
async function openSettings(page, section) {
	await page.goto(`${SETTINGS}&section=${section}`);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Settings' })
	).toBeVisible();
}

function settingsNav(page) {
	return page.getByRole('navigation', { name: 'Settings sections' });
}

function saveButton(page) {
	return page.getByRole('button', { name: 'Save changes' });
}

/**
 * The page's Save has nothing to save.
 *
 * @param {import('@playwright/test').Page} page
 */
async function expectSaveClean(page) {
	await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');
	await expect(page.locator('.modula-admin-page-header__state')).toHaveText(
		'All changes saved'
	);
}

async function expectLicenseSection(page) {
	await expect(
		settingsNav(page).getByRole('button', { name: 'License', exact: true })
	).toHaveAttribute('aria-current', 'page');
	await expect(
		page.getByRole('heading', { level: 2, name: 'General / License' })
	).toBeVisible();
	expect(new URL(page.url()).searchParams.get('section')).toBe('license');
}

test.describe('Settings in Lite alone', () => {
	test.skip('lite' !== mode, 'Lite alone only.');

	test('Settings has no License section', async ({ page }) => {
		await openSettings(page, 'license');
		// An unknown address opens the first section.
		await expect(
			settingsNav(page).getByRole('button', {
				name: 'Galleries',
				exact: true,
			})
		).toHaveAttribute('aria-current', 'page');
		await expect(
			settingsNav(page).getByRole('button', {
				name: 'License',
				exact: true,
			})
		).toHaveCount(0);
		await expect(page.locator('.modula-license-card')).toHaveCount(0);
	});
});

test.describe('Settings with Compatible Pro', () => {
	test.skip('pro' !== mode, 'Compatible Pro only.');

	test('License is the last General section and shows the license card', async ({
		page,
		evidence,
	}) => {
		await openSettings(page, 'license');
		await expectLicenseSection(page);
		const labels = await settingsNav(page)
			.getByRole('button')
			.allTextContents();
		expect(labels[labels.length - 1]).toBe('License');

		const card = page.locator('.modula-license-card');
		await expect(card).toBeVisible();
		await expect(card.getByText('Active', { exact: true })).toBeVisible();
		await expect(
			card.getByRole('button', { name: 'Change key' })
		).toBeVisible();
		await expect(
			card.getByRole('button', { name: 'Deactivate license' })
		).toBeVisible();
		await expectSaveClean(page);
		await evidence.capture(page, 'settings-license-1440');

		// Search finds the section from another one.
		await openSettings(page, 'galleries');
		await settingsNav(page)
			.getByRole('searchbox', { name: 'Find a setting' })
			.fill('license');
		const result = settingsNav(page)
			.getByRole('list', { name: 'Matching settings' })
			.getByRole('button')
			.filter({ hasText: 'General / License' })
			.first();
		await expect(result).toBeVisible();
		await result.click();
		await expectLicenseSection(page);
		await expect(card).toBeVisible();
	});

	test('activating a key leaves Save clean and reloads the settings', async ({
		page,
		evidence,
	}) => {
		// The activation is answered here with the site's own license, so
		// the stored key and the license server are never touched.
		let license = null;
		let activations = 0;
		const isLicenseRoute = (url) =>
			decodeURIComponent(url.toString()).includes(LICENSE_ROUTE);
		await page.route(isLicenseRoute, async (route) => {
			const body = route.request().postDataJSON() || {};
			if ('activate' !== body.action) {
				await route.continue();
				return;
			}
			++activations;
			await route.fulfill({ json: license });
		});
		try {
			const checked = page.waitForResponse((response) =>
				answers(response, LICENSE_ROUTE, 'POST')
			);
			await openSettings(page, 'license');
			license = await (await checked).json();
			expect(license.state).toBe('active');

			const card = page.locator('.modula-license-card');
			await card.getByRole('button', { name: 'Change key' }).click();
			await card
				.getByLabel('License key')
				.fill(`e2e-settings-license-${catalog.run}`);
			const tabsReloaded = page.waitForResponse((response) =>
				answers(response, TABS_ROUTE, 'GET')
			);
			await card.getByRole('button', { name: 'Activate' }).click();
			await expect(page.getByText('License activated')).toBeVisible();
			await tabsReloaded;
			expect(activations).toBe(1);

			await expect(
				card.getByRole('button', { name: 'Change key' })
			).toBeFocused();
			await expectSaveClean(page);
			await evidence.capture(page, 'settings-license-activated-1440');
		} finally {
			await page.unroute(isLicenseRoute);
		}
	});

	test('expired past renewal grace: the card offers Renew, as on Extensions', async ({
		page,
		context,
		evidence,
	}) => {
		await context.setExtraHTTPHeaders(LICENSE_EXPIRED);
		try {
			await openSettings(page, 'license');
			await expectLicenseSection(page);
			const card = page.locator('.modula-license-card');
			await expect(
				card.getByText('Expired', { exact: true })
			).toBeVisible();
			await expect(
				card.getByRole('link', { name: /^Renew/ })
			).toBeVisible();
			await expect(
				card.getByRole('button', { name: 'Change key' })
			).toBeVisible();
			await expect(
				card.getByRole('button', { name: 'Deactivate license' })
			).toHaveCount(0);
			await expectSaveClean(page);
			await evidence.capture(page, 'settings-license-expired-1440');
		} finally {
			await context.setExtraHTTPHeaders({});
		}
	});
});
