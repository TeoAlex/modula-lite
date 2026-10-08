/**
 * Media folder tree drag: drop kind, nest/reorder, cycle rejection.
 *
 * @jest-environment jsdom
 */

import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import {
	FOLDER_DRAG_BODY_CLASS,
	FOLDER_DRAG_TYPE,
	INTERNAL_DRAG_BODY_CLASS,
	REMOTE_OBJECT_DRAG_TYPE,
	dropPayloadKind,
	folderDropPlacement,
	folderMoveRequests,
	isFolderNestTarget,
	folderTreeButtonClassName,
	isFolderTreeDragSource,
	isInternalDragSource,
	isRemoteObjectDragSource,
	parseFolderDragId,
	parseRemoteObjectDrag,
	serializeRemoteObjectDrag,
	setFolderDragActive,
	setInternalDragActive,
	shouldSuppressUploaderOverlay,
	wouldCreateFolderCycle,
} from './folderTreeDrag';

const tree = [
	{
		id: 1,
		children: [
			{
				id: 2,
				children: [{ id: 3, children: [] }],
			},
			{ id: 4, children: [] },
		],
	},
	{ id: 5, children: [] },
];

/**
 * @param {string[]}               types MIME types present during dragover.
 * @param {Object<string, string>} data  Values available on drop.
 * @return {DataTransfer} Minimal dataTransfer stand-in.
 */
function fakeDataTransfer(types, data = {}) {
	return {
		types,
		getData(type) {
			return data[type] || '';
		},
	};
}

describe('dropPayloadKind', () => {
	it('treats the media-folder MIME as a folder drag, even if text/plain is also set', () => {
		expect(
			dropPayloadKind(fakeDataTransfer([FOLDER_DRAG_TYPE, 'text/plain']))
		).toBe('folder');
	});

	it('treats the remote-object MIME as a remote-object drag', () => {
		expect(
			dropPayloadKind(
				fakeDataTransfer([REMOTE_OBJECT_DRAG_TYPE, 'text/plain'])
			)
		).toBe('remote-object');
	});

	it('treats text/plain without the folder MIME as an attachment drag', () => {
		expect(dropPayloadKind(fakeDataTransfer(['text/plain']))).toBe(
			'attachment'
		);
	});

	it('returns null when neither payload is present', () => {
		expect(dropPayloadKind(fakeDataTransfer(['Files']))).toBe(null);
		expect(dropPayloadKind(null)).toBe(null);
	});
});

describe('parseRemoteObjectDrag', () => {
	it('reads groupId and key from the remote-object MIME', () => {
		const payload = serializeRemoteObjectDrag({
			groupId: 'conn-1',
			key: 'cat.jpg',
		});
		expect(
			parseRemoteObjectDrag(
				fakeDataTransfer([REMOTE_OBJECT_DRAG_TYPE], {
					[REMOTE_OBJECT_DRAG_TYPE]: payload,
				})
			)
		).toEqual({ groupId: 'conn-1', key: 'cat.jpg' });
	});

	it('rejects remote prefixes', () => {
		expect(
			parseRemoteObjectDrag(
				fakeDataTransfer([REMOTE_OBJECT_DRAG_TYPE], {
					[REMOTE_OBJECT_DRAG_TYPE]: serializeRemoteObjectDrag({
						groupId: 'conn-1',
						key: 'photos/',
					}),
				})
			)
		).toBe(null);
	});
});

describe('isRemoteObjectDragSource', () => {
	it('treats a remote object row as an internal drag source', () => {
		const root = document.implementation.createHTMLDocument('');
		root.body.innerHTML =
			'<span class="wpchill-folders-tree__object" draggable="true" data-wpchill-remote-key="cat.jpg"></span>';
		const node = root.body.firstElementChild;
		expect(isRemoteObjectDragSource(node)).toBe(true);
		expect(isInternalDragSource(node)).toBe(true);
	});
});

describe('parseFolderDragId', () => {
	it('reads a positive media folder id from the folder MIME', () => {
		expect(
			parseFolderDragId(
				fakeDataTransfer([FOLDER_DRAG_TYPE], {
					[FOLDER_DRAG_TYPE]: '12',
				})
			)
		).toBe(12);
	});

	it('reads a wpchill-folder: prefix from text/plain when the MIME is absent', () => {
		expect(
			parseFolderDragId(
				fakeDataTransfer(['text/plain'], {
					'text/plain': 'wpchill-folder:12',
				})
			)
		).toBe(12);
	});

	it('returns null for missing or non-positive ids', () => {
		expect(
			parseFolderDragId(
				fakeDataTransfer(['text/plain'], { 'text/plain': '9' })
			)
		).toBe(null);
		expect(
			parseFolderDragId(
				fakeDataTransfer([FOLDER_DRAG_TYPE], {
					[FOLDER_DRAG_TYPE]: '0',
				})
			)
		).toBe(null);
	});
});

describe('isFolderNestTarget', () => {
	it('allows only real media folders, not All or Uncategorized', () => {
		expect(isFolderNestTarget(7)).toBe(true);
		expect(isFolderNestTarget(FOLDER_VIEW_ALL)).toBe(false);
		expect(isFolderNestTarget(FOLDER_VIEW_UNCATEGORIZED)).toBe(false);
	});
});

describe('wouldCreateFolderCycle', () => {
	it('rejects nesting a media folder into itself or a descendant', () => {
		expect(wouldCreateFolderCycle(tree, 1, 1)).toBe(true);
		expect(wouldCreateFolderCycle(tree, 1, 2)).toBe(true);
		expect(wouldCreateFolderCycle(tree, 1, 3)).toBe(true);
	});

	it('allows a sibling, a non-descendant, or a move to root', () => {
		expect(wouldCreateFolderCycle(tree, 5, 1)).toBe(false);
		expect(wouldCreateFolderCycle(tree, 4, 5)).toBe(false);
		expect(wouldCreateFolderCycle(tree, 4, null)).toBe(false);
	});
});

describe('folderDropPlacement', () => {
	const row = { top: 100, height: 40 };

	it('uses the top quarter as before, middle as nest, bottom as after', () => {
		expect(folderDropPlacement(105, row)).toBe('before');
		expect(folderDropPlacement(120, row)).toBe('on');
		expect(folderDropPlacement(135, row)).toBe('after');
	});
});

describe('folderMoveRequests', () => {
	it('nests a media folder onto another via PATCH parent_id and menu_order', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 5,
				placement: 'on',
				targetId: 1,
			})
		).toEqual({
			reason: null,
			requests: [
				{
					path: '/wpchill-folders/v1/folders/5',
					method: 'PATCH',
					data: { parent_id: 1, menu_order: 2 },
				},
			],
		});
	});

	it('moves a nested media folder to root with parent_id 0', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 4,
				placement: 'root',
				targetId: null,
			})
		).toEqual({
			reason: null,
			requests: [
				{
					path: '/wpchill-folders/v1/folders/4',
					method: 'PATCH',
					data: { parent_id: 0, menu_order: 2 },
				},
			],
		});
	});

	it('reorders siblings by PATCHing the new menu_order for each', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 4,
				placement: 'before',
				targetId: 2,
			})
		).toEqual({
			reason: null,
			requests: [
				{
					path: '/wpchill-folders/v1/folders/4',
					method: 'PATCH',
					data: { parent_id: 1, menu_order: 0 },
				},
				{
					path: '/wpchill-folders/v1/folders/2',
					method: 'PATCH',
					data: { parent_id: 1, menu_order: 1 },
				},
			],
		});
	});

	it('reorders root siblings when dropping before another root media folder', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 5,
				placement: 'before',
				targetId: 1,
			})
		).toEqual({
			reason: null,
			requests: [
				{
					path: '/wpchill-folders/v1/folders/5',
					method: 'PATCH',
					data: { parent_id: 0, menu_order: 0 },
				},
				{
					path: '/wpchill-folders/v1/folders/1',
					method: 'PATCH',
					data: { parent_id: 0, menu_order: 1 },
				},
			],
		});
	});

	it('returns no requests for a cycle and labels the reason', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 1,
				placement: 'on',
				targetId: 3,
			})
		).toEqual({
			reason: 'cycle',
			requests: [],
		});
	});

	it('rejects All and Uncategorized as nest targets', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 5,
				placement: 'on',
				targetId: FOLDER_VIEW_ALL,
			})
		).toEqual({
			reason: 'invalid-target',
			requests: [],
		});
	});

	it('returns no requests when the drop would not change parent or order', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 5,
				placement: 'after',
				targetId: 1,
			}).requests
		).toEqual([]);
	});

	it('rejects dropping a media folder onto itself in the before/after bands', () => {
		expect(
			folderMoveRequests({
				tree,
				folderId: 2,
				placement: 'before',
				targetId: 2,
			})
		).toEqual({
			reason: 'cycle',
			requests: [],
		});
	});
});

describe('shouldSuppressUploaderOverlay', () => {
	it('suppresses the overlay for attachment and media folder drags', () => {
		expect(
			shouldSuppressUploaderOverlay(fakeDataTransfer(['text/plain']))
		).toBe(true);
		expect(
			shouldSuppressUploaderOverlay(
				fakeDataTransfer([FOLDER_DRAG_TYPE, 'text/plain'])
			)
		).toBe(true);
	});

	it('does not suppress the overlay for OS file drags', () => {
		expect(shouldSuppressUploaderOverlay(fakeDataTransfer(['Files']))).toBe(
			false
		);
		expect(
			shouldSuppressUploaderOverlay(
				fakeDataTransfer(['Files', 'text/plain'])
			)
		).toBe(false);
	});
});

describe('setInternalDragActive', () => {
	it('toggles the body class used to hide the uploader overlay', () => {
		const doc = document.implementation.createHTMLDocument('');
		setInternalDragActive(doc, true);
		expect(doc.body.classList.contains(INTERNAL_DRAG_BODY_CLASS)).toBe(
			true
		);
		setInternalDragActive(doc, false);
		expect(doc.body.classList.contains(INTERNAL_DRAG_BODY_CLASS)).toBe(
			false
		);
	});

	it('releases a leftover Drop files to upload overlay when an internal drag ends', () => {
		const doc = document.implementation.createHTMLDocument('');
		const overlay = doc.createElement('div');
		overlay.className = 'uploader-window drag-over';
		overlay.style.display = 'block';
		overlay.style.opacity = '1';
		doc.body.appendChild(overlay);
		doc.body.classList.add('drag-over');

		let bodyLeft = 0;
		doc.body.addEventListener('dragleave', () => {
			bodyLeft += 1;
		});

		setInternalDragActive(doc, true);
		setInternalDragActive(doc, false);

		expect(doc.body.classList.contains(INTERNAL_DRAG_BODY_CLASS)).toBe(
			false
		);
		expect(doc.body.classList.contains('drag-over')).toBe(false);
		expect(overlay.classList.contains('drag-over')).toBe(false);
		expect(overlay.style.display).toBe('none');
		expect(overlay.style.opacity).toBe('0');
		expect(bodyLeft).toBeGreaterThan(0);
	});
});

describe('isInternalDragSource', () => {
	it('is true for grid attachments and draggable media folder rows', () => {
		const doc = document.implementation.createHTMLDocument('');
		doc.body.innerHTML = `
			<li class="attachment" data-id="9"><img></li>
			<button type="button" class="wpchill-folders-tree__button" draggable="true">Folder</button>
			<button type="button" class="wpchill-folders-tree__button">All</button>
		`;
		expect(isInternalDragSource(doc.querySelector('.attachment img'))).toBe(
			true
		);
		expect(
			isInternalDragSource(doc.querySelector('[draggable="true"]'))
		).toBe(true);
		expect(
			isInternalDragSource(
				doc.querySelector(
					'.wpchill-folders-tree__button:not([draggable])'
				)
			)
		).toBe(false);
	});
});

describe('isFolderTreeDragSource / setFolderDragActive', () => {
	it('is true only for draggable media folder rows', () => {
		const doc = document.implementation.createHTMLDocument('');
		doc.body.innerHTML = `
			<li class="attachment" data-id="9"><img></li>
			<button type="button" class="wpchill-folders-tree__button" draggable="true">Folder</button>
		`;
		expect(isFolderTreeDragSource(doc.querySelector('.attachment'))).toBe(
			false
		);
		expect(
			isFolderTreeDragSource(doc.querySelector('[draggable="true"]'))
		).toBe(true);
	});

	it('toggles the folder-drag body class used to reveal the root drop zone', () => {
		const doc = document.implementation.createHTMLDocument('');
		setFolderDragActive(doc, true);
		expect(doc.body.classList.contains(FOLDER_DRAG_BODY_CLASS)).toBe(true);
		setFolderDragActive(doc, false);
		expect(doc.body.classList.contains(FOLDER_DRAG_BODY_CLASS)).toBe(false);
	});
});

describe('folderTreeButtonClassName', () => {
	it('keeps is-dragging when a drop hint class is also present', () => {
		expect(
			folderTreeButtonClassName({
				selected: true,
				dropClass: 'is-drop-before',
				dragging: true,
			})
		).toBe(
			'wpchill-folders-tree__button is-selected is-dragging is-drop-before'
		);
	});

	it('omits is-dragging when the row is not the drag source', () => {
		expect(
			folderTreeButtonClassName({
				selected: false,
				dropClass: '',
				dragging: false,
			})
		).toBe('wpchill-folders-tree__button');
	});
});
