/**
 * Attachment file-ops + clipboard REST helpers (W2).
 */

const NS = '/wpchill-folders/v1';

/**
 * @param {number} attachmentId Attachment id.
 * @return {{ path: string }} apiFetch request.
 */
export function usageRequest(attachmentId) {
	return {
		path: `${NS}/usage/${Number(attachmentId)}`,
	};
}

/**
 * @param {{ attachmentId: number, filename: string }} args Args.
 * @return {{ path: string, method: string, data: Object }} apiFetch request.
 */
export function renameAttachmentRequest({ attachmentId, filename }) {
	return {
		path: `${NS}/attachments/rename`,
		method: 'POST',
		data: {
			attachment_id: Number(attachmentId),
			filename: String(filename || ''),
		},
	};
}

/**
 * @param {{ attachmentId: number, file: File }} args Args.
 * @return {{ path: string, method: string, body: FormData }} apiFetch request.
 */
export function replaceAttachmentRequest({ attachmentId, file }) {
	const body = new FormData();
	body.append('attachment_id', String(Number(attachmentId)));
	body.append('file', file);
	return {
		path: `${NS}/attachments/replace`,
		method: 'POST',
		body,
	};
}

/**
 * @param {{ attachmentId: number, folderId?: number }} args Args.
 * @return {{ path: string, method: string, data: Object }} apiFetch request.
 */
export function duplicateAttachmentRequest({ attachmentId, folderId }) {
	const data = {
		attachment_id: Number(attachmentId),
	};
	if (folderId) {
		data.folder_id = Number(folderId);
	}
	return {
		path: `${NS}/attachments/duplicate`,
		method: 'POST',
		data,
	};
}

/**
 * @param {'cut'|'copy'|'clear'|'paste'}                    action Clipboard action.
 * @param {{ attachmentIds?: number[], folderId?: number }} [args] Args.
 * @return {{ path: string, method: string, data: Object }} apiFetch request.
 */
export function clipboardRequest(action, args = {}) {
	const data = {
		action: String(action),
	};
	if (Array.isArray(args.attachmentIds)) {
		data.attachment_ids = args.attachmentIds
			.map(Number)
			.filter((id) => id > 0);
	}
	if (args.folderId) {
		data.folder_id = Number(args.folderId);
	}
	return {
		path: `${NS}/clipboard`,
		method: 'POST',
		data,
	};
}

/**
 * @return {{ path: string }} apiFetch request.
 */
export function getClipboardRequest() {
	return {
		path: `${NS}/clipboard`,
	};
}

/**
 * @param {unknown} usageCount Usage count.
 * @return {string} Confirm copy before delete.
 */
export function usageDeleteWarning(usageCount) {
	const count = Number(usageCount) || 0;
	if (count <= 0) {
		return '';
	}
	return String(count);
}

/**
 * Target folder for paste: only numeric media folder views.
 *
 * @param {unknown} view Workspace view.
 * @return {number} Folder id or 0.
 */
export function pasteFolderIdFromView(view) {
	const id = Number(view);
	return Number.isFinite(id) && id > 0 ? id : 0;
}
