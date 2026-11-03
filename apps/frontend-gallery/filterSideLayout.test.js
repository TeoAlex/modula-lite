/*
 * Seam: a side filter bar ("Left", "Right", "Left and right") sits beside the
 * layout, whatever the layout's root (Lite editor-redesign ticket 97). The
 * Grid layout's root is `.modula-masonry-react-host`, not `.modula-items`:
 * keying the rules on `.modula-items` drew both "Left and right" bars to the
 * right of its tiles, and the tiles didn't fill the space between them.
 *
 * jsdom has no layout: the test reads the compiled chrome CSS through
 * `getComputedStyle` and sorts the shell's children by `order` as flexbox does.
 *
 * @jest-environment jsdom
 */

import fs from 'fs';
import path from 'path';
import { compileString } from 'sass';
import {
	resolveFilterBarPlacements,
	resolveFilterLayoutShellClass,
} from '../gallery-shared/utils/filterBarModel';

/**
 * Reads this folder's partials (`@use 'radii'`) through Node: under jsdom,
 * Sass's own file access is unavailable.
 */
const partialImporter = {
	canonicalize: (url) => new URL(`partial:${url}`),
	load: (canonicalUrl) => ({
		contents: fs.readFileSync(
			path.join(__dirname, `_${canonicalUrl.pathname}.scss`),
			'utf8'
		),
		syntax: 'scss',
	}),
};

const chromeCss = compileString(
	fs.readFileSync(path.join(__dirname, '_gallery-chrome.scss'), 'utf8'),
	{ importers: [partialImporter] }
).css;

/** One root per layout family with filters (`gallery-shared/layouts`). */
const LAYOUT_ROOTS = Object.freeze({
	Grid: 'modula-masonry-react-host',
	'Grid, paged': 'modula-masonry-react-pages',
	'Custom grid': 'modula-custom-grid-column-flow-host',
	Base: 'modula-items',
});

/** Where each side positioning shows its bars, left to right. */
const SIDE_ROWS = Object.freeze({
	left: ['bar', 'layout'],
	right: ['layout', 'bar'],
	left_right: ['bar', 'layout', 'bar'],
});

beforeAll(() => {
	const style = document.createElement('style');
	style.textContent = chromeCss;
	document.head.appendChild(style);
});

afterEach(() => {
	document.body.innerHTML = '';
});

/**
 * Renders the shell as `Gallery` does: bars before and/or after the layout.
 * On the settings editor's canvas the shell carries the device it previews
 * (Lite ticket 101).
 *
 * @param {string}                      positioning       A side filter positioning.
 * @param {string}                      layoutClass       The layout root's class.
 * @param {'desktop'|'tablet'|'mobile'} [previewViewport] The canvas's device; none at the visitor.
 * @return {HTMLElement} The shell.
 */
function renderShell(positioning, layoutClass, previewViewport) {
	const placements = resolveFilterBarPlacements(positioning);
	const parts = [
		placements.before && 'bar',
		'layout',
		placements.after && 'bar',
	].filter(Boolean);
	const shell = document.createElement('div');
	shell.className = resolveFilterLayoutShellClass(positioning, true);
	if (previewViewport) {
		shell.dataset.previewViewport = previewViewport;
	}
	for (const part of parts) {
		const child = document.createElement('div');
		child.className = part === 'bar' ? 'filters' : layoutClass;
		child.dataset.part = part;
		shell.appendChild(child);
	}
	document.body.appendChild(shell);
	return shell;
}

/**
 * @param {HTMLElement} shell
 * @return {string[]} Its children's parts, in flexbox's visual order.
 */
function visualOrder(shell) {
	return [...shell.children]
		.map((child, index) => ({
			part: child.dataset.part,
			order: Number(window.getComputedStyle(child).order || 0),
			index,
		}))
		.sort((a, b) => a.order - b.order || a.index - b.index)
		.map(({ part }) => part);
}

describe.each(Object.entries(LAYOUT_ROOTS))(
	'side filter bars around a %s layout',
	(_name, layoutClass) => {
		describe.each([['the visitor'], ['the desktop canvas', 'desktop']])(
			'on %s',
			(_where, previewViewport) => {
				it.each(Object.entries(SIDE_ROWS))(
					'%s keeps the bars beside the layout, which fills the row',
					(positioning, expectedOrder) => {
						const shell = renderShell(
							positioning,
							layoutClass,
							previewViewport
						);
						const layout = shell.querySelector(
							'[data-part="layout"]'
						);

						expect(
							window.getComputedStyle(shell).flexDirection
						).toBe('row');
						expect(visualOrder(shell)).toEqual(expectedOrder);
						expect(window.getComputedStyle(layout).flexGrow).toBe(
							'1'
						);
						expect(window.getComputedStyle(layout).minWidth).toBe(
							'0'
						);
						for (const bar of shell.querySelectorAll('.filters')) {
							expect(window.getComputedStyle(bar).flexGrow).toBe(
								'0'
							);
						}
					}
				);
			}
		);

		/*
		 * The canvas is narrower than the admin window, so the visitor's
		 * stacking query (782px and below) never matches there: its tablet
		 * (768px) and phone (390px) stack the bars as a visitor at that width
		 * sees them.
		 */
		describe.each(['tablet', 'mobile'])(
			'on the %s canvas',
			(previewViewport) => {
				it.each(Object.keys(SIDE_ROWS))(
					'%s stacks every bar above the layout',
					(positioning) => {
						const shell = renderShell(
							positioning,
							layoutClass,
							previewViewport
						);
						const bars = shell.querySelectorAll('.filters');

						expect(
							window.getComputedStyle(shell).flexDirection
						).toBe('column');
						expect(visualOrder(shell)).toEqual([
							...Array(bars.length).fill('bar'),
							'layout',
						]);
						for (const bar of bars) {
							expect(window.getComputedStyle(bar).width).toBe(
								'100%'
							);
						}
					}
				);
			}
		);
	}
);

it("a bar's loading placeholder doesn't take the layout's room", () => {
	const shell = renderShell('left_right', 'modula-masonry-react-host');
	const placeholder = shell.querySelector('.filters');
	placeholder.className = 'modula-gallery__chunk-loading';

	// No rule sets it: flex-grow keeps its initial 0.
	expect(window.getComputedStyle(placeholder).flexGrow).toBe('');
	expect(
		window.getComputedStyle(shell.querySelector('[data-part="layout"]'))
			.flexGrow
	).toBe('1');
});
