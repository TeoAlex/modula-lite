/**
 * Folder transfer status helpers (progress badge + notice).
 */

import {
	folderTransferCancelRequest,
	folderTransferStatusRequest,
} from './libraryOffload';

/**
 * @param {unknown} payload REST status body.
 * @return {{ id: string, type: string, folderId: number|null, processed: number, failed: number, skipped: number, total: number, status: string, locked: boolean }|null}
 */
export function folderTransferFromPayload(payload) {
	if (!payload || typeof payload !== 'object') {
		return null;
	}
	const status = typeof payload.status === 'string' ? payload.status : '';
	if (status === '') {
		return null;
	}
	const folderId = Number(payload.folder_id);
	return {
		id: typeof payload.id === 'string' ? payload.id : '',
		type: typeof payload.type === 'string' ? payload.type : '',
		folderId:
			Number.isInteger(folderId) && folderId > 0 ? folderId : null,
		processed: Number(payload.processed) || 0,
		failed: Number(payload.failed) || 0,
		skipped: Number(payload.skipped) || 0,
		total: Number(payload.total) || 0,
		status,
		locked: payload.locked === true || status === 'running',
	};
}

/**
 * @param {unknown} transfer Normalized transfer.
 * @param {unknown} folderId Candidate folder id.
 * @return {boolean} Whether that folder row should show the transferring badge.
 */
export function folderTransferBadgeVisible(transfer, folderId) {
	if (!transfer || transfer.status !== 'running') {
		return false;
	}
	const id = Number(folderId);
	return (
		Number.isInteger(id) &&
		id > 0 &&
		Number(transfer.folderId) === id
	);
}

/**
 * @return {{ path: string, method: string }} Poll request.
 */
export function pollFolderTransferStatusRequest() {
	return folderTransferStatusRequest();
}

/**
 * @return {{ path: string, method: string }} Cancel request.
 */
export function cancelFolderTransferRequest() {
	return folderTransferCancelRequest();
}
