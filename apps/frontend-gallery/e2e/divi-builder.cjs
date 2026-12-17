/* The Divi 5 Visual Builder as the Divi specs drive it. */

const { expect } = require('./evidence.cjs');

const BUILDER_FRAME = 'iframe#et-vb-app-frame';
// Divi's class for modula/divi-gallery; the Divi 4 module's class is modula_gallery.
const MODULE = '.et_pb_module.modula_divi_gallery';
// Divi's default phone view applies below this canvas width.
const DIVI_PHONE_BREAKPOINT = 768;

/**
 * Open a page in the Divi 5 Visual Builder and wait for the Divi module inside its app frame.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}                          url Page permalink.
 * @return {Promise<import('@playwright/test').FrameLocator>} App frame.
 */
async function openBuilder(page, url) {
	const builder = new URL(url);
	builder.searchParams.set('et_fb', '1');
	await page.goto(builder.toString());
	await expect(page.locator(BUILDER_FRAME)).toBeAttached({ timeout: 60000 });
	const frame = page.frameLocator(BUILDER_FRAME);
	await expect(frame.locator(MODULE).first()).toBeVisible({
		timeout: 60000,
	});
	return frame;
}

/**
 * The width of the builder's canvas: the app frame's own window.
 *
 * @param {import('@playwright/test').FrameLocator} frame App frame.
 * @return {Promise<number>} Width in CSS pixels.
 */
function canvasWidth(frame) {
	return frame.locator('body').evaluate(() => window.innerWidth);
}

/**
 * The address of the document in the app frame; it changes when a link is followed there.
 *
 * @param {import('@playwright/test').FrameLocator} frame App frame.
 * @return {Promise<string>} URL.
 */
function frameUrl(frame) {
	return frame.locator('body').evaluate(() => window.location.href);
}

/**
 * Switch the builder to Divi's phone view, as the author does in the page bar, and wait until the
 * canvas is narrower than Divi's phone breakpoint and has stopped changing width.
 *
 * @param {import('@playwright/test').Page}         page  Builder page.
 * @param {import('@playwright/test').FrameLocator} frame App frame.
 * @return {Promise<number>} Canvas width in phone view.
 */
async function switchToPhoneView(page, frame) {
	await page
		.locator('button.et-vb-page-bar-responsive-button--phone')
		.click();
	let previous = null;
	let width = null;
	await expect
		.poll(
			async () => {
				previous = width;
				width = await canvasWidth(frame);
				return width < DIVI_PHONE_BREAKPOINT && width === previous;
			},
			{ timeout: 15000, intervals: [250] }
		)
		.toBe(true);
	return width;
}

/**
 * Names of the modules selected in the builder. Selection is Divi state, so it is read from
 * Divi's own stores in the app frame.
 *
 * @param {import('@playwright/test').FrameLocator} frame App frame.
 * @return {Promise<string[]>} Module names, such as modula/divi-gallery.
 */
function selectedModuleNames(frame) {
	return frame.locator('body').evaluate(() => {
		const { select } = window.vendor.wp.data;
		return Array.from(
			select('divi/events').getSelectedModules(),
			({ id }) => select('divi/edit-post').getModuleName(id)
		);
	});
}

module.exports = {
	MODULE,
	canvasWidth,
	frameUrl,
	openBuilder,
	selectedModuleNames,
	switchToPhoneView,
};
