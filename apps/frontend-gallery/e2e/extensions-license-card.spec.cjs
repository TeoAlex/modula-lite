const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');

// Modula › Extensions: which plan groups offer "Upgrade to <plan>" and the
// license card, by license state (extensions redesign, Lite 08). Lite alone
// offers every plan. With Compatible Pro the dev site's Business license
// covers every plan. Past renewal grace no plan offers an upgrade: the license
// card's Renew is the way back.
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const catalog = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json')));
const EXTENSIONS =
	'/wp-admin/edit.php?post_type=modula-gallery&page=modula-addons';
// The visitor fixture reads the stored license as expired 30 days ago for
// this run's requests only; nothing is written.
const LICENSE_EXPIRED = { 'X-Modula-E2E-License-Expired': catalog.run };
const PLANS = ['Starter', 'Trio', 'Business'];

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
