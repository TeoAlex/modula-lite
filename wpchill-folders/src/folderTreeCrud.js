/**
 * Pure request builders and view helpers for media folder tree CRUD.
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
} from './mediaLibraryView';

const FOLDERS_COLLECTION_PATH = '/wpchill-folders/v1/folders';

/**
 * @param {unknown} raw Raw media folder name.
 * @return {string} Trimmed name, or empty string if not usable.
 */
export function trimmedFolderName(raw) {
	if (typeof raw !== 'string') {
		return '';
	}

	return raw.trim();
}

/**
 * @param {unknown} selectedView Current media folder view.
 * @return {number|null} Parent media folder id, or null for a root folder.
 */
export function parentIdForCreate(selectedView) {
	const parsed = parseFolderView(selectedView);
	if (parsed === FOLDER_VIEW_ALL || parsed === FOLDER_VIEW_UNCATEGORIZED) {
		return null;
	}

	return parsed;
}

/**
 * @param {Object}          args          Create args.
 * @param {unknown}         args.name     Media folder name.
 * @param {unknown}         [args.parentId] Parent media folder id or view.
 * @return {{path: string, method: string, data: Object}} apiFetch request.
 */
export function createFolderRequest({ name, parentId } = {}) {
	const data = { name: trimmedFolderName(name) };
	const parent = parentIdForCreate(parentId);

	if (parent !== null) {
		data.parent_id = parent;
	}

	return {
		path: FOLDERS_COLLECTION_PATH,
		method: 'POST',
		data,
	};
}

/**
 * @param {Object}  args      Rename args.
 * @param {unknown} args.id   Media folder id.
 * @param {unknown} args.name Media folder name.
 * @return {{path: string, method: string, data: Object}} apiFetch request.
 */
export function renameFolderRequest({ id, name } = {}) {
	return {
		path: `${FOLDERS_COLLECTION_PATH}/${Number(id)}`,
		method: 'PATCH',
		data: { name: trimmedFolderName(name) },
	};
}

/**
 * @param {Object}  args    Delete args.
 * @param {unknown} args.id Media folder id.
 * @return {{path: string, method: string}} apiFetch request.
 */
export function deleteFolderRequest({ id } = {}) {
	return {
		path: `${FOLDERS_COLLECTION_PATH}/${Number(id)}`,
		method: 'DELETE',
	};
}

/**
 * @return {{path: string, method: string}} apiFetch request to refetch the tree.
 */
export function treeRequest() {
	return {
		path: `${FOLDERS_COLLECTION_PATH}/tree`,
		method: 'GET',
	};
}

/**
 * @param {unknown} value Raw count.
 * @return {number} Non-negative integer media folder count.
 */
export function mediaFolderCount(value) {
	const n = Number(value);
	if (!Number.isFinite(n) || n < 0) {
		return 0;
	}

	return Math.floor(n);
}

/**
 * Unwrap GET /folders/tree. Sidebar state keeps a tree array.
 *
 * @param {unknown} data REST body.
 * @return {{ tree: Array, allCount: number, uncategorizedCount: number }}
 */
export function unwrapTreeResponse(data) {
	if (Array.isArray(data)) {
		return {
			tree: data,
			allCount: 0,
			uncategorizedCount: 0,
		};
	}

	if (data && typeof data === 'object' && Array.isArray(data.tree)) {
		return {
			tree: data.tree,
			allCount: mediaFolderCount(data.all_count),
			uncategorizedCount: mediaFolderCount(data.uncategorized_count),
		};
	}

	return {
		tree: [],
		allCount: 0,
		uncategorizedCount: 0,
	};
}

/**
 * @param {unknown} node     Tree node.
 * @param {number}  folderId Media folder id.
 * @return {unknown|null} Matching node, or null.
 */
function findFolderNode(node, folderId) {
	if (!node || typeof node !== 'object') {
		return null;
	}

	if (Number(node.id) === folderId) {
		return node;
	}

	const children = Array.isArray(node.children) ? node.children : [];
	for (const child of children) {
		const found = findFolderNode(child, folderId);
		if (found) {
			return found;
		}
	}

	return null;
}

/**
 * @param {unknown} node Tree node.
 * @return {number[]} Media folder id plus descendant ids.
 */
function collectIdsFromNode(node) {
	if (!node || typeof node !== 'object') {
		return [];
	}

	const ids = [Number(node.id)];
	const children = Array.isArray(node.children) ? node.children : [];
	for (const child of children) {
		ids.push(...collectIdsFromNode(child));
	}

	return ids;
}

/**
 * @param {unknown} tree     REST media folder tree.
 * @param {unknown} folderId Media folder id.
 * @return {number[]} That id plus descendant ids, or empty if not found.
 */
export function collectFolderAndDescendantIds(tree, folderId) {
	const id = Number(folderId);
	if (!Number.isInteger(id) || id <= 0) {
		return [];
	}

	const nodes = Array.isArray(tree) ? tree : [];
	for (const node of nodes) {
		const found = findFolderNode(node, id);
		if (found) {
			return collectIdsFromNode(found);
		}
	}

	return [];
}

/**
 * @param {unknown} selectedView Current media folder view.
 * @param {unknown} deletedId    Deleted media folder id.
 * @param {unknown} tree         REST media folder tree.
 * @return {'all'|'uncategorized'|number} Next view after delete.
 */
export function viewAfterDeletingFolder(selectedView, deletedId, tree) {
	const parsed = parseFolderView(selectedView);
	if (parsed === FOLDER_VIEW_ALL || parsed === FOLDER_VIEW_UNCATEGORIZED) {
		return parsed;
	}

	const removed = collectFolderAndDescendantIds(tree, deletedId);
	if (removed.includes(parsed)) {
		return FOLDER_VIEW_ALL;
	}

	return parsed;
}

/**
 * @param {unknown} error    apiFetch or thrown error.
 * @param {string}  fallback Message when the error has no usable string.
 * @return {string} User-facing error message.
 */
export function restErrorMessage(error, fallback) {
	if (error && typeof error === 'object' && typeof error.message === 'string') {
		return error.message;
	}

	if (typeof error === 'string') {
		return error;
	}

	return fallback;
}
