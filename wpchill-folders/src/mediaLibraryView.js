/**
 * Media Library folder view keys — same tokens as REST GET /objects?folder=.
 */

export const FOLDER_VIEW_ALL = 'all';
export const FOLDER_VIEW_UNCATEGORIZED = 'uncategorized';

/**
 * @param {unknown} raw Raw query/REST folder value.
 * @return {'all'|'uncategorized'|number} Normalized view key.
 */
export function parseFolderView(raw) {
	if (raw === null || raw === undefined || raw === '') {
		return FOLDER_VIEW_ALL;
	}

	if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) {
		return raw;
	}

	const value = String(raw).trim().toLowerCase();
	if (value === FOLDER_VIEW_ALL || value === FOLDER_VIEW_UNCATEGORIZED) {
		return value;
	}

	if (/^[1-9]\d*$/.test(value)) {
		return Number(value);
	}

	return FOLDER_VIEW_ALL;
}

/**
 * @param {unknown} node     Tree node.
 * @param {number}  folderId Folder id.
 * @return {boolean} Whether the node or a descendant matches.
 */
function treeContainsFolder(node, folderId) {
	if (!node || typeof node !== 'object') {
		return false;
	}
	if (Number(node.id) === folderId) {
		return true;
	}
	const children = Array.isArray(node.children) ? node.children : [];
	return children.some((child) => treeContainsFolder(child, folderId));
}

/**
 * @param {unknown} raw  Raw view.
 * @param {unknown} tree REST folder tree.
 * @return {'all'|'uncategorized'|number} View if it exists, otherwise All.
 */
export function resolveFolderView(raw, tree) {
	const parsed = parseFolderView(raw);
	if (parsed === FOLDER_VIEW_ALL || parsed === FOLDER_VIEW_UNCATEGORIZED) {
		return parsed;
	}

	const nodes = Array.isArray(tree) ? tree : [];
	if (nodes.some((node) => treeContainsFolder(node, parsed))) {
		return parsed;
	}

	return FOLDER_VIEW_ALL;
}

/**
 * @param {'all'|'uncategorized'|number} folderView Resolved view.
 * @return {string|null} Query param value, or null to omit.
 */
export function folderViewToQueryParam(folderView) {
	if (folderView === FOLDER_VIEW_ALL) {
		return null;
	}
	return String(folderView);
}

/**
 * @param {string}                       currentHref Current location href.
 * @param {'all'|'uncategorized'|number} folderView  Resolved view.
 * @return {string} URL with wpchill_folder applied.
 */
export function nextMediaLibraryUrl(currentHref, folderView) {
	const url = new URL(currentHref);
	const param = folderViewToQueryParam(folderView);
	if (param === null) {
		url.searchParams.delete('wpchill_folder');
	} else {
		url.searchParams.set('wpchill_folder', param);
	}
	return url.toString();
}
