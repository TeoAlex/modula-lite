/**
 * Library offload: copy existing Media Library attachments onto a storage connection.
 */

import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import { isStorageOrganizerView } from './sourceGroups';

const SOURCE_GROUPS_COLLECTION_PATH = '/wpchill-folders/v1/source-groups';
const FOLDER_TRANSFERS_PATH = '/wpchill-folders/v1/folder-transfers';

/**
 * @param {unknown}  groupId              Source group / connection id.
 * @param {Object}   [args]               Offload args.
 * @param {string}   [args.scope]         selection, view, or library.
 * @param {number[]} [args.attachmentIds] Current selection.
 * @param {unknown}  [args.folder]        All or media folder id.
 * @param {number}   [args.after]         Last processed attachment id.
 * @param {number}   [args.limit]         Batch size.
 * @return {{ path: string, method: string, data: Object }} Offload REST request.
 */
export function libraryOffloadRequest(
	groupId,
	{ scope, attachmentIds, folder, after, limit } = {}
) {
	const id = encodeURIComponent(String(groupId || ''));
	const data = {
		scope: typeof scope === 'string' ? scope : '',
	};

	if (scope === 'selection' && Array.isArray(attachmentIds)) {
		data.attachment_ids = attachmentIds.filter(
			(value) => Number.isInteger(value) && value > 0
		);
	}

	if (scope === 'view') {
		if (
			folder === FOLDER_VIEW_ALL ||
			folder === FOLDER_VIEW_UNCATEGORIZED
		) {
			data.folder = folder;
		} else {
			const folderId = Number(folder);
			if (Number.isInteger(folderId) && folderId > 0) {
				data.folder = folderId;
			}
		}
	}

	if (Number.isInteger(after) && after > 0) {
		data.after = after;
	}
	if (Number.isInteger(limit) && limit > 0) {
		data.limit = limit;
	}

	return {
		path: `${SOURCE_GROUPS_COLLECTION_PATH}/${id}/offload`,
		method: 'POST',
		data,
	};
}

/**
 * Folder offload enqueue (server queue; not the scope=view walker).
 *
 * @param {unknown} folderId     Local media folder id.
 * @param {unknown} connectionId Storage connection id.
 * @return {{ path: string, method: string, data: Object }} Enqueue request.
 */
export function folderOffloadEnqueueRequest(folderId, connectionId) {
	return {
		path: FOLDER_TRANSFERS_PATH,
		method: 'POST',
		data: {
			type: 'folder_offload',
			folder_id: Number(folderId),
			connection_id: String(connectionId || ''),
		},
	};
}

/**
 * Folder onload enqueue (server queue).
 *
 * @param {unknown} folderId Storage-residence media folder id.
 * @return {{ path: string, method: string, data: Object }} Enqueue request.
 */
export function folderOnloadEnqueueRequest(folderId) {
	return {
		path: FOLDER_TRANSFERS_PATH,
		method: 'POST',
		data: {
			type: 'folder_onload',
			folder_id: Number(folderId),
		},
	};
}

/**
 * Entire-library offload as a folder transfer (bytes only; folders stay local).
 *
 * @param {unknown} connectionId Storage connection id.
 * @return {{ path: string, method: string, data: Object }} Enqueue request.
 */
export function libraryTransferEnqueueRequest(connectionId) {
	return {
		path: FOLDER_TRANSFERS_PATH,
		method: 'POST',
		data: {
			type: 'library',
			connection_id: String(connectionId || ''),
		},
	};
}

/**
 * @return {{ path: string, method: string }} Active folder transfer status.
 */
export function folderTransferStatusRequest() {
	return {
		path: FOLDER_TRANSFERS_PATH,
		method: 'GET',
	};
}

/**
 * @return {{ path: string, method: string }} Cancel the active folder transfer.
 */
export function folderTransferCancelRequest() {
	return {
		path: `${FOLDER_TRANSFERS_PATH}/cancel`,
		method: 'POST',
	};
}

/**
 * Whether Offload this view / Offload this folder should enqueue a folder transfer.
 *
 * @param {unknown} view Selected organizer view.
 * @return {boolean} True for a local media folder id (not All).
 */
export function organizerViewUsesFolderOffload(view) {
	return typeof view === 'number' && Number.isInteger(view) && view > 0;
}

/**
 * Whether Offload this view on All should enqueue the entire-library folder transfer.
 *
 * @param {unknown} view Selected organizer view.
 * @return {boolean} True for All.
 */
export function organizerViewUsesLibraryTransfer(view) {
	return view === FOLDER_VIEW_ALL;
}

/**
 * Walk library offload batches until the server reports done.
 *
 * @param {Function} fetcher apiFetch-like request runner.
 * @param {unknown}  groupId Connection id.
 * @param {Object}   args    Offload args (scope, attachmentIds, folder).
 * @return {Promise<{ offloaded: number, skipped: number, failed: number }>} Batch totals.
 */
export async function runLibraryOffloadBatches(fetcher, groupId, args) {
	let after = 0;
	let finished = false;
	const totals = {
		offloaded: 0,
		skipped: 0,
		failed: 0,
	};

	while (!finished) {
		const payload = await fetcher(
			libraryOffloadRequest(groupId, {
				...args,
				after: after > 0 ? after : undefined,
			})
		);
		const row = payload && typeof payload === 'object' ? payload : {};
		totals.offloaded += Array.isArray(row.offloaded)
			? row.offloaded.length
			: 0;
		totals.skipped += Array.isArray(row.skipped) ? row.skipped.length : 0;
		totals.failed += Array.isArray(row.errors) ? row.errors.length : 0;
		if (row.done !== false) {
			finished = true;
			break;
		}
		const next = Number(row.after);
		if (!Number.isInteger(next) || next <= after) {
			finished = true;
			break;
		}
		after = next;
	}

	return totals;
}

/**
 * Enqueue folder offload for a local media folder (tab may close).
 *
 * @param {Function} fetcher      apiFetch-like request runner.
 * @param {unknown}  folderId     Media folder id.
 * @param {unknown}  connectionId Storage connection id.
 * @return {Promise<Object>} Transfer status payload.
 */
export async function enqueueFolderOffload(fetcher, folderId, connectionId) {
	return fetcher(folderOffloadEnqueueRequest(folderId, connectionId));
}

/**
 * Enqueue folder onload for a storage-residence media folder (tab may close).
 *
 * @param {Function} fetcher  apiFetch-like request runner.
 * @param {unknown}  folderId Media folder id.
 * @return {Promise<Object>} Transfer status payload.
 */
export async function enqueueFolderOnload(fetcher, folderId) {
	return fetcher(folderOnloadEnqueueRequest(folderId));
}

/**
 * Enqueue entire-library offload as a folder transfer (tab may close).
 *
 * @param {Function} fetcher      apiFetch-like request runner.
 * @param {unknown}  connectionId Storage connection id.
 * @return {Promise<Object>} Transfer status payload.
 */
export async function enqueueLibraryTransfer(fetcher, connectionId) {
	return fetcher(libraryTransferEnqueueRequest(connectionId));
}

/**
 * Organizer "offload this view" — All or the current media folder only.
 *
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean} Whether Offload this view should show.
 */
export function organizerViewOffloadAllowed(view, groups) {
	if (isStorageOrganizerView(view, groups)) {
		return false;
	}
	if (view === FOLDER_VIEW_ALL) {
		return true;
	}
	return typeof view === 'number' && Number.isInteger(view) && view > 0;
}

/**
 * All view is the whole library — confirm before copying (not a sidebar one-click).
 *
 * @param {unknown} view Selected view.
 * @return {boolean} Whether Offload this view needs ConfirmDialog.
 */
export function organizerViewOffloadNeedsConfirm(view) {
	return view === FOLDER_VIEW_ALL;
}

/**
 * Organizer "offload selection" — current Media Library selection, not a storage view.
 *
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean} Whether Offload selection should show.
 */
export function organizerSelectionOffloadAllowed(view, groups) {
	if (isStorageOrganizerView(view, groups)) {
		return false;
	}
	if (view === FOLDER_VIEW_ALL || view === FOLDER_VIEW_UNCATEGORIZED) {
		return true;
	}
	return typeof view === 'number' && Number.isInteger(view) && view > 0;
}

/**
 * Entire-library offload lives on Folders settings with ConfirmDialog, never the sidebar.
 *
 * @return {'settings'} Surface that may show entire-library offload.
 */
export function entireLibraryOffloadSurface() {
	return 'settings';
}
