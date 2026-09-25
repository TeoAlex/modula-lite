/**
 * Pure request builders and view helpers for media folder tree CRUD.
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
} from './mediaLibraryView';
import {
	isStorageEnabled,
	isStorageResidenceFolderView,
	parseSourceGroupView,
	visibleSourceGroups,
} from './sourceGroups';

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
 * @param {unknown} selectedView   Current organizer view.
 * @param {unknown} sourceChildren Loaded source-group children by group id.
 * @return {string|null} Connection id that owns a storage-residence folder view.
 */
export function connectionIdForStorageResidenceFolder(
	selectedView,
	sourceChildren
) {
	const folderId = Number(selectedView);
	if (!Number.isInteger(folderId) || folderId <= 0) {
		return null;
	}
	if (!sourceChildren || typeof sourceChildren !== 'object') {
		return null;
	}

	for (const [groupId, groupMap] of Object.entries(sourceChildren)) {
		if (!groupMap || typeof groupMap !== 'object') {
			continue;
		}
		for (const nodes of Object.values(groupMap)) {
			if (!Array.isArray(nodes)) {
				continue;
			}
			if (
				nodes.some(
					(node) =>
						node &&
						node.kind === 'folder' &&
						Number(node.folderId) === folderId
				)
			) {
				return groupId;
			}
		}
	}

	return null;
}

/**
 * @param {Object}                          [args]               View + entitlement.
 * @param {unknown}                         [args.selectedView]  Current organizer view.
 * @param {Array<{ id: string }>}           [args.sourceGroups]  Visible source groups.
 * @param {unknown}                         [args.storage]       Host storage entitlement.
 * @return {string|null} Connection id to preselect, or null for local / nested inherit.
 */
export function connectionIdForCreate({
	selectedView,
	sourceGroups,
	storage,
	sourceChildren,
} = {}) {
	if (!isStorageEnabled(storage)) {
		return null;
	}

	if (isStorageResidenceFolderView(selectedView, sourceChildren)) {
		return null;
	}

	const parsed = parseSourceGroupView(selectedView, sourceGroups);
	if (parsed) {
		return parsed.groupId;
	}

	return null;
}

/**
 * @param {Object}                          [args]               Boot data.
 * @param {unknown}                         [args.storage]       Host storage entitlement.
 * @param {Array<{ id: string }>}           [args.sourceGroups]  Registered source groups.
 * @param {unknown}                         [args.selectedView]  Current organizer view.
 * @param {unknown}                         [args.sourceChildren] Loaded source-group children.
 * @return {boolean} Whether New folder shows a connection picker.
 */
export function shouldShowConnectionPicker({
	storage,
	sourceGroups,
	selectedView,
	sourceChildren,
} = {}) {
	if (isStorageResidenceFolderView(selectedView, sourceChildren)) {
		return false;
	}
	return visibleSourceGroups({ storage, sourceGroups }).length > 0;
}

/**
 * Dialog fields when New folder opens from a storage connection kebab.
 * Forces that connection; picker stays hidden even if other connections exist.
 *
 * @param {unknown} connectionId Storage connection id.
 * @return {{ connectionId: string, showConnectionPicker: false, parentId: null, helpVisible: true }}
 */
export function createDialogFromConnectionKebab(connectionId) {
	return {
		connectionId:
			typeof connectionId === 'string' && connectionId !== ''
				? connectionId
				: '',
		showConnectionPicker: false,
		parentId: null,
		helpVisible: true,
	};
}

/**
 * Help for a connection-locked New media folder dialog.
 *
 * @return {string} Exact help copy.
 */
export function connectionNewFolderHelpText() {
	return 'This folder will live on this storage connection. It stays empty in WordPress until you upload into it.';
}

/**
 * Whether the New media folder dialog shows connection-locked help.
 *
 * @param {Object}  [args]                       Dialog fields.
 * @param {unknown} [args.connectionId]          Forced storage connection id.
 * @param {boolean} [args.showConnectionPicker]  Whether the picker is shown.
 * @param {boolean} [args.helpVisible]           Whether create requested help.
 * @return {boolean} Whether help should render.
 */
export function connectionNewFolderHelpVisible({
	connectionId,
	showConnectionPicker,
	helpVisible,
} = {}) {
	if (helpVisible !== true || showConnectionPicker === true) {
		return false;
	}
	return typeof connectionId === 'string' && connectionId !== '';
}

/**
 * Label for Add as media folder from an unmanaged prefix key.
 *
 * @param {unknown} remotePrefix Remote prefix (e.g. Weddings/).
 * @return {string} Last path segment, or empty.
 */
export function nameFromRemotePrefix(remotePrefix) {
	if (typeof remotePrefix !== 'string') {
		return '';
	}
	const trimmed = remotePrefix.replace(/^\/+|\/+$/g, '');
	if (trimmed === '') {
		return '';
	}
	const parts = trimmed.split('/');
	return parts[parts.length - 1] || '';
}

/**
 * Whether the unmanaged-prefix kebab shows Add as media folder.
 *
 * @param {Object}  [args]         Boot data.
 * @param {unknown} [args.storage] Host storage entitlement.
 * @return {boolean} Whether the action is available.
 */
export function shouldShowAddAsMediaFolder({ storage } = {}) {
	return isStorageEnabled(storage);
}

/**
 * @param {Object}          args               Create args.
 * @param {unknown}         args.name          Media folder name.
 * @param {unknown}         [args.parentId]    Parent media folder id or view.
 * @param {unknown}         [args.connectionId] Storage connection id.
 * @param {unknown}         [args.remotePrefix] Explicit remote prefix (Add as media folder).
 * @return {{path: string, method: string, data: Object}} apiFetch request.
 */
export function createFolderRequest({
	name,
	parentId,
	connectionId,
	remotePrefix,
} = {}) {
	const data = { name: trimmedFolderName(name) };
	const connection =
		typeof connectionId === 'string' && connectionId !== ''
			? connectionId
			: '';
	const prefix =
		typeof remotePrefix === 'string' && remotePrefix !== ''
			? remotePrefix
			: '';

	if (connection !== '') {
		data.connection_id = connection;
		if (prefix !== '') {
			data.remote_prefix = prefix;
		}
		return {
			path: FOLDERS_COLLECTION_PATH,
			method: 'POST',
			data,
		};
	}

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
 * Add an unmanaged prefix as a media folder (no ingest).
 *
 * @param {Object}  args               Args.
 * @param {unknown} args.connectionId  Storage connection id.
 * @param {unknown} args.remotePrefix  Unmanaged remote prefix.
 * @param {unknown} [args.name]        Optional display name; defaults from the prefix.
 * @return {{path: string, method: string, data: Object}} apiFetch request.
 */
export function addAsMediaFolderRequest({
	connectionId,
	remotePrefix,
	name,
} = {}) {
	const label =
		typeof name === 'string' && trimmedFolderName(name) !== ''
			? trimmedFolderName(name)
			: nameFromRemotePrefix(remotePrefix);
	return createFolderRequest({
		name: label,
		connectionId,
		remotePrefix,
	});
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
 * @return {{ tree: Array, allCount: number, uncategorizedCount: number, favoritesCount: number }}
 */
export function unwrapTreeResponse(data) {
	if (Array.isArray(data)) {
		return {
			tree: data,
			allCount: 0,
			uncategorizedCount: 0,
			favoritesCount: 0,
		};
	}

	if (data && typeof data === 'object' && Array.isArray(data.tree)) {
		return {
			tree: data.tree,
			allCount: mediaFolderCount(data.all_count),
			uncategorizedCount: mediaFolderCount(data.uncategorized_count),
			favoritesCount: mediaFolderCount(data.favorites_count),
		};
	}

	return {
		tree: [],
		allCount: 0,
		uncategorizedCount: 0,
		favoritesCount: 0,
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

	if (Number(parsed) === Number(deletedId)) {
		return FOLDER_VIEW_ALL;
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
