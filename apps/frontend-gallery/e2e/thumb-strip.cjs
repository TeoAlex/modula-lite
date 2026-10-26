// Left/right lightbox thumbnail strips (gallery and album, visitor and editor
// preview). A side strip docks SIDE_STRIP_GAP px from its edge: the
// lightbox's own edge, or, on the right, an open Pro Comments column.

const SIDE_STRIP_GAP = 10;

/**
 * @param {import('@playwright/test').Locator} strip    The `[data-modula-thumbs-sidebar]` element.
 * @param {'left'|'right'}                     position
 * @return {Promise<{ gap: number, commentsOpen: boolean }>} Rounded px gap to the docking edge.
 */
function sideStripGap(strip, position) {
	return strip.evaluate((element, side) => {
		const container = element.closest('.fancybox__container');
		const stripBox = element.getBoundingClientRect();
		const containerBox = container.getBoundingClientRect();
		if (side === 'left') {
			return {
				gap: Math.round(stripBox.left - containerBox.left),
				commentsOpen: false,
			};
		}
		const column = container.querySelector(
			'.fancybox__column.with-sidebar'
		);
		const commentsOpen =
			container.classList.contains('has-modula-comments') &&
			!container.classList.contains('sidebar-hidden') &&
			!!column &&
			column.getBoundingClientRect().width > 0;
		const edge = commentsOpen
			? column.getBoundingClientRect().left
			: containerBox.right;
		return { gap: Math.round(edge - stripBox.right), commentsOpen };
	}, position);
}

module.exports = { SIDE_STRIP_GAP, sideStripGap };
