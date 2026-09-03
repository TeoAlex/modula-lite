/**
 * Media Library drag-drop and bulk assign helpers for foldable objects.
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
} from './mediaLibraryView';

const MEMBERSHIPS_PATH = '/wpchill-folders/v1/memberships';
const OBJECT_TYPE_ATTACHMENT = 'attachment';

/**
 * @param {unknown} raw Candidate id.
 * @return {number|null} Positive integer, or null.
 */
function positiveInt(raw) {
	const value = Number(raw);
	if (!Number.isInteger(value) || value <= 0) {
		return null;
	}
	return value;
}

/**
 * @param {{ folderId: number, objectId: number }} args Media folder and foldable object ids.
 * @return {{ path: string, method: string, data: Object }} apiFetch request.
 */
export function assignMembershipRequest({ folderId, objectId }) {
	return {
		path: MEMBERSHIPS_PATH,
		method: 'POST',
		data: {
			folder_id: folderId,
			object_id: objectId,
			object_type: OBJECT_TYPE_ATTACHMENT,
		},
	};
}

/**
 * @param {{ objectId: number }} args Foldable object id.
 * @return {{ path: string, method: string, data: Object }} apiFetch request.
 */
export function unassignMembershipRequest({ objectId }) {
	return {
		path: MEMBERSHIPS_PATH,
		method: 'DELETE',
		data: {
			object_id: objectId,
			object_type: OBJECT_TYPE_ATTACHMENT,
		},
	};
}

/**
 * @param {Document|Element} root    Media Library document or subtree.
 * @param {unknown}          extraId Optional dragged foldable object id.
 * @return {number[]} Unique positive attachment ids in first-seen order.
 */
export function parseAttachmentIds(root, extraId) {
	const ids = [];
	const seen = new Set();

	/**
	 * @param {unknown} raw Candidate id.
	 * @return {void}
	 */
	function add(raw) {
		const id = positiveInt(raw);
		if (id === null || seen.has(id)) {
			return;
		}
		seen.add(id);
		ids.push(id);
	}

	if (root && typeof root.querySelectorAll === 'function') {
		root.querySelectorAll('.attachment.selected').forEach((el) => {
			add(el.getAttribute('data-id'));
		});
		root.querySelectorAll('input[name="media[]"]:checked').forEach((el) => {
			add(el.value);
		});
	}

	add(extraId);
	return ids;
}

/**
 * @param {unknown} datasetFolder data-wpchill-folder attribute value.
 * @return {'all'|'uncategorized'|number} Parsed folder view.
 */
export function dropTargetView(datasetFolder) {
	return parseFolderView(datasetFolder);
}

/**
 * @param {'all'|'uncategorized'|number} view Parsed drop-target view.
 * @return {boolean} Whether the view can receive membership changes.
 */
export function isAssignableDropTarget(view) {
	if (view === FOLDER_VIEW_UNCATEGORIZED) {
		return true;
	}
	return typeof view === 'number' && Number.isInteger(view) && view > 0;
}

/**
 * @param {{ objectIds: number[], targetView: 'all'|'uncategorized'|number }} args Drop payload.
 * @return {Array<{ path: string, method: string, data: Object }>} Membership requests.
 */
export function membershipRequestsForDrop({ objectIds, targetView }) {
	if (!Array.isArray(objectIds) || objectIds.length === 0) {
		return [];
	}
	if (!isAssignableDropTarget(targetView)) {
		return [];
	}
	if (targetView === FOLDER_VIEW_UNCATEGORIZED) {
		return objectIds.map((objectId) =>
			unassignMembershipRequest({ objectId })
		);
	}
	return objectIds.map((objectId) =>
		assignMembershipRequest({ folderId: targetView, objectId })
	);
}

/**
 * @param {{ currentView: 'all'|'uncategorized'|number, targetView: 'all'|'uncategorized'|number }} args Views.
 * @return {boolean} Whether the current filtered view should reload after the move.
 */
export function shouldRefreshAfterMove({ currentView, targetView }) {
	return currentView !== FOLDER_VIEW_ALL && currentView !== targetView;
}
