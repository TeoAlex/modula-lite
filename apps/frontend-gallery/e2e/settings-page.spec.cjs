const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { wordpress } = require('./wordpress-driver.cjs');

// Modula Settings shell (settings redesign, ticket 07): navigation, section
// addresses, legacy ?tab= aliases, the global Save, failures and the leave
// guard. Section tickets extend this spec with their own cards.
const dir = process.env.MODULA_E2E_RUN_DIR;
const mode = process.env.MODULA_E2E_MODE;
const catalog = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json')));
// Seeded by the `settings-page` fixture action, which also owns the restore.
const fixture = JSON.parse(
	fs.readFileSync(path.join(dir, mode, 'settings-page.json'))
);
const SETTINGS = '/wp-admin/edit.php?post_type=modula-gallery&page=modula';
// The fixture seeds `by`; the save test chooses another license.
const LICENSE = 'by-sa';

test.use({ viewport: { width: 1440, height: 900 } });
test.describe.configure({ mode: 'serial' });

async function openSettings(page, query = '') {
	await page.goto(`${SETTINGS}${query}`);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Settings' })
	).toBeVisible();
	// Fold the WP admin menu for this page only; no user setting is saved.
	await page.evaluate(() => document.body.classList.add('folded'));
}

function nav(page) {
	return page.getByRole('navigation', { name: 'Settings sections' });
}

async function expectSection(page, label) {
	await expect(
		nav(page).getByRole('button', { name: label, exact: true })
	).toHaveAttribute('aria-current', 'page');
	await expect(
		page.getByRole('heading', { level: 2, name: `General / ${label}` })
	).toBeVisible();
}

/**
 * Reloads from inside the page and answers the leave prompt. Playwright's
 * own reload would keep waiting for a load that a dismissed prompt cancels.
 * The answer goes through a `dialog` listener: without one, Playwright
 * dismisses the prompt itself before `waitForEvent` sees it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {boolean}                         leave Accept (leave) or dismiss (stay).
 * @return {Promise<string>} The dialog type.
 */
async function reloadAnswering(page, leave) {
	const answered = new Promise((resolve, reject) => {
		page.once('dialog', (prompt) => {
			const type = prompt.type();
			(leave ? prompt.accept() : prompt.dismiss()).then(
				() => resolve(type),
				reject
			);
		});
	});
	const loaded = leave ? page.waitForEvent('load') : null;
	await page.evaluate(() => window.location.reload());
	const type = await answered;
	if (loaded) {
		await loaded;
	}

	return type;
}

function saveButton(page) {
	return page.getByRole('button', { name: 'Save changes' });
}

function saveState(page, text) {
	return expect(page.locator('.modula-admin-page-header__state')).toHaveText(
		text
	);
}

test('the shell replaces the tab strip and every section has an address', async ({
	page,
	evidence,
}) => {
	await openSettings(page);
	await expectSection(page, 'Galleries');
	expect(new URL(page.url()).searchParams.get('section')).toBe('galleries');
	// The old main-tab strip and accordions are gone.
	await expect(page.locator('.components-panel__body-toggle')).toHaveCount(0);
	await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');
	await saveState(page, 'All changes saved');
	await evidence.capture(page, 'settings-galleries-1440');

	const labels = await nav(page).getByRole('button').allTextContents();
	expect(labels).toEqual(
		expect.arrayContaining([
			'Galleries',
			'Performance',
			'Protection',
			'AI',
			'Roles',
			'Connections',
			'Email',
			'Debug',
		])
	);
	for (const label of labels) {
		await nav(page)
			.getByRole('button', { name: label, exact: true })
			.click();
		await expectSection(page, label);
		const section = new URL(page.url()).searchParams.get('section');
		await page.reload();
		await expectSection(page, label);
		expect(new URL(page.url()).searchParams.get('section')).toBe(section);
	}
});

test('legacy ?tab= addresses open their mapped section', async ({ page }) => {
	const aliases = [
		['display', 'Galleries'],
		['optimization', 'Performance'],
		['protection', 'Protection'],
		['social_media', 'Connections'],
		['ai', 'AI'],
		['diagnostics', 'Debug'],
		// Lite shows Email too, locked (Lite's Image Proofing placeholder).
		['image_proofing', 'Email'],
		['nope', 'Galleries'],
	];
	for (const [tab, label] of aliases) {
		await openSettings(page, `&tab=${tab}`);
		await expectSection(page, label);
		const params = new URL(page.url()).searchParams;
		expect(params.get('tab')).toBeNull();
	}
	await openSettings(page, '&section=nope');
	await expectSection(page, 'Galleries');
});

test('one Save persists edits from two sections after a reload', async ({
	page,
	evidence,
}) => {
	const author = `Settings ${catalog.run}`;
	const debugLog = () => page.getByLabel('Record errors for support');

	await openSettings(page, '&section=galleries');
	await page.getByLabel('License', { exact: true }).selectOption(LICENSE);
	await page
		.getByRole('textbox', { name: 'Author', exact: true })
		.fill(author);
	await saveState(page, 'Unsaved changes');
	await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'false');

	await nav(page).getByRole('button', { name: 'Debug', exact: true }).click();
	await expectSection(page, 'Debug');
	await debugLog().setChecked(!fixture.debugLogEnabled);

	// Switching sections keeps the edits.
	await nav(page)
		.getByRole('button', { name: 'Galleries', exact: true })
		.click();
	await expect(
		page.getByRole('textbox', { name: 'Author', exact: true })
	).toHaveValue(author);

	await saveButton(page).click();
	await expect(page.locator('.modula-admin-toast')).toHaveText(
		'Settings saved'
	);
	await saveState(page, 'All changes saved');
	await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true');
	await evidence.capture(page, 'settings-saved-1440');

	await page.reload();
	await expect(page.getByLabel('License', { exact: true })).toHaveValue(
		LICENSE
	);
	await expect(
		page.getByRole('textbox', { name: 'Author', exact: true })
	).toHaveValue(author);
	await nav(page).getByRole('button', { name: 'Debug', exact: true }).click();
	await expect(debugLog()).toBeChecked({ checked: !fixture.debugLogEnabled });
});

test('a rejected save shows its message and keeps the edits', async ({
	page,
	context,
	evidence,
}) => {
	await context.setExtraHTTPHeaders({
		'X-Modula-E2E-Settings-Fault': catalog.run,
	});
	await openSettings(page, '&section=galleries');
	const authorField = page.getByRole('textbox', {
		name: 'Author',
		exact: true,
	});
	await authorField.fill('Rejected author');
	await saveButton(page).click();

	await expect(page.locator('.modula-admin-toast.is-error')).toHaveText(
		'Image licensing was rejected by the E2E fault.'
	);
	await saveState(page, 'Unsaved changes');
	await expect(authorField).toHaveValue('Rejected author');
	await evidence.capture(page, 'settings-save-failed-1440');

	await context.setExtraHTTPHeaders({});
	// Leave without saving: accept the guard this edit raises.
	expect(await reloadAnswering(page, true)).toBe('beforeunload');
	await expect(authorField).not.toHaveValue('Rejected author');
});

test('leaving with unsaved changes asks the browser to confirm', async ({
	page,
}) => {
	await openSettings(page, '&section=galleries');
	const authorField = page.getByRole('textbox', {
		name: 'Author',
		exact: true,
	});
	const saved = await authorField.inputValue();

	// Nothing changed: no prompt.
	let prompted = false;
	const notePrompt = () => {
		prompted = true;
	};
	page.on('dialog', notePrompt);
	await page.reload();
	page.off('dialog', notePrompt);
	expect(prompted).toBe(false);

	await authorField.fill('Unsaved author');
	// Stay: the page and the edit remain.
	expect(await reloadAnswering(page, false)).toBe('beforeunload');
	await expect(authorField).toHaveValue('Unsaved author');
	await saveState(page, 'Unsaved changes');

	// Leave: the edit is discarded.
	expect(await reloadAnswering(page, true)).toBe('beforeunload');
	await expect(authorField).toHaveValue(saved);
});

// Release gate (ticket 22): every section at each review viewport, WP menu
// folded, for the final review.
test('release gate: every section at 1440, 2560 and 782', async ({ page }) => {
	const viewports = [
		[1440, 900],
		[2560, 1440],
		[782, 900],
	];
	for (const [width, height] of viewports) {
		await page.setViewportSize({ width, height });
		await openSettings(page);
		// The nav lists its sections once they load.
		await expectSection(page, 'Galleries');
		const labels = await nav(page).getByRole('button').allTextContents();
		expect(labels.length).toBeGreaterThanOrEqual(8);
		for (const label of labels) {
			await nav(page)
				.getByRole('button', { name: label, exact: true })
				.click();
			await expectSection(page, label);
			const section = new URL(page.url()).searchParams.get('section');
			// Full page, unlike evidence.capture, so long sections show whole.
			await page.screenshot({
				path: test.info().outputPath(`gate-${section}-${width}.png`),
				fullPage: true,
			});
		}
	}
});

// Search (ticket 19).

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The nav search field.
 */
function searchField(page) {
	return nav(page).getByRole('searchbox', { name: 'Find a setting' });
}

/**
 * A search result by its setting name; its text ends with the path.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          name Setting name.
 * @return {import('@playwright/test').Locator} Result button.
 */
function searchResult(page, name) {
	return nav(page)
		.getByRole('list', { name: 'Matching settings' })
		.getByRole('button')
		.filter({ has: page.getByText(name, { exact: true }) });
}

test('search finds a setting by name and lands on its section', async ({
	page,
	evidence,
}) => {
	await openSettings(page, '&section=galleries');

	// A card title, chosen with the keyboard.
	await searchField(page).fill('caption');
	const captions = searchResult(page, 'Smart Captions');
	await expect(captions).toContainText('General / AI');
	// Results replace the section list while searching.
	await expect(
		nav(page).getByRole('button', { name: 'Galleries', exact: true })
	).toHaveCount(0);
	await evidence.capture(page, 'settings-search-results-1440');
	await searchField(page).press('Tab');
	await expect(captions.first()).toBeFocused();
	await page.keyboard.press('Enter');
	await expectSection(page, 'AI');
	expect(new URL(page.url()).searchParams.get('section')).toBe('ai');
	await expect(searchField(page)).toHaveValue('');
	await expect(searchField(page)).toBeFocused();

	// A field label as the card shows it, chosen with a click.
	await searchField(page).fill('license under');
	const licensing = searchResult(page, 'Show the license under galleries');
	await expect(licensing).toContainText('General / Galleries');
	await licensing.click();
	await expectSection(page, 'Galleries');
	await expect(searchField(page)).toHaveValue('');
	await expect(card(page, 'Image licensing')).toBeVisible();

	// Rows the cards name from the server's labels: a row shown only while
	// Modula AI is on, and an account.
	const shownNames = [
		['api key', 'API key', 'General / AI'],
		['insta', 'Instagram', 'General / Connections'],
	];
	for (const [query, name, sectionPath] of shownNames) {
		await searchField(page).fill(query);
		await expect(searchResult(page, name)).toContainText(sectionPath);
	}

	// No match, then a cleared search brings the sections back.
	await searchField(page).fill('zzzz');
	// Shown in the results, and announced by the field's status region.
	await expect(
		nav(page)
			.getByRole('paragraph')
			.filter({ hasText: 'No setting matches' })
	).toBeVisible();
	await expect(nav(page).getByRole('status')).toHaveText(
		'No setting matches'
	);
	await searchField(page).fill('');
	await expect(
		nav(page).getByRole('button', { name: 'Galleries', exact: true })
	).toHaveAttribute('aria-current', 'page');

	// The stacked layout keeps the results usable.
	await page.setViewportSize({ width: 782, height: 900 });
	await searchField(page).fill('caption');
	await expect(searchResult(page, 'Smart Captions')).toBeVisible();
	await evidence.capture(page, 'settings-search-results-782');
});

async function searchProCardsCase({ page }) {
	await openSettings(page, '&section=ai');
	const proCards = [
		['guardian', 'Image Guardian', 'Protection'],
		['new gall', 'New galleries', 'Galleries'],
	];
	for (const [query, name, section] of proCards) {
		await searchField(page).fill(query);
		const result = searchResult(page, name);
		await expect(result).toContainText(`General / ${section}`);
		await result.click();
		await expectSection(page, section);
		await expect(card(page, name)).toBeVisible();
	}
}

// Image Guardian and New galleries are Pro's cards.
test.describe('Search with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test('search finds the cards Pro adds', searchProCardsCase);
});

// Header bell (ticket 20): the WPChill notification center. The site's own
// notifications are listed too, so the case only opens and dismisses the
// one it seeds, and never uses Dismiss all, which clears every one.
test('the header bell lists WPChill notifications, opens, closes and dismisses', async ({
	page,
	evidence,
}) => {
	const notice = wordpress('settings-page-notification-seed', {
		MODULA_E2E_MODE: mode,
	});
	await openSettings(page);
	// The floating WPChill bubble is not loaded on this page.
	await expect(page.locator('#wpchill-notifications-root')).toHaveCount(0);

	const bell = page
		.locator('.modula-admin-page-header')
		.getByRole('button', { name: /^Notifications \(\d+\)$/ });
	await expect(bell).toHaveAttribute('aria-expanded', 'false');
	await bell.click();
	const panel = page.getByRole('dialog', { name: 'Notifications' });
	const close = panel.getByRole('button', { name: 'Close notifications' });
	await expect(close).toBeFocused();
	await expect(bell).toHaveAttribute('aria-expanded', 'true');

	// Focus stays inside: Shift+Tab reaches Dismiss all (the first
	// control), then wraps to the last control instead of leaving.
	await page.keyboard.press('Shift+Tab');
	await expect(
		panel.getByRole('button', { name: 'Dismiss all' })
	).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	expect(
		await panel.evaluate((dialog) =>
			dialog.contains(dialog.ownerDocument.activeElement)
		)
	).toBe(true);

	const item = panel.getByRole('button', { name: new RegExp(notice.title) });
	await expect(item).toContainText('Modula');
	await item.click();
	await expect(item).toHaveAttribute('aria-expanded', 'true');
	// The item's details, by its current `aria-controls`: reopening the panel
	// renders new ids, and React ids (`:r4:`) are not valid in `#id`.
	const detailsOf = async () =>
		page.locator(`[id="${await item.getAttribute('aria-controls')}"]`);
	const details = await detailsOf();
	await expect(details).toContainText('Seeded by the settings-page run.');
	await expect(
		details.getByRole('link', { name: 'Read the E2E guide' })
	).toHaveAttribute('href', 'https://example.com/modula-e2e');
	await evidence.capture(page, 'settings-notifications-1440');

	// Escape closes and gives focus back to the bell.
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await expect(bell).toBeFocused();

	// Dismiss removes it on the server: it stays gone after a reload.
	// Reopened, the panel still has the notification open.
	await bell.click();
	await expect(item).toHaveAttribute('aria-expanded', 'true');
	await (await detailsOf())
		.getByRole('button', { name: 'Dismiss', exact: true })
		.click();
	await expect(item).toHaveCount(0);
	await expect(close).toBeFocused();
	// The list must have loaded before its absence means anything.
	const listed = page.waitForResponse(
		(response) =>
			response.url().includes('/wpchill/v1/notifications') &&
			'GET' === response.request().method()
	);
	await page.reload();
	await listed;
	await page.getByRole('button', { name: /^Notifications/ }).click();
	await expect(
		page
			.getByRole('dialog', { name: 'Notifications' })
			.getByRole('button', { name: new RegExp(notice.title) })
	).toHaveCount(0);
});

// Galleries section (ticket 08).

function card(page, title) {
	return page.getByRole('region', { name: title, exact: true });
}

async function saveAndConfirm(page) {
	await saveButton(page).click();
	await expect(page.locator('.modula-admin-toast')).toHaveText(
		'Settings saved'
	);
}

test('Galleries: Trio cards are locked in Lite; Share by email is hidden', async ({
	page,
	evidence,
}) => {
	await openSettings(page, '&section=galleries');
	if ('lite' === mode) {
		for (const title of ['Standalone pages', 'Page with all galleries']) {
			const locked = card(page, title);
			await expect(
				locked.getByText('Trio', { exact: true })
			).toBeVisible();
			await expect(
				locked.getByText('Available with the Trio plan.')
			).toBeVisible();
			await expect(
				locked.getByRole('link', { name: /Upgrade/ })
			).toBeVisible();
		}
		await expect(
			page.getByRole('switch', { name: 'Galleries get their own page' })
		).toBeDisabled();
		await expect(
			page.getByRole('textbox', { name: 'Link parameter' })
		).toBeDisabled();
		await evidence.capture(page, 'settings-galleries-locked-1440');
	}

	// The design's card has no stored option yet (release gate, ticket 25).
	await expect(card(page, 'Image licensing')).toBeVisible();
	await expect(card(page, 'Share by email')).toHaveCount(0);
});

// Pro cases, registered below in a describe that skips in Lite.

async function standalonePagesCase({ page, context, evidence }) {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openSettings(page, '&section=galleries');
	const types = {
		gallery: {
			toggle: 'Galleries get their own page',
			slug: 'Gallery slug',
			fallback: 'modula-gallery',
			sample: 'wedding-day',
		},
		album: {
			toggle: 'Albums get their own page',
			slug: 'Album slug',
			fallback: 'modula-album',
			sample: 'summer-2026',
		},
	};
	const toggle = (type) =>
		page.getByRole('switch', { name: types[type].toggle });
	const slugField = (type) =>
		page.getByRole('textbox', { name: types[type].slug, exact: true });
	const parameter = () =>
		page.getByRole('textbox', { name: 'Link parameter', exact: true });
	const run = catalog.run.slice(-8);
	const original = {};
	// The examples show the site's own address (home URL without scheme).
	const site = new URL(catalog.galleries.visible.editor).host;

	// Live examples, with the default slug while a field is empty.
	for (const type of Object.keys(types)) {
		const { fallback, sample } = types[type];
		const wasOn =
			'true' === (await toggle(type).getAttribute('aria-checked'));
		if (!wasOn) {
			await toggle(type).click();
		}
		original[type] = { wasOn, slug: await slugField(type).inputValue() };
		await slugField(type).fill('');
		await expect(
			page.getByText(`${site}/${fallback}/${sample}/`)
		).toBeVisible();
		await slugField(type).fill(`e2e-${type}-${run}`);
		await expect(
			page.getByText(`${site}/e2e-${type}-${run}/${sample}/`)
		).toBeVisible();
	}
	const originalParameter = await parameter().inputValue();
	await parameter().fill('');
	await expect(
		page.getByText(`${site}/galleries/?gallery_id=89`)
	).toBeVisible();
	await parameter().fill('gid');
	await expect(page.getByText(`${site}/galleries/?gid=89`)).toBeVisible();

	const copy = page.getByRole('button', { name: 'Copy shortcode' });
	await copy.click();
	await expect(copy).toHaveText(/Copied/);
	expect(
		await page.evaluate(() => window.navigator.clipboard.readText())
	).toBe('[modula_all_galleries]');

	await saveAndConfirm(page);
	await evidence.capture(page, 'settings-galleries-saved-1440');
	await page.reload();
	for (const type of Object.keys(types)) {
		await expect(toggle(type)).toHaveAttribute('aria-checked', 'true');
		await expect(slugField(type)).toHaveValue(`e2e-${type}-${run}`);
	}
	await expect(parameter()).toHaveValue('gid');

	// The save flushed rewrite rules: the gallery resolves under the new slug.
	const response = await page.goto(
		`/?post_type=modula-gallery&p=${catalog.galleries.visible.id}`
	);
	expect(response.ok()).toBe(true);
	expect(
		new URL(page.url()).pathname.startsWith(`/e2e-gallery-${run}/`)
	).toBe(true);

	// Put the original values back through the page, which flushes again.
	await openSettings(page, '&section=galleries');
	await parameter().fill(originalParameter);
	for (const type of Object.keys(types)) {
		await slugField(type).fill(original[type].slug);
		if (!original[type].wasOn) {
			await toggle(type).click();
		}
	}
	await saveAndConfirm(page);
}

async function newGalleriesCase({ page, evidence }) {
	await openSettings(page, '&section=galleries');
	// Pro's card follows the Lite cards of the section.
	await expect(page.locator('.modula-admin-page__inner h3')).toHaveText([
		'Standalone pages',
		'Page with all galleries',
		'Image licensing',
		'New galleries',
	]);
	const preset = () => page.getByLabel('Default gallery preset');
	await preset().scrollIntoViewIfNeeded();
	await evidence.capture(page, 'settings-new-galleries-1440');

	const original = await preset().inputValue();
	const choices = await preset()
		.locator('option')
		.evaluateAll((options) => options.map((option) => option.value));
	const target = choices.find((value) => value !== original);
	expect(
		target,
		'the site lists at least one other preset choice'
	).toBeTruthy();

	await preset().selectOption(target);
	await saveAndConfirm(page);
	await page.reload();
	await expect(preset()).toHaveValue(target);

	// A preset that no longer exists (as if deleted in another tab): Pro
	// refuses it and the page shows Pro's message.
	await preset().evaluate((select) =>
		select.add(new window.Option('Deleted preset', '999999999'))
	);
	await preset().selectOption('999999999');
	await saveButton(page).click();
	await expect(page.locator('.modula-admin-toast.is-error')).toHaveText(
		'Choose an existing gallery preset as the default.'
	);
	await saveState(page, 'Unsaved changes');
	expect(await reloadAnswering(page, true)).toBe('beforeunload');

	await preset().selectOption(original);
	await saveAndConfirm(page);
}

// Trio cards are locked in Lite and New galleries is a Pro card. Skipping at
// describe level starts no evidence fixture for the skipped tests.
test.describe('Galleries with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test(
		'Galleries: standalone pages and the link parameter save and reopen',
		standalonePagesCase
	);
	test(
		'Galleries: New galleries saves the Default preset and shows Pro’s error for an unknown one',
		newGalleriesCase
	);
});

// Performance section (ticket 09).

const LOCAL_SITE_NOTE = 'Not available on a local site.';

function compressionControls(page) {
	const compression = card(page, 'Image compression');

	return {
		compression,
		toggle: compression.getByRole('switch', { name: 'Compression' }),
		thumbnails: compression.getByRole('group', { name: 'Thumbnails' }),
		lightbox: compression.getByRole('group', { name: 'Lightbox' }),
		note: compression.getByText(LOCAL_SITE_NOTE),
	};
}

test('Performance: Image compression is locked in Lite and disabled on a local site', async ({
	page,
	evidence,
}) => {
	await openSettings(page, '&section=performance');
	const { compression, toggle, note } = compressionControls(page);
	await expect(compression).toBeVisible();
	if ('lite' === mode) {
		await expect(
			compression.getByText('Trio', { exact: true })
		).toBeVisible();
		await expect(
			compression.getByText('Available with the Trio plan.')
		).toBeVisible();
		await expect(
			compression.getByRole('link', { name: /Upgrade/ })
		).toBeVisible();
		await expect(toggle).toBeDisabled();
	}
	if (fixture.compressionAvailable) {
		await expect(note).toHaveCount(0);
		return;
	}
	await expect(toggle).toBeDisabled();
	await expect(note).toBeVisible();
	await expect(toggle).toHaveAccessibleDescription(LOCAL_SITE_NOTE);
	await evidence.capture(page, `settings-performance-local-${mode}-1440`);
});

/**
 * A segmented control's choice other than the pressed one.
 *
 * @param {import('@playwright/test').Locator} group
 * @return {Promise<string>} Button label.
 */
async function otherChoice(group) {
	const pressed = await group
		.getByRole('button', { pressed: true })
		.allTextContents();

	return ['Lossless', 'Lossy', 'Glossy'].find(
		(label) => !pressed.includes(label)
	);
}

// Exact, since "Lossy" is also part of "Glossy".
function choice(group, label) {
	return group.getByRole('button', { name: label, exact: true });
}

async function compressionSaveCase({ page, context, evidence }) {
	// The site check passes for this actor's requests (visitor fixture); the
	// fixture's snapshot of `modula_speedup` restores the stored values.
	await context.setExtraHTTPHeaders({
		'X-Modula-E2E-Compression-Available': catalog.run,
	});
	await openSettings(page, '&section=performance');
	const { toggle, thumbnails, lightbox, note } = compressionControls(page);
	await expect(toggle).toBeEnabled();
	await expect(note).toHaveCount(0);

	// The types show only while compression is on.
	if ('true' === (await toggle.getAttribute('aria-checked'))) {
		await toggle.click();
	}
	await expect(toggle).toHaveAttribute('aria-checked', 'false');
	await expect(thumbnails).toHaveCount(0);
	await expect(lightbox).toHaveCount(0);
	await toggle.click();
	await expect(thumbnails).toBeVisible();
	await expect(lightbox).toBeVisible();

	const thumbnailChoice = await otherChoice(thumbnails);
	const lightboxChoice = await otherChoice(lightbox);
	await choice(thumbnails, thumbnailChoice).click();
	await choice(lightbox, lightboxChoice).click();
	await saveAndConfirm(page);
	await evidence.capture(page, 'settings-performance-saved-1440');

	await page.reload();
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	await expect(choice(thumbnails, thumbnailChoice)).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(choice(lightbox, lightboxChoice)).toHaveAttribute(
		'aria-pressed',
		'true'
	);

	// Off is stored too, and keeps the chosen types.
	await toggle.click();
	await saveAndConfirm(page);
	await page.reload();
	await expect(toggle).toHaveAttribute('aria-checked', 'false');
	await expect(thumbnails).toHaveCount(0);
	await toggle.click();
	await expect(choice(thumbnails, thumbnailChoice)).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	expect(await reloadAnswering(page, true)).toBe('beforeunload');
	await context.setExtraHTTPHeaders({});
}

// Image compression is a Trio card, locked in Lite.
test.describe('Performance with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test(
		'Performance: compression and its types save and reopen',
		compressionSaveCase
	);
});

// Protection section (ticket 10).

function watermarkControls(page) {
	const watermark = card(page, 'Watermark');

	return {
		watermark,
		thumbnail: watermark.getByRole('img', { name: 'Watermark image' }),
		choose: watermark.getByRole('button', {
			name: /^(Choose image|Replace)$/,
		}),
		remove: watermark.getByRole('button', { name: 'Remove', exact: true }),
		position: watermark.getByLabel('Position', { exact: true }),
		margin: watermark.getByRole('slider', { name: 'Margin' }),
		width: watermark.getByRole('spinbutton', { name: 'Width' }),
		height: watermark.getByRole('spinbutton', { name: 'Height' }),
		backup: watermark.getByRole('switch', {
			name: 'Keep the original images',
		}),
	};
}

test('Protection: Watermark is locked with the Business badge in Lite; Image Guardian follows it with Pro', async ({
	page,
	evidence,
}) => {
	await openSettings(page, '&section=protection');
	const { watermark, choose, position, margin, width, height, backup } =
		watermarkControls(page);
	await expect(watermark).toBeVisible();
	if ('pro' === mode) {
		// Pro's card follows the Lite card.
		await expect(page.locator('.modula-admin-page__inner h3')).toHaveText([
			'Watermark',
			'Image Guardian',
		]);
		return;
	}
	await expect(page.locator('.modula-admin-page__inner h3')).toHaveText([
		'Watermark',
	]);
	await expect(
		watermark.getByText('Business', { exact: true })
	).toBeVisible();
	await expect(
		watermark.getByText('Available with the Business plan.')
	).toBeVisible();
	await expect(
		watermark.getByRole('link', { name: /Upgrade/ })
	).toBeVisible();
	for (const control of [choose, position, margin, width, height, backup]) {
		await expect(control).toBeDisabled();
	}
	await evidence.capture(page, 'settings-protection-locked-1440');
});

/**
 * Chooses a catalog image in the media library the card opens.
 *
 * @param {import('@playwright/test').Page}    page
 * @param {import('@playwright/test').Locator} choose     The Choose image / Replace button.
 * @param {number}                             attachment Attachment ID.
 */
async function chooseLibraryImage(page, choose, attachment) {
	await choose.click();
	const library = page.locator('.media-modal:visible');
	await expect(library).toBeVisible();
	// The frame opens on Upload files while its image query is still empty.
	await library.getByRole('tab', { name: 'Media Library' }).click();
	// The run's attachments are the newest, so the first page lists them.
	await library.locator(`li.attachment[data-id="${attachment}"]`).click();
	await library.getByRole('button', { name: 'Use this image' }).click();
	await expect(library).toBeHidden();
}

async function watermarkSaveCase({ page, evidence }) {
	await openSettings(page, '&section=protection');
	const controls = watermarkControls(page);
	await expect(
		controls.watermark.getByText('Business', { exact: true }),
		'the dev site’s Pro license includes the Business plan'
	).toHaveCount(0);
	const [attachment] = catalog.attachments;
	// The card previews the thumbnail size, as the settings class does.
	const thumbnailSrc = new RegExp(
		`/${attachment.metadata.sizes.thumbnail.file.replace(/\./g, '\\.')}$`
	);
	const position =
		'top_left' === (await controls.position.inputValue())
			? 'center'
			: 'top_left';
	const keepOriginals =
		'true' !== (await controls.backup.getAttribute('aria-checked'));

	await chooseLibraryImage(page, controls.choose, attachment.id);
	await expect(controls.thumbnail).toHaveAttribute('src', thumbnailSrc);
	await controls.position.selectOption(position);
	await controls.margin.fill('23');
	await expect(controls.watermark.getByText('23 px')).toBeVisible();
	await controls.width.fill('120');
	await controls.height.fill('0');
	await controls.backup.click();
	await saveState(page, 'Unsaved changes');

	// Switching sections keeps the chosen image's preview.
	await nav(page)
		.getByRole('button', { name: 'Galleries', exact: true })
		.click();
	await nav(page)
		.getByRole('button', { name: 'Protection', exact: true })
		.click();
	await expect(controls.thumbnail).toHaveAttribute('src', thumbnailSrc);
	await saveAndConfirm(page);
	await evidence.capture(page, 'settings-protection-watermark-saved-1440');

	await page.reload();
	await expect(controls.thumbnail).toHaveAttribute('src', thumbnailSrc);
	await expect(controls.choose).toHaveText('Replace');
	await expect(controls.position).toHaveValue(position);
	await expect(controls.margin).toHaveValue('23');
	await expect(controls.width).toHaveValue('120');
	await expect(controls.height).toHaveValue('0');
	await expect(controls.backup).toHaveAttribute(
		'aria-checked',
		String(keepOriginals)
	);

	// Remove is stored too.
	await controls.remove.click();
	await expect(controls.thumbnail).toHaveCount(0);
	await saveAndConfirm(page);
	await page.reload();
	await expect(controls.thumbnail).toHaveCount(0);
	await expect(controls.choose).toHaveText('Choose image');
	await expect(controls.remove).toHaveCount(0);
}

async function imageGuardianCase({ page, evidence }) {
	await openSettings(page, '&section=protection');
	const guardian = card(page, 'Image Guardian');
	const sitewide = guardian.getByRole('switch', {
		name: 'Protect the whole site',
	});
	const notice = guardian.getByRole('textbox', { name: 'Protection notice' });
	const exceptions = guardian.getByRole('combobox', { name: 'Exceptions' });
	const blockDragging = guardian.getByRole('switch', {
		name: 'Block dragging images',
	});
	// A catalog page; the fixture titles pages "Modula E2E <catalog key>".
	const exceptionTitle = 'Modula E2E compactControls';
	const message = `Protected by ${catalog.run}`;

	// The other fields show only while site-wide protection is on.
	if ('true' === (await sitewide.getAttribute('aria-checked'))) {
		await sitewide.click();
	}
	await expect(notice).toHaveCount(0);
	await expect(exceptions).toHaveCount(0);
	await sitewide.click();
	await expect(notice).toBeVisible();
	await notice.fill(message);
	const blockDraggingAfter =
		'true' !== (await blockDragging.getAttribute('aria-checked'));
	await blockDragging.click();

	// The post picker searches posts and pages. Earlier exceptions go first;
	// each removal shrinks the list, so always remove the first chip.
	const chips = guardian.getByRole('button', { name: /^Remove / });
	while ((await chips.count()) > 0) {
		await chips.first().click();
	}
	await exceptions.fill('zz-no-such-post-zz');
	await expect(guardian.getByText('No posts or pages match.')).toBeVisible();
	await exceptions.fill('compactControls');
	const result = guardian
		.getByRole('option', { name: exceptionTitle, exact: true })
		.first();
	await expect(result).toBeVisible();
	await expect(exceptions).toHaveAttribute('aria-expanded', 'true');
	await result.click();
	await expect(exceptions).toHaveValue('');
	const removeException = guardian.getByRole('button', {
		name: `Remove ${exceptionTitle}`,
	});
	await expect(removeException).toBeVisible();
	await saveAndConfirm(page);
	await evidence.capture(page, 'settings-protection-guardian-saved-1440');

	await page.reload();
	await expect(sitewide).toHaveAttribute('aria-checked', 'true');
	await expect(notice).toHaveValue(message);
	await expect(blockDragging).toHaveAttribute(
		'aria-checked',
		String(blockDraggingAfter)
	);
	await expect(removeException).toBeVisible();

	// A removed exception is stored too; the fixture restores the option.
	await removeException.click();
	await saveAndConfirm(page);
	await page.reload();
	await expect(removeException).toHaveCount(0);
}

// Watermark is a Business card, locked in Lite; Image Guardian is Pro's.
test.describe('Protection with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test(
		'Protection: Watermark fields and its image save and reopen',
		watermarkSaveCase
	);
	test(
		'Protection: Image Guardian saves and reopens, and its post picker searches posts',
		imageGuardianCase
	);
});

const ROLES_NOTE = 'Administrators can always do everything.';
const GALLERY_PERMISSIONS = [
	'Edit own',
	'Edit others',
	'Publish',
	'Delete own',
	'Delete others',
	'Private',
];

/**
 * A matrix cell's checkbox, named "Role: Column".
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          role   Role name.
 * @param {string}                          column Column name.
 * @return {import('@playwright/test').Locator} Checkbox.
 */
function roleCell(page, role, column) {
	return page.getByRole('checkbox', { name: `${role}: ${column}` });
}

function rolesTable(page) {
	return page.getByRole('table', { name: 'Role permissions' });
}

function matrixRow(page, role) {
	return page.getByRole('row').filter({
		has: page.getByRole('rowheader', { name: role, exact: true }),
	});
}

/**
 * "Show N more roles" works with the keyboard and reveals every role; "Show
 * fewer roles" folds back to four. Sites with four roles or fewer have no
 * button.
 *
 * @param {import('@playwright/test').Page} page
 * @param {boolean}                         locked The Lite LockedCard disables it.
 */
async function expectShowMoreRoles(page, locked) {
	const rows = rolesTable(page).getByRole('rowheader');
	const hidden = fixture.matrixRoleCount - 4;
	if (hidden <= 0) {
		await expect(rows).toHaveCount(fixture.matrixRoleCount);
		await expect(
			page.getByRole('button', { name: /more role/ })
		).toHaveCount(0);
		return;
	}
	const more = page.getByRole('button', {
		name: `Show ${hidden} more role${1 === hidden ? '' : 's'}`,
	});
	await expect(rows).toHaveCount(4);
	if (locked) {
		await expect(more).toBeDisabled();
		return;
	}
	await more.focus();
	await page.keyboard.press('Enter');
	await expect(rows).toHaveCount(fixture.matrixRoleCount);
	const fewer = page.getByRole('button', { name: 'Show fewer roles' });
	await expect(fewer).toBeFocused();
	await expect(fewer).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Space');
	await expect(rows).toHaveCount(4);
	await expect(more).toHaveAttribute('aria-expanded', 'false');
}

async function rolesLockedCase({ page, evidence }) {
	await openSettings(page, '&section=roles');
	const locked = card(page, 'Role permissions');
	await expect(locked).toBeVisible();
	await expect(locked.getByText('Business', { exact: true })).toBeVisible();
	await expect(
		locked.getByText('Available with the Business plan.')
	).toBeVisible();
	await expect(locked.getByRole('link', { name: /Upgrade/ })).toBeVisible();
	await expect(page.getByText(ROLES_NOTE)).toBeVisible();
	// Without Pro Albums there is no Albums tab.
	await expect(page.getByRole('tab')).toHaveCount(0);
	for (const column of ['Access', ...GALLERY_PERMISSIONS, 'Upload']) {
		await expect(roleCell(page, 'Contributor', column)).toBeDisabled();
	}
	await expectShowMoreRoles(page, true);
	await evidence.capture(page, 'settings-roles-locked-1440');
}

// Skipped at describe level: a skip inside the test would run the evidence
// fixture's asset check on a page that never loaded.
test.describe('Roles in Lite', () => {
	test.skip('lite' !== mode, 'Pro unlocks the matrix.');
	test(
		'Roles: the matrix is locked with the Business badge in Lite',
		rolesLockedCase
	);
});

async function rolesSaveCase({ page, evidence }) {
	await openSettings(page, '&section=roles');
	// The absence checks below need the section's cards loaded.
	await expect(rolesTable(page)).toBeVisible();
	await expect(
		page.getByText('Business', { exact: true }),
		'the dev site’s Pro license includes the Business plan'
	).toHaveCount(0);
	await expect(page.getByText(ROLES_NOTE)).toBeVisible();
	const galleriesTab = page.getByRole('tab', { name: 'Galleries' });
	if ((await galleriesTab.count()) > 0) {
		await galleriesTab.click();
	}

	// Editors always upload: their Upload cell is not applicable.
	await expect(roleCell(page, 'Editor', 'Upload')).toHaveCount(0);
	await expect(
		matrixRow(page, 'Editor').getByText('Not applicable')
	).toHaveCount(1);

	// Turning Access off disables and clears the row, as the old card did; on
	// checks it. A row that starts off only shows its stored values, disabled.
	const access = roleCell(page, 'Contributor', 'Access');
	if (!(await access.isChecked())) {
		await access.click();
	}
	await access.click();
	for (const column of [...GALLERY_PERMISSIONS, 'Upload']) {
		const cell = roleCell(page, 'Contributor', column);
		await expect(cell).toBeDisabled();
		await expect(cell).not.toBeChecked();
	}
	await access.click();
	for (const column of [...GALLERY_PERMISSIONS, 'Upload']) {
		const cell = roleCell(page, 'Contributor', column);
		await expect(cell).toBeEnabled();
		await expect(cell).toBeChecked();
	}
	await roleCell(page, 'Contributor', 'Edit others').click();
	await roleCell(page, 'Contributor', 'Delete others').click();
	// An unchecked Upload is saved as false, and Pro removes the capability.
	await roleCell(page, 'Contributor', 'Upload').click();
	await saveState(page, 'Unsaved changes');
	await saveAndConfirm(page);
	await evidence.capture(page, 'settings-roles-saved-1440');

	await page.reload();
	const expected = {
		'Edit own': true,
		'Edit others': false,
		Publish: true,
		'Delete own': true,
		'Delete others': false,
		Private: true,
		Upload: false,
	};
	for (const [column, checked] of Object.entries(expected)) {
		await expect(roleCell(page, 'Contributor', column)).toBeChecked({
			checked,
		});
	}
	const caps = wordpress('settings-page-roles-state', {
		MODULA_E2E_MODE: mode,
	});
	expect(caps).toMatchObject({
		edit_galleries: true,
		edit_other_galleries: false,
		publish_galleries: true,
		delete_galleries: true,
		delete_others_galleries: false,
		read_private_galleries: true,
		upload_files: false,
	});

	await expectShowMoreRoles(page, false);
}

async function albumRolesCase({ page }) {
	await openSettings(page, '&section=roles');
	// Count the tabs only once the section's cards have loaded.
	await expect(rolesTable(page)).toBeVisible();
	const albumsTab = page.getByRole('tab', { name: 'Albums' });
	test.skip(
		0 === (await albumsTab.count()),
		'The dev site needs the Albums extension active.'
	);
	await albumsTab.click();
	await expect(albumsTab).toHaveAttribute('aria-selected', 'true');
	// Upload is offered on Galleries only.
	await expect(
		page.getByRole('columnheader', { name: 'Upload' })
	).toHaveCount(0);

	const galleryCapsBefore = galleryCaps(
		wordpress('settings-page-roles-state', { MODULA_E2E_MODE: mode })
	);
	const access = roleCell(page, 'Contributor', 'Access');
	if (await access.isChecked()) {
		await access.click();
	}
	await access.click();
	await roleCell(page, 'Contributor', 'Publish').click();
	await saveAndConfirm(page);

	await page.reload();
	await albumsTab.click();
	for (const column of GALLERY_PERMISSIONS) {
		await expect(roleCell(page, 'Contributor', column)).toBeChecked({
			checked: 'Publish' !== column,
		});
	}
	const caps = wordpress('settings-page-roles-state', {
		MODULA_E2E_MODE: mode,
	});
	expect(caps).toMatchObject({
		edit_albums: true,
		edit_others_albums: true,
		publish_albums: false,
		delete_albums: true,
		delete_others_albums: true,
		read_private_albums: true,
	});
	// Album choices leave the gallery capabilities as they were.
	expect(galleryCaps(caps)).toEqual(galleryCapsBefore);
}

/**
 * @param {Object<string, boolean>} caps Capabilities the state action reports.
 * @return {Object<string, boolean>} The gallery ones (and upload).
 */
function galleryCaps(caps) {
	return Object.fromEntries(
		Object.entries(caps).filter(([cap]) => !cap.endsWith('_albums'))
	);
}

// Roles is a Business card, locked in Lite. The fixture restores the roles
// option and the role table.
test.describe('Roles with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test(
		'Roles: matrix choices save, reopen and become capabilities',
		rolesSaveCase
	);
	test(
		'Roles: the Albums tab saves album permissions on their own keys',
		albumRolesCase
	);
});

/**
 * The Accounts card's row for one account (its first row: Vimeo's keys sit
 * in rows of their own inside it).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          name Account name.
 * @return {import('@playwright/test').Locator} Row.
 */
function accountRow(page, name) {
	return card(page, 'Accounts')
		.locator('.modula-admin-row')
		.filter({ hasText: name })
		.first();
}

async function connectionsLockedCase({ page, evidence }) {
	await openSettings(page, '&section=connections');
	const accounts = card(page, 'Accounts');
	await expect(accounts).toBeVisible();
	const plans = { Instagram: 'Trio', YouTube: 'Starter', Vimeo: 'Starter' };
	for (const [name, plan] of Object.entries(plans)) {
		const row = accountRow(page, name);
		await expect(row.getByText(plan, { exact: true })).toBeVisible();
		await expect(row.getByText('Not connected')).toBeVisible();
		await expect(
			row.getByRole('link', {
				name: `Upgrade for ${name} (opens in a new tab)`,
			})
		).toHaveAttribute('href', /wp-modula\.com\/pricing/);
	}
	// Locked accounts offer no connection and no Vimeo keys.
	await expect(accounts.getByRole('link', { name: /^Connect/ })).toHaveCount(
		0
	);
	await expect(
		accounts.getByRole('button', { name: 'Set up Vimeo' })
	).toHaveCount(0);
	await evidence.capture(page, 'settings-connections-locked-1440');
}

test.describe('Connections in Lite', () => {
	test.skip('lite' !== mode, 'Pro unlocks the accounts.');
	test(
		'Connections: each account is locked with its own plan badge',
		connectionsLockedCase
	);
});

// The case connects YouTube and Vimeo with stand-in tokens and leaves
// Instagram not connected; restore puts the real tokens and keys back. It
// seeds here, not in the setup step, so earlier setup checks keep the site's
// real YouTube connection.
async function connectionsSaveCase({ page, context, evidence }) {
	wordpress('settings-page-connections-seed', { MODULA_E2E_MODE: mode });
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openSettings(page, '&section=connections');
	const accounts = card(page, 'Accounts');
	await expect(accounts).toBeVisible();
	await expect(
		accounts.getByText(/^(Trio|Starter)$/),
		'the dev site’s Pro license includes Trio'
	).toHaveCount(0);

	// Instagram: Connect opens Pro's sign-in.
	const instagram = accountRow(page, 'Instagram');
	await expect(instagram.getByText('Not connected')).toBeVisible();
	await expect(
		instagram.getByRole('link', { name: 'Connect Instagram' })
	).toHaveAttribute('href', /^https?:\/\//);

	// YouTube: Refresh and Disconnect while connected; Disconnect acts at once.
	const youtube = accountRow(page, 'YouTube');
	await expect(youtube.getByText('Connected', { exact: true })).toBeVisible();
	await expect(
		youtube.getByRole('button', { name: 'Refresh YouTube' })
	).toBeVisible();
	await youtube.getByRole('button', { name: 'Disconnect YouTube' }).click();
	await expect(youtube.getByText('Not connected')).toBeVisible();
	await expect(
		youtube.getByRole('link', { name: 'Connect YouTube' })
	).toHaveAttribute('href', /^https?:\/\//);
	await saveState(page, 'All changes saved');

	// Vimeo: the keys are read-only while connected.
	await accounts.getByRole('button', { name: 'Set up Vimeo' }).click();
	const clientId = accounts.getByRole('textbox', {
		name: 'Client ID',
		exact: true,
	});
	const secret = accounts.getByLabel('Client secret', { exact: true });
	await expect(clientId).toHaveValue('modula-e2e-client');
	await expect(clientId).not.toBeEditable();
	await expect(secret).toHaveAttribute('type', 'password');

	const copy = accounts.getByRole('button', { name: 'Copy Redirect URI' });
	await copy.click();
	await expect(copy).toHaveText(/Copied/);
	expect(
		await page.evaluate(() => window.navigator.clipboard.readText())
	).toContain('action=save_modula_video_vimeo_token');

	await accounts.getByRole('button', { name: 'Disconnect Vimeo' }).click();
	await expect(clientId).toBeEditable();
	const newId = `modula-e2e-${catalog.run.slice(-8)}`;
	await clientId.fill(newId);
	await secret.fill('modula-e2e-secret-2');
	await saveState(page, 'Unsaved changes');
	await saveAndConfirm(page);
	await evidence.capture(page, 'settings-connections-saved-1440');

	await page.reload();
	await accounts.getByRole('button', { name: 'Set up Vimeo' }).click();
	await expect(clientId).toHaveValue(newId);
	await expect(secret).toHaveValue('modula-e2e-secret-2');
	// With keys stored, Connect goes to Vimeo with the new client ID.
	await expect(
		accounts.getByRole('link', { name: 'Connect Vimeo' })
	).toHaveAttribute('href', new RegExp(`client_id=${newId}`));
}

test.describe('Connections with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test(
		'Connections: accounts connect and disconnect, and the Vimeo keys save and reopen',
		connectionsSaveCase
	);
});

function senderControls(page) {
	const sender = card(page, 'Sender');

	return {
		sender,
		fromName: sender.getByRole('textbox', { name: 'From name' }),
		fromEmail: sender.getByRole('textbox', { name: 'From email' }),
		replyTo: sender.getByRole('textbox', { name: 'Reply-to' }),
		logo: sender.getByRole('img', { name: 'Logo' }),
		chooseLogo: sender.getByRole('button', {
			name: /^(Choose image|Replace)$/,
		}),
		removeLogo: sender.getByRole('button', {
			name: 'Remove',
			exact: true,
		}),
		testEmail: page.getByRole('button', { name: 'Send a test email' }),
	};
}

async function emailLockedCase({ page, evidence }) {
	await openSettings(page, '&section=email');
	const controls = senderControls(page);
	await expect(controls.sender).toBeVisible();
	await expect(
		controls.sender.getByText('Business', { exact: true })
	).toBeVisible();
	await expect(
		controls.sender.getByText('Available with the Business plan.')
	).toBeVisible();
	await expect(
		controls.sender.getByRole('link', { name: /Upgrade/ })
	).toBeVisible();
	// The design's tabs show, disabled, with Sender selected.
	await expect(page.getByRole('tab', { name: 'Sender' })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	for (const name of ['Sender', 'Invitation', 'Photographer notification']) {
		await expect(page.getByRole('tab', { name })).toBeDisabled();
	}
	for (const control of [
		controls.fromName,
		controls.fromEmail,
		controls.replyTo,
		controls.chooseLogo,
		controls.testEmail,
	]) {
		await expect(control).toBeDisabled();
	}
	await expect(controls.replyTo).toHaveAttribute(
		'placeholder',
		'Same as From email'
	);
	await evidence.capture(page, 'settings-email-locked-1440');
}

test.describe('Email in Lite', () => {
	test.skip('lite' !== mode, 'Pro unlocks the Email section.');
	test(
		'Email: the section is locked with the Business badge',
		emailLockedCase
	);
});

// The fixture restores modula_image_proofing_emails afterwards. The test
// email is not clicked: it sends mail.
async function emailSaveCase({ page, evidence }) {
	await openSettings(page, '&section=email');
	const controls = senderControls(page);
	await expect(controls.sender).toBeVisible();
	await expect(
		controls.sender.getByText('Business', { exact: true }),
		'the dev site’s Pro license includes the Business plan'
	).toHaveCount(0);
	const run = catalog.run.slice(-8);
	const sender = {
		name: `Modula E2E ${run}`,
		email: `modula-e2e-${run}@example.com`,
		replyTo: `reply-${run}@example.com`,
	};
	const subjects = {
		Invitation: `Invitation ${run}`,
		'Photographer notification': `Selection ${run}`,
	};
	const [attachment] = catalog.attachments;

	await controls.fromName.fill(sender.name);
	await controls.fromEmail.fill(sender.email);
	await controls.replyTo.fill(sender.replyTo);
	await chooseLibraryImage(page, controls.chooseLogo, attachment.id);
	await expect(controls.logo).toBeVisible();
	// The test email uses the saved sender, so it waits for the Save.
	await expect(controls.testEmail).toBeDisabled();
	await expect(page.getByText('Save your changes first.')).toBeVisible();

	// Each template tab: its own card with Subject and the message editor.
	for (const [tab, subject] of Object.entries(subjects)) {
		await page.getByRole('tab', { name: tab }).click();
		const template = card(page, `${tab} email`);
		await expect(
			template.getByText('Message', { exact: true })
		).toBeVisible();
		await template
			.getByRole('textbox', { name: 'Subject', exact: true })
			.fill(subject);
		await expect(
			page.getByRole('button', { name: 'Reset to default' })
		).toBeVisible();
	}
	await saveState(page, 'Unsaved changes');
	await saveAndConfirm(page);
	await page.getByRole('tab', { name: 'Sender' }).click();
	await expect(controls.testEmail).toBeEnabled();
	await evidence.capture(page, 'settings-email-saved-1440');

	await page.reload();
	await expect(controls.fromName).toHaveValue(sender.name);
	await expect(controls.fromEmail).toHaveValue(sender.email);
	await expect(controls.replyTo).toHaveValue(sender.replyTo);
	await expect(controls.logo).toBeVisible();
	await expect(controls.chooseLogo).toHaveText('Replace');
	for (const [tab, subject] of Object.entries(subjects)) {
		await page.getByRole('tab', { name: tab }).click();
		await expect(
			card(page, `${tab} email`).getByRole('textbox', {
				name: 'Subject',
				exact: true,
			})
		).toHaveValue(subject);
	}

	// Removing the logo is stored too.
	await page.getByRole('tab', { name: 'Sender' }).click();
	await controls.removeLogo.click();
	await saveAndConfirm(page);
	await page.reload();
	await expect(controls.logo).toHaveCount(0);
	await expect(controls.chooseLogo).toHaveText('Choose image');
}

function templateControls(page, tab) {
	const template = card(page, `${tab} email`);
	const modes = template.getByRole('group', { name: 'Editor mode' });

	return {
		subject: template.getByRole('textbox', {
			name: 'Subject',
			exact: true,
		}),
		message: template.getByRole('textbox', { name: 'Message' }),
		visual: modes.getByRole('button', { name: 'Visual', exact: true }),
		code: modes.getByRole('button', { name: 'Code', exact: true }),
		chip: (token) =>
			template
				.getByRole('group', { name: 'Insert' })
				.getByRole('button', { name: token, exact: true }),
		reset: page.getByRole('button', { name: 'Reset to default' }),
		resetStatus: page.getByText(
			'Template reset to default. Save to keep it.'
		),
	};
}

async function openInvitation(page) {
	await openSettings(page, '&section=email');
	await page.getByRole('tab', { name: 'Invitation' }).click();

	return templateControls(page, 'Invitation');
}

// Reset only puts Pro's defaults back as edits; the Save stores them, and
// the fixture restores the option afterwards.
async function emailTemplateCase({ page, evidence }) {
	const run = catalog.run.slice(-8);
	const subject = `Invitation body ${run}`;
	const link = '<a href="{{gallery_link}}">Open</a>';
	// Visual shows a simple link as a `[label](url)` token.
	const linkToken = '[Open]({{gallery_link}})';
	let controls = await openInvitation(page);
	await expect(controls.visual).toHaveAttribute('aria-pressed', 'true');

	// Code: the stored HTML, a whole document.
	await controls.code.click();
	await controls.message.fill(
		`<html>\n<body>\n<p>Hi ${run}</p>\n<p>${link}</p>\n</body>\n</html>`
	);
	// Visual: the body as paragraphs, the link as its token.
	await controls.visual.click();
	await expect(controls.message).toHaveValue(`Hi ${run}\n\n${linkToken}`);
	await controls.message.fill(`Hi ${run},\nwelcome to \n\n${linkToken}`);
	// A chip goes where the cursor is: after "welcome to ".
	const caret = `Hi ${run},\nwelcome to `.length;
	await controls.message.evaluate((textarea, offset) => {
		textarea.focus();
		textarea.setSelectionRange(offset, offset);
	}, caret);
	await controls.chip('{{gallery_name}}').click();
	const visualText = `Hi ${run},\nwelcome to {{gallery_name}}\n\n${linkToken}`;
	await expect(controls.message).toHaveValue(visualText);
	await evidence.capture(page, 'settings-email-template-visual-1440');

	// Only the edited paragraph is rewritten; the link's stays as it was.
	const edited = `<html>\n<body>\n<p>Hi ${run},<br>welcome to {{gallery_name}}</p>\n<p>${link}</p>\n</body>\n</html>`;
	await controls.code.click();
	await expect(controls.message).toHaveValue(edited);
	const stored = edited.replace('>Open<', '>Open the gallery<');
	await controls.message.fill(stored);
	await controls.subject.fill(subject);
	await saveState(page, 'Unsaved changes');
	await saveAndConfirm(page);

	// Reopened: the same HTML in Code, the same paragraphs in Visual.
	await page.reload();
	controls = await openInvitation(page);
	await expect(controls.subject).toHaveValue(subject);
	await expect(controls.message).toHaveValue(
		visualText.replace('[Open]', '[Open the gallery]')
	);
	await controls.code.click();
	await expect(controls.message).toHaveValue(stored);

	// Reset to default: Pro's subject and body come back as unsaved edits.
	await controls.reset.click();
	await expect(controls.subject).toHaveValue('Image Proofing Invitation');
	await expect(controls.resetStatus).toBeVisible();
	await saveState(page, 'Unsaved changes');
	await controls.visual.click();
	await expect(controls.message).toHaveValue(
		'{{logo}}\n\n{{intro_text}}\n\n[{{gallery_name}}]({{gallery_link}})'
	);
	await saveAndConfirm(page);
	await expect(controls.resetStatus).toHaveCount(0);

	await page.reload();
	controls = await openInvitation(page);
	await expect(controls.subject).toHaveValue('Image Proofing Invitation');
	await controls.code.click();
	await expect(controls.message).toHaveValue(/<!doctype html>/i);
	await expect(controls.message).toHaveValue(
		/<p>\{\{intro_text\}\}<\/p>\s*<a href="\{\{gallery_link\}\}">\{\{gallery_name\}\}<\/a>/
	);
	await evidence.capture(page, 'settings-email-template-reset-1440');
}

test.describe('Email with Pro', () => {
	test.skip('pro' !== mode, 'Needs Compatible Pro.');
	test(
		'Email: sender, logo and template subjects save and reopen',
		emailSaveCase
	);
	test(
		'Email: a template message edits in Visual and Code, takes a chip, resets, and reopens',
		emailTemplateCase
	);
});

// Debug: every request carries the visitor fixture's
// `X-Modula-E2E-Debug-Log-Root`, so the Modula Debug Log lives in the run's
// own uploads folder and Clear never touches the site's log. The fixture's
// snapshot restores the `modula_debug_log` state.
const DEBUG_LOG_ROOT = { 'X-Modula-E2E-Debug-Log-Root': catalog.run };

function debugControls(page) {
	const logFile = page.getByRole('group', { name: 'Log file' });

	return {
		toggle: page.getByRole('switch', { name: 'Record errors for support' }),
		logFile,
		status: logFile.getByRole('status'),
		download: logFile.getByRole('button', {
			name: 'Download',
			exact: true,
		}),
		clear: logFile.getByRole('button', { name: 'Clear', exact: true }),
	};
}

async function saveDebugSection(page) {
	await saveButton(page).click();
	await expect(page.locator('.modula-admin-toast')).toHaveText(
		'Settings saved'
	);
	await saveState(page, 'All changes saved');
}

async function debugLogCase({ page, context, evidence }, testInfo) {
	await context.setExtraHTTPHeaders(DEBUG_LOG_ROOT);
	await openSettings(page, '&section=diagnostics');
	await expectSection(page, 'Debug');
	const controls = debugControls(page);
	await expect(
		page.getByRole('heading', { level: 3, name: 'Debug log' })
	).toBeVisible();
	// Start from logging off; the run's log is empty, so Log file is hidden.
	if (await controls.toggle.isChecked()) {
		await controls.toggle.click();
		await saveDebugSection(page);
	}
	await expect(controls.logFile).toBeHidden();

	await controls.toggle.click();
	await expect(controls.status).toHaveText('Turns itself off after 7 days.');
	await expect(controls.download).toBeDisabled();
	await expect(controls.clear).toBeDisabled();

	// A service that cannot enable fails the Save with its reason.
	await context.setExtraHTTPHeaders({
		...DEBUG_LOG_ROOT,
		'X-Modula-E2E-Debug-Log-Unavailable': catalog.run,
	});
	await saveButton(page).click();
	await expect(page.locator('.modula-admin-toast.is-error')).toHaveText(
		'Modula Debug Log is busy or unavailable. Inspect its status before retrying.'
	);
	await saveState(page, 'Unsaved changes');
	await context.setExtraHTTPHeaders(DEBUG_LOG_ROOT);
	await saveDebugSection(page);
	await evidence.capture(page, 'settings-debug-on-1440');

	await page.reload();
	await expectSection(page, 'Debug');
	await expect(controls.toggle).toBeChecked();
	await expect(controls.status).toHaveText(
		/^Turns itself off on .+\. Nothing recorded yet\.$/
	);
	await expect(controls.download).toBeDisabled();

	const { message } = wordpress('settings-page-debug-log-seed', {
		MODULA_E2E_MODE: mode,
	});
	await page.reload();
	await expect(controls.status).toHaveText(
		/^Turns itself off on .+\. Log size: .+\.$/
	);
	await evidence.capture(page, 'settings-debug-log-1440');

	// Download goes through the authenticated route and saves the log.
	const downloading = page.waitForEvent('download');
	await controls.download.click();
	const download = await downloading;
	expect(download.suggestedFilename()).toBe('modula-debug.jsonl');
	const target = testInfo.outputPath('modula-debug.jsonl');
	await download.saveAs(target);
	expect(fs.readFileSync(target, 'utf8')).toContain(message);

	await controls.clear.click();
	await expect(
		page.getByRole('status').filter({ hasText: 'Log cleared.' })
	).toBeVisible();
	await expect(controls.status).toHaveText(
		/^Turns itself off on .+\. Nothing recorded yet\.$/
	);
	await expect(controls.clear).toBeDisabled();

	// Off with an empty log: nothing to download, so Log file goes away.
	await controls.toggle.click();
	await expect(controls.logFile).toBeHidden();
	await saveDebugSection(page);
	await page.reload();
	await expect(controls.toggle).not.toBeChecked();
	await expect(controls.logFile).toBeHidden();
	await context.setExtraHTTPHeaders({});
}

test.describe('Debug in Lite', () => {
	test.skip('lite' !== mode, 'The Debug section is the same with Pro.');
	test(
		'Debug: the log turns on with a failed attempt, saves, reopens, downloads and clears',
		debugLogCase
	);
});
