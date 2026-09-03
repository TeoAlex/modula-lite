/**
 * Media folder tree drag: drop kind, nest/reorder, cycle rejection.
 */

import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
} from './mediaLibraryView';
import {
	FOLDER_DRAG_TYPE,
	dropPayloadKind,
	folderDropPlacement,
	folderMoveRequests,
	isFolderNestTarget,
	parseFolderDragId,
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
 * @param {string[]} types MIME types present during dragover.
 * @param {Object<string, string>} data Values available on drop.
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
			dropPayloadKind(
				fakeDataTransfer([FOLDER_DRAG_TYPE, 'text/plain'])
			)
		).toBe('folder');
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
		expect(parseFolderDragId(fakeDataTransfer(['text/plain'], { 'text/plain': '9' }))).toBe(
			null
		);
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
