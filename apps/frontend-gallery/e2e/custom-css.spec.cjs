// Custom CSS (ticket 73): typed in the editor's code field across a
// Cmd/Ctrl+S save sent from the field, Tab and Shift+Tab indent, Escape then Tab leaves the field, the
// CSS saves and reopens with its line breaks and prints unescaped for
// visitors. The case restores the gallery's Custom CSS, since other specs
// paint this catalog gallery.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./evidence.cjs');
const { openSettingsSection } = require('./settings-panel.cjs');
const { saveEditor } = require('./editor-save.cjs');

const catalog = JSON.parse(
	fs.readFileSync(path.join(process.env.MODULA_E2E_RUN_DIR, 'catalog.json'))
);

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 * @return {Promise<string>} The stored Custom CSS.
 */
function storedCss(page, galleryId) {
	return page.evaluate(
		async (id) =>
			(
				await window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
				})
			).style.customCss,
		galleryId
	);
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 * @param {string}                          css
 * @return {Promise<string>} The Custom CSS the server stored.
 */
function saveCss(page, galleryId, css) {
	return page.evaluate(
		async ({ id, customCss }) =>
			(
				await window.wp.apiFetch({
					path: `/modula/v2/gallery/${id}/settings`,
					method: 'PATCH',
					data: { style: { customCss } },
				})
			).style.customCss,
		{ id: galleryId, customCss: css }
	);
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number}                          galleryId
 * @return {Promise<import('@playwright/test').Response>} The next successful settings save.
 */
function nextSave(page, galleryId) {
	return page.waitForResponse(
		(response) =>
			response
				.url()
				.includes(`/modula/v2/gallery/${galleryId}/settings`) &&
			response.request().method() !== 'GET' &&
			response.ok()
	);
}

/**
 * @param {import('@playwright/test').Page} page
 * @return {import('@playwright/test').Locator} The Custom CSS code field.
 */
function cssField(page) {
	return page.getByRole('textbox', { name: 'Custom CSS', exact: true });
}

test('Custom CSS keeps its lines and caret, indents with Tab, and paints unescaped', async ({
	page,
	evidence,
}) => {
	const gallery = catalog.galleries.visible;
	const root = `#modula-${gallery.id}`;
	await page.goto(gallery.editor);
	const original = await storedCss(page, gallery.id);
	try {
		await openSettingsSection(page, 'CSS');
		const field = cssField(page);
		await field.click();
		await page.keyboard.press('ControlOrMeta+a');
		await page.keyboard.press('Delete');

		// `<` makes the saved CSS differ from the typed text, as any server
		// cleanup would: the field must keep its own text and caret.
		const firstSave = nextSave(page, gallery.id);
		await page.keyboard.type(`/* a<b */\n${root} {\n`);
		// Saved from inside the field: the shortcut works from text fields.
		await saveEditor(page, { shortcut: true });
		await firstSave;
		await page.waitForTimeout(500);
		await expect(field).toHaveValue(`/* a<b */\n${root} {\n`);
		await expect(field).toBeFocused();
		expect(await field.evaluate((el) => el.selectionStart)).toBe(
			`/* a<b */\n${root} {\n`.length
		);

		await page.keyboard.press('Tab');
		await page.keyboard.type('outline: 7px solid rgb(17, 34, 51);\n');
		await page.keyboard.press('Tab');
		await page.keyboard.press('Tab');
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.type(
			'content: "\\201C";\n}\n.modula-items > .modula-item {\n'
		);
		await page.keyboard.press('Tab');
		await page.keyboard.type('outline-offset: 2px;\n}');
		const typed =
			`/* a<b */\n${root} {\n` +
			'  outline: 7px solid rgb(17, 34, 51);\n' +
			'  content: "\\201C";\n}\n' +
			'.modula-items > .modula-item {\n' +
			'  outline-offset: 2px;\n}';
		await expect(field).toHaveValue(typed);

		const saved = typed.replace('a<b', 'ab');
		await page.keyboard.press('Escape');
		await page.keyboard.press('Tab');
		await expect(field).not.toBeFocused();
		await saveEditor(page);
		await expect(field).toHaveValue(saved);
		expect(await storedCss(page, gallery.id)).toBe(saved);

		await page.reload();
		await openSettingsSection(page, 'CSS');
		await expect(cssField(page)).toHaveValue(saved);
		await evidence.capture(page, 'custom-css-reopened');

		const visitor = await evidence.anonymous();
		try {
			const publicPage = await visitor.newPage();
			await publicPage.goto(catalog.pages.visible);
			const galleryRoot = publicPage.locator(root);
			await expect(galleryRoot).toHaveCSS('outline-width', '7px');
			await expect(galleryRoot).toHaveCSS(
				'outline-color',
				'rgb(17, 34, 51)'
			);
			const styles = await publicPage
				.locator('style')
				.evaluateAll((nodes) => nodes.map((node) => node.textContent));
			expect(styles.some((text) => text.includes(saved))).toBe(true);
			await evidence.capture(publicPage, 'custom-css-visitor');
		} finally {
			await evidence.closeVisitor(visitor);
		}
	} finally {
		await saveCss(page, gallery.id, original);
	}
});
