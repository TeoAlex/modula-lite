/**
 * Un-ingest and delete-from-bucket for ingested attachments in media-folder views.
 */

import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import { isStorageEnabled, isStorageOrganizerView } from './sourceGroups';

const ATTACHMENTS_PATH = '/wpchill-folders/v1/attachments';

/**
 * @param {unknown} attachmentId Attachment id.
 * @return {{ path: string, method: string }} Un-ingest REST request.
 */
export function uningestRequest(attachmentId) {
	const id = Number(attachmentId);
	return {
		path: `${ATTACHMENTS_PATH}/${id}/uningest`,
		method: 'POST',
	};
}

/**
 * @param {unknown} attachmentId Attachment id.
 * @return {{ path: string, method: string }} Delete-from-bucket REST request.
 */
export function deleteFromBucketRequest(attachmentId) {
	const id = Number(attachmentId);
	return {
		path: `${ATTACHMENTS_PATH}/${id}/delete-from-bucket`,
		method: 'POST',
	};
}

/**
 * Both destructive actions live on ingested attachments in All / Uncategorized / a media folder.
 * Not the S3 group, and not the media modal (gallery editor).
 *
 * @param {Object}                args             Args.
 * @param {unknown}               args.view        Selected organizer view.
 * @param {Array<{ id: string }>} args.groups      Visible source groups.
 * @param {'grid'|'list'|'modal'} args.libraryMode Media Library mode.
 * @param {unknown}               args.storage     Host storage entitlement.
 * @return {boolean} Whether the organizer should offer un-ingest and delete from bucket.
 */
export function ingestedMediaActionsAllowed({
	view,
	groups,
	libraryMode,
	storage,
}) {
	if (!isStorageEnabled(storage)) {
		return false;
	}
	if (libraryMode === 'modal') {
		return false;
	}
	if (isStorageOrganizerView(view, groups)) {
		return false;
	}
	if (view === FOLDER_VIEW_ALL || view === FOLDER_VIEW_UNCATEGORIZED) {
		return true;
	}
	return typeof view === 'number' && Number.isInteger(view) && view > 0;
}

/**
 * Default destructive action is remove from WordPress (bucket stays).
 *
 * @return {'uningest'} Default action id.
 */
export function defaultIngestedDestructiveAction() {
	return 'uningest';
}

/**
 * @param {unknown} action Action id.
 * @return {boolean} Whether ConfirmDialog is required.
 */
export function cloudDeleteNeedsConfirm(action) {
	return action === 'delete-from-bucket' || action === 'uningest';
}

/**
 * @return {string} Uningest button label (English; wrap with __ in UI).
 */
export function uningestButtonLabel() {
	return 'Remove from Media Library';
}

/**
 * @return {string} Cloud delete button label (English; wrap with __ in UI).
 */
export function cloudDeleteButtonLabel() {
	return 'Delete from bucket and WordPress';
}

/**
 * @return {string} Microcopy under Remove from Media Library.
 */
export function uningestHelp() {
	return 'Remove the WordPress attachments. Files stay in the bucket.';
}

/**
 * @return {string} Microcopy under Delete from bucket and WordPress.
 */
export function cloudDeleteHelp() {
	return 'Delete the files from the bucket and from WordPress. This cannot be undone.';
}

/**
 * @return {string} ConfirmDialog body for uningest.
 */
export function uningestConfirmMessage() {
	return 'Remove the selected attachments from the Media Library? Files stay in the bucket. You can ingest them again later.';
}

/**
 * @return {string} ConfirmDialog body for cloud delete.
 */
export function cloudDeleteConfirmMessage() {
	return 'Delete the selected attachments from WordPress and from the bucket? This cannot be undone.';
}

/**
 * S3 group is a browser. Cloud delete is never offered on a remote object row.
 *
 * @return {boolean} Whether Delete from bucket should render on a remote object row.
 */
export function remoteObjectDeleteFromBucketVisible() {
	return false;
}

/**
 * Run un-ingest or delete-from-bucket across a Media Library selection.
 *
 * @param {Function} fetcher       apiFetch-like request runner.
 * @param {unknown}  action        uningest or delete-from-bucket.
 * @param {number[]} attachmentIds Selected attachment ids.
 * @return {Promise<{ done: number, skipped: number, failed: number }>} Totals.
 */
export async function runIngestedDestructiveAction(
	fetcher,
	action,
	attachmentIds
) {
	const ids = Array.isArray(attachmentIds) ? attachmentIds : [];
	const requestFor =
		action === 'delete-from-bucket'
			? deleteFromBucketRequest
			: uningestRequest;
	const totals = {
		done: 0,
		skipped: 0,
		failed: 0,
	};

	for (const id of ids) {
		try {
			await fetcher(requestFor(id));
			totals.done += 1;
		} catch (error) {
			if (isNotIngestedError(error)) {
				totals.skipped += 1;
			} else {
				totals.failed += 1;
			}
		}
	}

	return totals;
}

/**
 * @param {unknown} error REST error.
 * @return {boolean} Whether the attachment had no provider map.
 */
function isNotIngestedError(error) {
	if (!error || typeof error !== 'object') {
		return false;
	}
	return error.code === 'wpchill_folders_not_ingested';
}
