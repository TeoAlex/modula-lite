const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { openSettingsSection } = require('./settings-panel.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);
// A small edit on the shared gallery: the stored width is read first and put
// back in `finally`, so later specs see it unchanged.
const gallery = catalog.galleries.visible;
const saveStatus = '.modula-takeover__topbar-save-status';

async function openEditor(page) {
	await page.goto(gallery.editor);
	await expect(
		page.getByRole('navigation', { name: 'Settings sections' })
	).toBeVisible();
}

async function readWidth(page) {
	const settings = await page.evaluate(
		async (id) =>
			window.wp.apiFetch({ path: `/modula/v2/gallery/${id}/settings` }),
		gallery.id
	);
	return settings.general.width;
}

async function writeWidth(page, width) {
	await page.evaluate(
		async ({ id, value }) =>
			window.wp.apiFetch({
				path: `/modula/v2/gallery/${id}/settings`,
				method: 'PATCH',
				data: { general: { width: value } },
			}),
		{ id: gallery.id, value: width }
	);
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {Promise<{ number: import('@playwright/test').Locator, unit: import('@playwright/test').Locator }>} Gallery width's number box and px / % toggle.
 */
async function openGalleryWidth(page) {
	const panel = await openSettingsSection(page, 'Layout');
	return {
		number: panel.getByRole('textbox', {
			name: 'Gallery width',
			exact: true,
		}),
		unit: panel.getByRole('group', {
			name: 'Gallery width unit',
			exact: true,
		}),
	};
}

async function expectWidth(controls, expectedNumber, expectedUnit) {
	await expect(controls.number).toHaveValue(expectedNumber);
	await expect(
		controls.unit.getByRole('button', { name: expectedUnit, exact: true })
	).toHaveAttribute('aria-pressed', 'true');
}

test('Gallery width switches between px and %, undoes, reopens and reaches visitors (ticket 74)', async ({
	page,
	evidence,
}) => {
	await openEditor(page);
	const original = await readWidth(page);
	try {
		await writeWidth(page, '100%');
		await openEditor(page);
		let width = await openGalleryWidth(page);
		await expectWidth(width, '100', '%');
		await evidence.capture(page, 'gallery-width-percent');

		// The toggle keeps the number and changes only the unit.
		await width.unit
			.getByRole('button', { name: 'px', exact: true })
			.click();
		await expectWidth(width, '100', 'px');
		await expect.poll(() => readWidth(page)).toBe('100px');

		await page
			.getByRole('banner')
			.getByRole('button', { name: /^Undo: / })
			.click();
		await expectWidth(width, '100', '%');
		await expect.poll(() => readWidth(page)).toBe('100%');

		await width.unit
			.getByRole('button', { name: 'px', exact: true })
			.click();
		await width.number.fill('600');
		await expect.poll(() => readWidth(page)).toBe('600px');
		await expect(page.locator(saveStatus)).toHaveAttribute(
			'data-save-status',
			'saved'
		);

		await openEditor(page);
		width = await openGalleryWidth(page);
		await expectWidth(width, '600', 'px');
		await evidence.capture(page, 'gallery-width-px-reopened');

		const visitor = await evidence.anonymous({ width: 1440, height: 1000 });
		try {
			const publicPage = await visitor.newPage();
			await publicPage.goto(catalog.pages.visible);
			const root = publicPage.locator(`#modula-${gallery.id}`);
			await expect(root).toBeVisible();
			await expect(root).toHaveCSS('width', '600px');
			await evidence.capture(publicPage, 'gallery-width-px-visitor');
		} finally {
			await evidence.closeVisitor(visitor);
		}
	} finally {
		await writeWidth(page, original);
	}
});
