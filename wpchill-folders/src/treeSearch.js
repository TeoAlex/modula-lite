/**
 * Client-side media folder tree search (name filter).
 * All / Uncategorized are views, not tree nodes — callers keep them visible.
 */

/**
 * @param {unknown} query Raw search string.
 * @return {string} Trimmed lowercase needle, or empty when unfiltered.
 */
function normalizedQuery(query) {
	if (query === null || query === undefined) {
		return '';
	}
	return String(query).trim().toLowerCase();
}

/**
 * @param {unknown} name   Media folder name.
 * @param {string}  needle Normalized query.
 * @return {boolean}
 */
function nameMatches(name, needle) {
	return String(name || '')
		.toLowerCase()
		.includes(needle);
}

/**
 * @param {unknown} selectedView Selected sidebar view.
 * @return {number|null} Positive media folder id, or null.
 */
function selectedFolderId(selectedView) {
	if (selectedView === 'all' || selectedView === 'uncategorized') {
		return null;
	}
	const id = Number(selectedView);
	return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Filter a nested media folder tree by name.
 * Nested hits keep ancestors. Optional selected folder keeps its path visible
 * even when its name does not match. Empty / whitespace query = full tree.
 *
 * @param {unknown} tree           Nested REST tree nodes.
 * @param {unknown} query          Name substring.
 * @param {unknown} [selectedView] Current view (keeps path when a folder id).
 * @return {Array} Filtered tree (same node shape, pruned children).
 */
export function filterFolderTreeByName(tree, query, selectedView) {
	const nodes = Array.isArray(tree) ? tree : [];
	const needle = normalizedQuery(query);
	if (!needle) {
		return nodes;
	}

	const keepId = selectedFolderId(selectedView);

	/**
	 * @param {Array} list Nodes at this level.
	 * @return {Array}
	 */
	function filterNodes(list) {
		const out = [];
		for (const node of list) {
			if (!node || typeof node !== 'object') {
				continue;
			}
			const id = Number(node.id);
			const children = Array.isArray(node.children) ? node.children : [];
			const filteredChildren = filterNodes(children);
			const selfMatch = nameMatches(node.name, needle);
			const keepSelf = keepId !== null && id === keepId;

			if (!selfMatch && !keepSelf && filteredChildren.length === 0) {
				continue;
			}

			out.push({
				...node,
				children: filteredChildren,
			});
		}
		return out;
	}

	return filterNodes(nodes);
}
