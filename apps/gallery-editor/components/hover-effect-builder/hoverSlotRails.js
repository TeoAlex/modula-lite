/** Minimum slot width (% of tile) so chips/text never collapse to zero. */
export const HOVER_SLOT_MIN_WIDTH_PERCENT = 15;

/** Builder chip preview cap — keeps long captions draggable in the canvas. */
export const HOVER_BUILDER_CHIP_MAX_WIDTH_PERCENT = 56;

/** Stored X uses left anchor below this, center at 50, right above. */
export const HOVER_SLOT_LEFT_ANCHOR_MAX_X = 49;
export const HOVER_SLOT_CENTER_ANCHOR_X = 50;
export const HOVER_SLOT_RIGHT_ANCHOR_MIN_X = 51;

/**
 * @param {number} x
 * @return {'left' | 'center' | 'right'}
 */
export function getSlotAnchorSide(x) {
	const n = Math.round(Number(x));
	if (!Number.isFinite(n)) {
		return 'left';
	}
	if (n === HOVER_SLOT_CENTER_ANCHOR_X) {
		return 'center';
	}
	return n > HOVER_SLOT_CENTER_ANCHOR_X ? 'right' : 'left';
}

/**
 * @param {number}                      x
 * @param {'left' | 'center' | 'right'} side
 * @return {number}
 */
export function clampSlotXForAnchorSide(x, side) {
	if (side === 'center') {
		return HOVER_SLOT_CENTER_ANCHOR_X;
	}
	const n = Math.round(Number(x));
	if (!Number.isFinite(n)) {
		return side === 'left' ? 25 : 75;
	}
	if (side === 'left') {
		return Math.min(HOVER_SLOT_LEFT_ANCHOR_MAX_X, Math.max(0, n));
	}
	return Math.min(100, Math.max(HOVER_SLOT_RIGHT_ANCHOR_MIN_X, n));
}

/**
 * Anchor translateX for a slot at horizontal percent `x`.
 * Left: grow right; center: grow from middle; right: grow left.
 *
 * @param {number} x
 * @return {'0%' | '-50%' | '-100%'}
 */
export function getSlotAnchorPercent(x) {
	const side = getSlotAnchorSide(x);
	if (side === 'center') {
		return '-50%';
	}
	return side === 'right' ? '-100%' : '0%';
}

/**
 * Max width (% of tile) available from anchor point.
 *
 * @param {number} x
 * @return {number}
 */
export function getSlotMaxWidthPercent(x) {
	const side = getSlotAnchorSide(x);
	if (side === 'center') {
		return 100;
	}
	const n = Number(x);
	if (!Number.isFinite(n)) {
		return 50;
	}
	const clamped = Math.min(100, Math.max(0, Math.round(n)));
	const span = side === 'right' ? clamped : 100 - clamped;
	return Math.max(HOVER_SLOT_MIN_WIDTH_PERCENT, span);
}

/**
 * @param {number} x
 * @return {'left' | 'center' | 'right'}
 */
export function getSlotTextAlign(x) {
	return getSlotAnchorSide(x);
}

/**
 * CSS custom properties for hover v2 free-slot railguards.
 *
 * @param {Record<string, { x: number, y: number }>} positions
 * @return {Record<string, string>}
 */
export function buildHoverSlotRailStyleVars(positions) {
	/** @type {Record<string, string>} */
	const style = {};
	const slots = /** @type {const} */ (['title', 'caption', 'social']);
	for (const slot of slots) {
		const x = Number(positions?.[slot]?.x ?? 50);
		style[`--modula-hover-slot-${slot}-x`] = `${x}%`;
		style[`--modula-hover-slot-${slot}-y`] =
			`${Number(positions?.[slot]?.y ?? 50)}%`;
		style[`--modula-hover-slot-anchor-${slot}`] = getSlotAnchorPercent(x);
		style[`--modula-hover-slot-max-width-${slot}`] =
			`${getSlotMaxWidthPercent(x)}%`;
		style[`--modula-hover-slot-text-align-${slot}`] = getSlotTextAlign(x);
	}
	return style;
}

/** Slots from this Y (% of tile) can reach the share button's band. */
export const HOVER_SLOT_SHARE_BAND_MIN_Y = 60;

/**
 * Share-button widths a slot gives up while the collapsed share button shows
 * (PHP `hover_slot_share_inset`): centred copy narrows on both sides,
 * left-anchored copy on its right side, right-anchored copy keeps its width.
 *
 * @param {number} x
 * @param {number} y
 * @return {0 | 1 | 2} Share-button widths to give up.
 */
export function getSlotShareInset(x, y) {
	const side = getSlotAnchorSide(x);
	if (Number(y) < HOVER_SLOT_SHARE_BAND_MIN_Y || side === 'right') {
		return 0;
	}
	return side === 'center' ? 2 : 1;
}

/**
 * Placement vars of the free-slot text grid (`_hover-v2.scss`), as PHP
 * `hover_slot_stack_style` sets them: the row line heights in stack order,
 * each slot's grid row and its share-button inset, then the text scrim bands
 * (`buildHoverScrimStyleVars`).
 *
 * @param {Record<string, { x: number, y: number }>} positions
 * @param {Array<'title'|'caption'|'social'>}        slotOrder Top to bottom.
 * @return {Record<string, string>} Inline style custom properties.
 */
export function buildHoverSlotStackStyleVars(positions, slotOrder) {
	/** @type {Record<string, string>} */
	const style = {};
	slotOrder.forEach((slot, index) => {
		const x = Number(positions?.[slot]?.x ?? 50);
		const y = Number(positions?.[slot]?.y ?? 50);
		style[`--modula-hover-row-y-${index + 1}`] = String(y);
		style[`--modula-hover-slot-row-${slot}`] = String(2 + 2 * index);
		style[`--modula-hover-slot-share-inset-${slot}`] = String(
			getSlotShareInset(x, y)
		);
	});
	return { ...style, ...buildHoverScrimStyleVars(positions, slotOrder) };
}

/** Title and caption on neighbouring rows this close (% of tile) share one scrim band. */
export const HOVER_SCRIM_JOIN_MAX_DY = 20;

/**
 * Text scrim bands while both title and caption show (PHP
 * `hover_scrim_style`): close neighbours share the title band, so the scrim
 * never darkens twice between them, and the caption band is off; otherwise
 * each band covers its own row.
 *
 * @param {Record<string, { x: number, y: number }>} positions
 * @param {Array<'title'|'caption'|'social'>}        slotOrder Top to bottom.
 * @return {Record<string, string>} Inline style custom properties.
 */
function buildHoverScrimStyleVars(positions, slotOrder) {
	const titleRow = 2 + 2 * slotOrder.indexOf('title');
	const captionRow = 2 + 2 * slotOrder.indexOf('caption');
	const dy = Math.abs(
		Number(positions?.title?.y ?? 50) - Number(positions?.caption?.y ?? 50)
	);
	const joined =
		Math.abs(titleRow - captionRow) === 2 && dy <= HOVER_SCRIM_JOIN_MAX_DY;
	if (!joined) {
		return {
			'--modula-hover-scrim-title-rows': String(titleRow),
			'--modula-hover-scrim-caption-display': 'block',
		};
	}
	return {
		'--modula-hover-scrim-title-rows': `${Math.min(titleRow, captionRow)} / ${
			Math.max(titleRow, captionRow) + 1
		}`,
		'--modula-hover-scrim-caption-display': 'none',
	};
}
