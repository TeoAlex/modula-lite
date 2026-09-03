/**
 * Plupload multipart_params for assigning uploads to the selected media folder.
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
} from './mediaLibraryView';

/**
 * @param {unknown} folderView Selected folder view.
 * @return {string|null} Folder id for wpchill_folder, or null to omit.
 */
export function uploadFolderParam(folderView) {
	const parsed = parseFolderView(folderView);
	if (parsed === FOLDER_VIEW_ALL || parsed === FOLDER_VIEW_UNCATEGORIZED) {
		return null;
	}

	return String(parsed);
}

/**
 * @param {Record<string, unknown>} existingParams Current plupload multipart_params.
 * @param {unknown}                 folderView     Selected folder view.
 * @return {Record<string, unknown>} New params object.
 */
export function nextUploaderMultipartParams(existingParams, folderView) {
	const next = { ...(existingParams || {}) };
	const folder = uploadFolderParam(folderView);
	if (folder === null) {
		delete next.wpchill_folder;
	} else {
		next.wpchill_folder = folder;
	}
	return next;
}
