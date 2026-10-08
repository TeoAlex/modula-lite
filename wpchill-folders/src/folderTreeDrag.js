/**
 * Pure helpers for dragging media folders to nest, reorder, or move to root.
 */

import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import { collectFolderAndDescendantIds } from './folderTreeCrud';

export const FOLDER_DRAG_TYPE = 'application/x-wpchill-folder-id';
export const REMOTE_OBJECT_DRAG_TYPE = 'application/x-wpchill-remote-object';
export const INTERNAL_DRAG_BODY_CLASS = 'wpchill-folders-internal-drag';
export const FOLDER_DRAG_BODY_CLASS = 'wpchill-folders-folder-drag';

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
 * @param {DataTransfer|null|undefined} dataTransfer Drag payload.
 * @return {string[]} MIME types present on the drag.
 */
function transferTypes(dataTransfer) {
	if (!dataTransfer || !dataTransfer.types) {
		return [];
	}
	return Array.from(dataTransfer.types);
}

/**
 * @param {DataTransfer|null|undefined} dataTransfer Drag payload.
 * @return {'folder'|'remote-object'|'attachment'|null} Which payload the drag carries.
 */
export function dropPayloadKind(dataTransfer) {
	const types = transferTypes(dataTransfer);
	if (types.includes(FOLDER_DRAG_TYPE)) {
		return 'folder';
	}
	if (types.includes(REMOTE_OBJECT_DRAG_TYPE)) {
		return 'remote-object';
	}
	if (types.includes('text/plain')) {
		return 'attachment';
	}
	return null;
}

/**
 * @param {DataTransfer|null|undefined} dataTransfer Drag payload.
 * @return {boolean} Whether core Drop files to upload should be hidden.
 */
export function shouldSuppressUploaderOverlay(dataTransfer) {
	const types = transferTypes(dataTransfer);
	if (types.includes('Files')) {
		return false;
	}
	return dropPayloadKind(dataTransfer) !== null;
}

/**
 * Media Library grid uses document.body as the UploaderWindow dropzone
 * (`media-grid.js`). Folder drops call stopPropagation, so core never gets
 * dropzone:leave and `.uploader-window` stays display:block. Clearing our
 * hide-class then reveals Drop files to upload.
 *
 * @param {Document} doc Document that hosts the overlay.
 * @return {void}
 */
function releaseUploaderOverlay(doc) {
	const overlay =
		typeof doc.querySelector === 'function'
			? doc.querySelector('.uploader-window')
			: null;
	if (overlay) {
		overlay.classList.remove('drag-over');
		if (overlay.style) {
			overlay.style.display = 'none';
			overlay.style.opacity = '0';
		}
	}
	doc.body.classList.remove('drag-over');
	doc.body.dispatchEvent(new Event('dragleave', { bubbles: true }));
}

/**
 * @param {Document|null|undefined} doc    Document whose body gets the overlay class.
 * @param {boolean}                 active Whether an internal library drag is in progress.
 * @return {void}
 */
export function setInternalDragActive(doc, active) {
	if (!doc || !doc.body || !doc.body.classList) {
		return;
	}
	const ending =
		!active && doc.body.classList.contains(INTERNAL_DRAG_BODY_CLASS);
	doc.body.classList.toggle(INTERNAL_DRAG_BODY_CLASS, Boolean(active));
	if (ending) {
		releaseUploaderOverlay(doc);
	}
}

/**
 * @param {Document|null|undefined} doc    Document whose body gets the folder-drag class.
 * @param {boolean}                 active Whether a media-folder tree drag is in progress.
 * @return {void}
 */
export function setFolderDragActive(doc, active) {
	if (!doc || !doc.body || !doc.body.classList) {
		return;
	}
	doc.body.classList.toggle(FOLDER_DRAG_BODY_CLASS, Boolean(active));
}

/**
 * @param {EventTarget|null} target Dragstart target.
 * @return {boolean} Whether this node starts an internal library drag.
 */
export function isInternalDragSource(target) {
	if (!target || typeof target.closest !== 'function') {
		return false;
	}
	if (target.closest('.attachment[data-id]')) {
		return true;
	}
	if (isRemoteObjectDragSource(target)) {
		return true;
	}
	return isFolderTreeDragSource(target);
}

/**
 * @param {EventTarget|null} target Dragstart target.
 * @return {boolean} Whether this node starts a media-folder tree drag.
 */
export function isFolderTreeDragSource(target) {
	if (!target || typeof target.closest !== 'function') {
		return false;
	}
	return Boolean(
		target.closest('.wpchill-folders-tree__button[draggable="true"]')
	);
}

/**
 * @param {EventTarget|null} target Dragstart target.
 * @return {boolean} Whether this node starts a remote-object drag.
 */
export function isRemoteObjectDragSource(target) {
	if (!target || typeof target.closest !== 'function') {
		return false;
	}
	return Boolean(
		target.closest(
			'.wpchill-folders-tree__object[draggable="true"][data-wpchill-remote-key]'
		)
	);
}

/**
 * @param {{ selected?: boolean, dropClass?: string, dragging?: boolean }} args Row chrome.
 * @return {string} Class names for a media folder tree button.
 */
export function folderTreeButtonClassName({
	selected,
	dropClass,
	dragging,
} = {}) {
	return [
		'wpchill-folders-tree__button',
		selected ? 'is-selected' : '',
		dragging ? 'is-dragging' : '',
		dropClass || '',
	]
		.filter(Boolean)
		.join(' ');
}

/**
 * @param {{ groupId: string, key: string }} args Remote object identity.
 * @return {string} Serialized drag payload.
 */
export function serializeRemoteObjectDrag({ groupId, key } = {}) {
	return JSON.stringify({
		groupId: typeof groupId === 'string' ? groupId : '',
		key: typeof key === 'string' ? key : '',
	});
}

/**
 * @param {DataTransfer|null|undefined} dataTransfer Drag payload.
 * @return {{ groupId: string, key: string }|null} Remote object, or null.
 */
export function parseRemoteObjectDrag(dataTransfer) {
	if (!dataTransfer || typeof dataTransfer.getData !== 'function') {
		return null;
	}
	const raw =
		dataTransfer.getData(REMOTE_OBJECT_DRAG_TYPE) ||
		dataTransfer.getData('text/plain');
	if (typeof raw !== 'string' || raw === '') {
		return null;
	}
	try {
		const parsed = JSON.parse(raw);
		if (
			!parsed ||
			typeof parsed.groupId !== 'string' ||
			parsed.groupId === '' ||
			typeof parsed.key !== 'string' ||
			parsed.key === '' ||
			parsed.key.endsWith('/')
		) {
			return null;
		}
		return {
			groupId: parsed.groupId,
			key: parsed.key,
		};
	} catch (_err) {
		return null;
	}
}

/**
 * @param {DataTransfer|null|undefined} dataTransfer Drag payload.
 * @return {number|null} Dragged media folder id, or null.
 */
export function parseFolderDragId(dataTransfer) {
	if (!dataTransfer || typeof dataTransfer.getData !== 'function') {
		return null;
	}
	const fromMime = positiveInt(dataTransfer.getData(FOLDER_DRAG_TYPE));
	if (fromMime !== null) {
		return fromMime;
	}
	const plain = dataTransfer.getData('text/plain');
	if (typeof plain !== 'string') {
		return null;
	}
	const match = /^wpchill-folder:([1-9]\d*)$/.exec(plain.trim());
	return match ? positiveInt(match[1]) : null;
}

/**
 * @param {unknown} view Drop-target view.
 * @return {boolean} Whether a media folder can nest under this view.
 */
export function isFolderNestTarget(view) {
	if (view === FOLDER_VIEW_ALL || view === FOLDER_VIEW_UNCATEGORIZED) {
		return false;
	}
	return positiveInt(view) !== null;
}

/**
 * @param {unknown} tree        REST media folder tree.
 * @param {unknown} folderId    Dragged media folder id.
 * @param {unknown} newParentId Proposed parent id, or null for root.
 * @return {boolean} Whether the nest would cycle.
 */
export function wouldCreateFolderCycle(tree, folderId, newParentId) {
	const id = positiveInt(folderId);
	if (id === null) {
		return false;
	}
	if (
		newParentId === null ||
		newParentId === undefined ||
		newParentId === 0
	) {
		return false;
	}
	const parent = positiveInt(newParentId);
	if (parent === null) {
		return false;
	}
	if (parent === id) {
		return true;
	}
	return collectFolderAndDescendantIds(tree, id).includes(parent);
}

/**
 * @param {number}                          clientY Pointer Y.
 * @param {{ top: number, height: number }} rowRect Row box.
 * @return {'before'|'on'|'after'} Drop placement on that row.
 */
export function folderDropPlacement(clientY, rowRect) {
	const height = rowRect && Number(rowRect.height);
	if (!height) {
		return 'on';
	}
	const t = (Number(clientY) - Number(rowRect.top)) / height;
	if (t < 0.25) {
		return 'before';
	}
	if (t > 0.75) {
		return 'after';
	}
	return 'on';
}

/**
 * @param {unknown}     tree     REST tree.
 * @param {number|null} parentId Parent id, or null for root.
 * @param               acc
 * @return {Array<{ id: number, parentId: number|null, menuOrder: number }>}
 */
function flattenFolderRecords(tree, parentId = null, acc = []) {
	const nodes = Array.isArray(tree) ? tree : [];
	nodes.forEach((node, index) => {
		const id = Number(node.id);
		acc.push({
			id,
			parentId,
			menuOrder: index,
		});
		flattenFolderRecords(node.children, id, acc);
	});
	return acc;
}

/**
 * @param {Array<{ id: number, parentId: number|null, menuOrder: number }>} records  Flat tree.
 * @param {number|null}                                                     parentId Parent id.
 * @return {number[]} Sibling ids in current order.
 */
function siblingIds(records, parentId) {
	return records
		.filter((row) => row.parentId === parentId)
		.map((row) => row.id);
}

/**
 * @param {Object}                       args           Move args.
 * @param {unknown}                      args.tree      REST media folder tree.
 * @param {unknown}                      args.folderId  Dragged media folder id.
 * @param {'on'|'before'|'after'|'root'} args.placement Drop placement.
 * @param {unknown}                      args.targetId  Target media folder id, or null for root.
 * @return {{ reason: string|null, requests: Array<{ path: string, method: string, data: Object }> }}
 */
export function folderMoveRequests({
	tree,
	folderId,
	placement,
	targetId,
} = {}) {
	const id = positiveInt(folderId);
	if (id === null) {
		return { reason: 'invalid-target', requests: [] };
	}

	const records = flattenFolderRecords(tree);
	const dragged = records.find((row) => row.id === id);
	if (!dragged) {
		return { reason: 'invalid-target', requests: [] };
	}

	let newParentId = null;
	let insertIndex = 0;

	if (placement === 'root') {
		newParentId = null;
		insertIndex = siblingIds(records, null).filter(
			(sid) => sid !== id
		).length;
	} else if (placement === 'on') {
		if (!isFolderNestTarget(targetId)) {
			return { reason: 'invalid-target', requests: [] };
		}
		newParentId = positiveInt(targetId);
		if (wouldCreateFolderCycle(tree, id, newParentId)) {
			return { reason: 'cycle', requests: [] };
		}
		insertIndex = siblingIds(records, newParentId).filter(
			(sid) => sid !== id
		).length;
	} else if (placement === 'before' || placement === 'after') {
		if (!isFolderNestTarget(targetId)) {
			return { reason: 'invalid-target', requests: [] };
		}
		const target = records.find((row) => row.id === positiveInt(targetId));
		if (!target) {
			return { reason: 'invalid-target', requests: [] };
		}
		if (target.id === id) {
			return { reason: 'cycle', requests: [] };
		}
		newParentId = target.parentId;
		if (wouldCreateFolderCycle(tree, id, newParentId)) {
			return { reason: 'cycle', requests: [] };
		}
		const others = siblingIds(records, newParentId).filter(
			(sid) => sid !== id
		);
		const targetIndex = others.indexOf(target.id);
		if (targetIndex === -1) {
			return { reason: 'noop', requests: [] };
		}
		insertIndex = placement === 'before' ? targetIndex : targetIndex + 1;
	} else {
		return { reason: 'invalid-target', requests: [] };
	}

	const others = siblingIds(records, newParentId).filter((sid) => sid !== id);
	const orderedIds = [
		...others.slice(0, insertIndex),
		id,
		...others.slice(insertIndex),
	];

	const requests = [];
	orderedIds.forEach((sid, menuOrder) => {
		const row = records.find((item) => item.id === sid);
		if (
			row &&
			row.parentId === newParentId &&
			row.menuOrder === menuOrder
		) {
			return;
		}
		requests.push({
			path: `/wpchill-folders/v1/folders/${sid}`,
			method: 'PATCH',
			data: {
				parent_id: newParentId === null ? 0 : newParentId,
				menu_order: menuOrder,
			},
		});
	});

	if (requests.length === 0) {
		return { reason: 'noop', requests: [] };
	}

	return { reason: null, requests };
}
