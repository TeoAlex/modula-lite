/**
 * How a settings panel row names the settings it renders, so Setting search
 * can land on it: the row element carries their anchors (grouped paths) in
 * one space-separated attribute.
 */

const ANCHOR_ATTRIBUTE = 'data-setting-paths';

/**
 * Anchor of the Zoom on hover toggle, which edits no schema field of its own.
 */
export const ZOOM_ON_HOVER_ANCHOR = 'zoomOnHoverToggle';

/**
 * @param {string[]} anchors
 * @return {Record<string, string>} Props for the row element.
 */
export function settingAnchorProps(anchors) {
	return { [ANCHOR_ATTRIBUTE]: anchors.join(' ') };
}

/**
 * @param {Element} container
 * @param {string}  anchor
 * @return {Element|null} The row that renders the setting.
 */
export function findSettingRow(container, anchor) {
	return container.querySelector(
		`[${ANCHOR_ATTRIBUTE}~="${window.CSS.escape(anchor)}"]`
	);
}

/**
 * @param {Object} row Display bucket (`getDisplayBucketsForFields`).
 * @return {Object[]} The fields the row renders.
 */
export function displayRowFields(row) {
	if (row.type === 'hierarchy') {
		return [
			row.parentField,
			...row.childRowBuckets.flatMap((bucket) => bucket.fields),
		];
	}
	return row.fields;
}
