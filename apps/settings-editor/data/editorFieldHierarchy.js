/**
 * Editor-only parent → child groupedKeys (same REST group). Keys are v2 groupedKey (camelCase).
 * Mirrors Modula Pro field `children` where we expose the same controls.
 */

/** @type {Record<string, string[]>} Parent `group.groupedKey` → child groupedKeys */
export const COLLAPSIBLE_CHILDREN_BY_PARENT_GROUPED_PATH = {
	'lightbox.toolbar': [
		'close',
		'thumbs',
		'download',
		'zoom',
		'downloadAllButton',
		'openFullscreen',
	],
};

/** @type {Map<string, string>} child groupedPath → parent groupedPath */
const childToParent = new Map();

for (const [parentPath, childKeys] of Object.entries(
	COLLAPSIBLE_CHILDREN_BY_PARENT_GROUPED_PATH
)) {
	const dot = parentPath.indexOf('.');
	const group = parentPath.slice(0, dot);
	for (const ck of childKeys) {
		childToParent.set(`${group}.${ck}`, parentPath);
	}
}

/**
 * @param {string} groupedPath e.g. lightbox.close
 * @return {string|null} Parent groupedPath or null
 */
export function getCollapsibleParentPathForChild(groupedPath) {
	return childToParent.get(groupedPath) || null;
}
