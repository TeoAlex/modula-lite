/**
 * Folders workspace view keys (All / Uncategorized / Favorites / folder id).
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
	resolveFolderView,
} from './mediaLibraryView';

export const FOLDER_VIEW_FAVORITES = 'favorites';

export { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED };

/**
 * @param {unknown} raw Raw view token.
 * @return {'all'|'uncategorized'|'favorites'|number} Normalized workspace view.
 */
export function parseWorkspaceView(raw) {
	if (raw === null || raw === undefined || raw === '') {
		return FOLDER_VIEW_ALL;
	}
	const value = String(raw).trim().toLowerCase();
	if (value === FOLDER_VIEW_FAVORITES) {
		return FOLDER_VIEW_FAVORITES;
	}
	return parseFolderView(raw);
}

/**
 * @param {unknown} raw  Raw view.
 * @param {unknown} tree Folder tree.
 * @return {'all'|'uncategorized'|'favorites'|number} Resolved view.
 */
export function resolveWorkspaceView(raw, tree) {
	const parsed = parseWorkspaceView(raw);
	if (parsed === FOLDER_VIEW_FAVORITES) {
		return FOLDER_VIEW_FAVORITES;
	}
	return resolveFolderView(parsed, tree);
}

/**
 * @param {'all'|'uncategorized'|'favorites'|number} view Workspace view.
 * @return {string} REST folder query value.
 */
export function workspaceViewToFolderParam(view) {
	return String(view);
}

/**
 * @param {unknown} mode Candidate view mode.
 * @return {'grid'|'list'} Normalized mode.
 */
export function parseViewMode(mode) {
	return mode === 'list' ? 'list' : 'grid';
}

/**
 * Objects list request for the workspace.
 *
 * @param {{ folder: string|number, page?: number, perPage?: number }} args Args.
 * @return {{ path: string }} apiFetch request.
 */
export function workspaceObjectsRequest({ folder, page = 1, perPage = 40 }) {
	const params = new URLSearchParams({
		folder: workspaceViewToFolderParam(folder),
		page: String(page),
		per_page: String(perPage),
		enrich: '1',
	});
	return {
		path: `/wpchill-folders/v1/objects?${params.toString()}`,
	};
}
