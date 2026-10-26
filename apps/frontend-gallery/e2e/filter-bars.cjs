// Side filter bars (Lite editor-redesign ticket 97): "Left", "Right" and
// "Left and right" put a gallery's or an album's bars beside its layout, and
// the layout fills the row between them, whatever its root's class.

const { expect } = require('./evidence.cjs');

/** The shell's row, left to right, for each side positioning. */
const SIDE_ROWS = Object.freeze({
	left: ['bar', 'layout'],
	right: ['layout', 'bar'],
	left_right: ['bar', 'layout', 'bar'],
});

/**
 * Measures the filter shell's row in the page.
 *
 * @param {HTMLElement} shell `.modula-gallery-filter-layout`.
 * @return {{ row: string[], sameRow: boolean, fills: boolean, tilesInLayout: boolean }} Its parts left to right, and whether they share one filled row with the tiles inside the layout.
 */
function measureShellRow(shell) {
	const parts = [...shell.children]
		.map((child) => ({ child, box: child.getBoundingClientRect() }))
		.sort((a, b) => a.box.left - b.box.left);
	if (parts.length === 0) {
		return { row: [], sameRow: false, fills: false, tilesInLayout: false };
	}
	const near = (a, b) => Math.abs(a - b) <= 1;
	const gap =
		parseFloat(
			shell.ownerDocument.defaultView.getComputedStyle(shell).columnGap
		) || 0;
	const shellBox = shell.getBoundingClientRect();
	const layout = parts.find(({ child }) => !child.matches('.filters'));
	const tiles = [...(layout?.child.querySelectorAll('.modula-item') ?? [])]
		.map((tile) => tile.getBoundingClientRect())
		.filter((box) => box.width > 0);
	return {
		row: parts.map(({ child }) =>
			child.matches('.filters') ? 'bar' : 'layout'
		),
		sameRow: parts.every(({ box }) => near(box.top, shellBox.top)),
		// Edge to edge with the shell's gap between: the layout takes the rest.
		fills:
			near(parts[0].box.left, shellBox.left) &&
			near(parts[parts.length - 1].box.right, shellBox.right) &&
			parts
				.slice(1)
				.every(({ box }, index) =>
					near(box.left, parts[index].box.right + gap)
				),
		tilesInLayout:
			tiles.length > 0 &&
			tiles.every((box) => {
				const centre = box.left + box.width / 2;
				return centre > layout.box.left && centre < layout.box.right;
			}),
	};
}

/**
 * Expects the bars beside the layout, the layout filling the row between
 * them, and every tile inside the layout.
 *
 * @param {import('@playwright/test').Locator} root        A gallery or album root.
 * @param {'left'|'right'|'left_right'}        positioning Its filter positioning.
 */
async function expectSideFilterBars(root, positioning) {
	const shell = root.locator('.modula-gallery-filter-layout').first();
	await expect(root.locator('.modula-item').first()).toBeVisible();
	// The layout measures its width once mounted: poll until it settles.
	await expect
		.poll(() => shell.evaluate(measureShellRow))
		.toEqual({
			row: SIDE_ROWS[positioning],
			sameRow: true,
			fills: true,
			tilesInLayout: true,
		});
}

/**
 * Expects a side positioning stacked on a phone: every bar above the layout.
 *
 * @param {import('@playwright/test').Locator} root A gallery or album root.
 */
async function expectBarsAboveLayout(root) {
	const shell = root.locator('.modula-gallery-filter-layout').first();
	await expect(root.locator('.modula-item').first()).toBeVisible();
	await expect
		.poll(() =>
			shell.evaluate((element) => {
				const children = [...element.children];
				const layout = children.find(
					(child) => !child.matches('.filters')
				);
				const layoutTop = layout.getBoundingClientRect().top;
				return children
					.filter((child) => child.matches('.filters'))
					.every(
						(bar) => bar.getBoundingClientRect().bottom <= layoutTop
					);
			})
		)
		.toBe(true);
}

module.exports = { expectBarsAboveLayout, expectSideFilterBars };
