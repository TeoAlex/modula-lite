/** Space between the trigger and the panel. */
const GAP = 6;

/** Space the panel keeps from the window's edges. */
const MARGIN = 8;

/**
 * @typedef {Object} PopoverPlacement
 * @property {number}          top       The panel's top, in window coordinates.
 * @property {number}          left      The panel's left, in window coordinates.
 * @property {number}          maxHeight Room on the chosen side; a taller panel scrolls inside.
 * @property {'bottom'|'top'}  side      The side it opened on.
 */

/**
 * Where a popover panel sits, in window coordinates. It opens on `side` of
 * its trigger when its content fits there, else on the other side when that
 * fits, else on the roomier side, and never taller than that side's room.
 * `align` lines up its start or end edge with the trigger's; it always stays
 * inside the window.
 *
 * @param {{ top: number, bottom: number, left: number, right: number }} anchor   The trigger's client rect.
 * @param {{ width: number, height: number }}                           size     The panel's natural size.
 * @param {{ width: number, height: number }}                           viewport The window's size.
 * @param {{ align?: 'start'|'end', side?: 'bottom'|'top' }}            [prefer]
 * @return {PopoverPlacement} The panel's placement.
 */
export function placePopover(anchor, size, viewport, prefer = {}) {
	const { align = 'start', side = 'bottom' } = prefer;
	const room = {
		bottom: Math.max(0, viewport.height - anchor.bottom - GAP - MARGIN),
		top: Math.max(0, anchor.top - GAP - MARGIN),
	};
	const other = side === 'bottom' ? 'top' : 'bottom';
	let chosen = side;
	if (size.height > room[side]) {
		const otherFits = size.height <= room[other];
		chosen = otherFits || room[other] > room[side] ? other : side;
	}
	const maxHeight = room[chosen];
	const height = Math.min(size.height, maxHeight);
	const wanted = align === 'end' ? anchor.right - size.width : anchor.left;

	return {
		top:
			chosen === 'bottom'
				? anchor.bottom + GAP
				: anchor.top - GAP - height,
		left: Math.max(
			MARGIN,
			Math.min(wanted, viewport.width - MARGIN - size.width)
		),
		maxHeight,
		side: chosen,
	};
}
