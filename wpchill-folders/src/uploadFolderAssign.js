/**
 * Plupload multipart_params for assigning uploads to the selected media folder.
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
} from './mediaLibraryView';
import {
	offloadTransferUrl,
	parseSourceGroupView,
	storageResidenceTransferTarget,
	usesOffloadTransfer,
} from './sourceGroups';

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

/**
 * @param {unknown} url Uploader URL.
 * @return {boolean} Whether this is the offload transfer route.
 */
function isTransferUploaderUrl(url) {
	return (
		typeof url === 'string' &&
		url.indexOf('/source-groups/') !== -1 &&
		/\/transfer\/?$/.test(url)
	);
}

/**
 * Switch plupload to offload transfer for a storage view, or restore core WP upload.
 *
 * @param {Record<string, unknown>}                                                                     existing  Current uploader settings.
 * @param {unknown}                                                                                     view      Selected organizer view.
 * @param {Array<{ id: string }>}                                                                       groups    Visible source groups.
 * @param {{ restUrl?: unknown, restNonce?: unknown, wpUploadUrl?: unknown, sourceChildren?: unknown }} [options] REST + WP upload URL.
 * @return {{ url: unknown, multipart_params: Record<string, unknown>, headers: Record<string, unknown> }}
 */
export function nextUploaderSettings(existing, view, groups, options = {}) {
	const current = existing && typeof existing === 'object' ? existing : {};
	const groupsList = groups || [];
	const sourceChildren = options.sourceChildren;
	const residence = storageResidenceTransferTarget(view, sourceChildren);
	const parsed = parseSourceGroupView(view, groupsList);
	const offload = usesOffloadTransfer(view, groupsList, sourceChildren);
	const folderView = residence ? residence.folderId : offload ? 'all' : view;
	const multipart_params = nextUploaderMultipartParams(
		current.multipart_params || {},
		folderView
	);

	if (offload) {
		const groupId = residence
			? residence.groupId
			: parsed
				? parsed.groupId
				: '';
		const parentKey = residence
			? residence.parentKey
			: parsed
				? parsed.parentKey
				: '';
		if (parentKey !== '') {
			multipart_params.parent_key = parentKey;
		} else {
			delete multipart_params.parent_key;
		}
		if (residence) {
			multipart_params.folder_id = String(residence.folderId);
		} else {
			delete multipart_params.folder_id;
		}
		return {
			url: offloadTransferUrl(options.restUrl, groupId),
			multipart_params,
			headers: {
				...(current.headers || {}),
				'X-WP-Nonce': options.restNonce || '',
			},
		};
	}

	delete multipart_params.parent_key;
	delete multipart_params.folder_id;
	const headers = { ...(current.headers || {}) };
	delete headers['X-WP-Nonce'];

	return {
		url: options.wpUploadUrl || current.url,
		multipart_params,
		headers,
	};
}

/**
 * @param {unknown} url Candidate WP async-upload URL.
 * @return {string} Remembered core upload URL.
 */
export function rememberWpUploadUrl(url) {
	if (typeof url !== 'string' || url === '' || isTransferUploaderUrl(url)) {
		return '';
	}
	return url;
}
