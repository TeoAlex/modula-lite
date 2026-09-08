import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
} from './mediaLibraryView';
import {
	collectFolderAndDescendantIds,
	createFolderRequest,
	deleteFolderRequest,
	mediaFolderCount,
	parentIdForCreate,
	renameFolderRequest,
	restErrorMessage,
	treeRequest,
	trimmedFolderName,
	unwrapTreeResponse,
	viewAfterDeletingFolder,
} from './folderTreeCrud';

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

describe('createFolderRequest', () => {
	it('posts a trimmed name to the media folders collection', () => {
		expect(createFolderRequest({ name: '  Photos  ' })).toEqual({
			path: '/wpchill-folders/v1/folders',
			method: 'POST',
			data: { name: 'Photos' },
		});
	});

	it('omits parent_id for null, All, and Uncategorized', () => {
		expect(
			createFolderRequest({ name: 'Root', parentId: null }).data
		).toEqual({ name: 'Root' });
		expect(
			createFolderRequest({ name: 'Root', parentId: undefined }).data
		).toEqual({ name: 'Root' });
		expect(
			createFolderRequest({
				name: 'Root',
				parentId: FOLDER_VIEW_ALL,
			}).data
		).toEqual({ name: 'Root' });
		expect(
			createFolderRequest({
				name: 'Root',
				parentId: FOLDER_VIEW_UNCATEGORIZED,
			}).data
		).toEqual({ name: 'Root' });
	});

	it('includes parent_id as an integer when creating under a media folder', () => {
		expect(
			createFolderRequest({ name: 'Child', parentId: 12 }).data
		).toEqual({
			name: 'Child',
			parent_id: 12,
		});
		expect(
			createFolderRequest({ name: 'Child', parentId: '12' }).data
		).toEqual({
			name: 'Child',
			parent_id: 12,
		});
	});
});

describe('parentIdForCreate', () => {
	it('returns null for All, Uncategorized, or invalid views', () => {
		expect(parentIdForCreate(FOLDER_VIEW_ALL)).toBe(null);
		expect(parentIdForCreate(FOLDER_VIEW_UNCATEGORIZED)).toBe(null);
		expect(parentIdForCreate('nope')).toBe(null);
		expect(parentIdForCreate(null)).toBe(null);
	});

	it('returns the media folder id when creating a child', () => {
		expect(parentIdForCreate(12)).toBe(12);
		expect(parentIdForCreate('12')).toBe(12);
	});
});

describe('renameFolderRequest', () => {
	it('patches the trimmed name on the media folder item path', () => {
		expect(renameFolderRequest({ id: 5, name: '  New name  ' })).toEqual({
			path: '/wpchill-folders/v1/folders/5',
			method: 'PATCH',
			data: { name: 'New name' },
		});
	});
});

describe('deleteFolderRequest', () => {
	it('deletes the media folder item path', () => {
		expect(deleteFolderRequest({ id: 5 })).toEqual({
			path: '/wpchill-folders/v1/folders/5',
			method: 'DELETE',
		});
	});
});

describe('treeRequest', () => {
	it('gets the media folder tree path', () => {
		expect(treeRequest()).toEqual({
			path: '/wpchill-folders/v1/folders/tree',
			method: 'GET',
		});
	});
});

describe('unwrapTreeResponse', () => {
	it('unwraps tree, all_count, and uncategorized_count from the wrapped GET', () => {
		expect(
			unwrapTreeResponse({
				tree,
				all_count: 4,
				uncategorized_count: 1,
			})
		).toEqual({
			tree,
			allCount: 4,
			uncategorizedCount: 1,
		});
	});

	it('keeps a bare tree array as sidebar tree state with zero view counts', () => {
		expect(unwrapTreeResponse(tree)).toEqual({
			tree,
			allCount: 0,
			uncategorizedCount: 0,
		});
	});

	it('returns an empty tree when the body is not a tree payload', () => {
		expect(unwrapTreeResponse(null)).toEqual({
			tree: [],
			allCount: 0,
			uncategorizedCount: 0,
		});
		expect(unwrapTreeResponse({ all_count: 3 })).toEqual({
			tree: [],
			allCount: 0,
			uncategorizedCount: 0,
		});
	});
});

describe('mediaFolderCount', () => {
	it('coerces a usable count to a non-negative integer', () => {
		expect(mediaFolderCount(0)).toBe(0);
		expect(mediaFolderCount(12)).toBe(12);
		expect(mediaFolderCount('3')).toBe(3);
	});

	it('returns 0 for missing or invalid counts', () => {
		expect(mediaFolderCount(undefined)).toBe(0);
		expect(mediaFolderCount(null)).toBe(0);
		expect(mediaFolderCount(-1)).toBe(0);
		expect(mediaFolderCount('nope')).toBe(0);
	});
});

describe('collectFolderAndDescendantIds', () => {
	it('returns the media folder id plus all descendant ids', () => {
		expect(collectFolderAndDescendantIds(tree, 2)).toEqual([2, 3]);
		expect(collectFolderAndDescendantIds(tree, 1)).toEqual([1, 2, 3, 4]);
		expect(collectFolderAndDescendantIds(tree, 5)).toEqual([5]);
	});

	it('returns an empty array when the media folder is not in the tree', () => {
		expect(collectFolderAndDescendantIds(tree, 99)).toEqual([]);
		expect(collectFolderAndDescendantIds([], 1)).toEqual([]);
	});
});

describe('viewAfterDeletingFolder', () => {
	it('keeps All and Uncategorized as-is', () => {
		expect(
			viewAfterDeletingFolder(FOLDER_VIEW_ALL, 1, tree)
		).toBe(FOLDER_VIEW_ALL);
		expect(
			viewAfterDeletingFolder(FOLDER_VIEW_UNCATEGORIZED, 1, tree)
		).toBe(FOLDER_VIEW_UNCATEGORIZED);
	});

	it('returns All when the selected view is the deleted media folder', () => {
		expect(viewAfterDeletingFolder(2, 2, tree)).toBe(FOLDER_VIEW_ALL);
	});

	it('returns All when the selected view is a descendant of the deleted media folder', () => {
		expect(viewAfterDeletingFolder(3, 2, tree)).toBe(FOLDER_VIEW_ALL);
		expect(viewAfterDeletingFolder('3', 1, tree)).toBe(FOLDER_VIEW_ALL);
	});

	it('keeps the selected view when it is unrelated to the deleted media folder', () => {
		expect(viewAfterDeletingFolder(5, 1, tree)).toBe(5);
		expect(viewAfterDeletingFolder(4, 2, tree)).toBe(4);
	});
});

describe('trimmedFolderName', () => {
	it('trims a usable media folder name', () => {
		expect(trimmedFolderName('  Photos  ')).toBe('Photos');
	});

	it('returns an empty string when the name is not usable', () => {
		expect(trimmedFolderName('   ')).toBe('');
		expect(trimmedFolderName('')).toBe('');
		expect(trimmedFolderName(null)).toBe('');
		expect(trimmedFolderName(undefined)).toBe('');
		expect(trimmedFolderName(12)).toBe('');
	});
});

describe('restErrorMessage', () => {
	it('prefers the WordPress apiFetch error message', () => {
		expect(
			restErrorMessage(
				{
					code: 'rest_forbidden',
					message: 'Sorry, you are not allowed to do that.',
					data: { status: 403 },
				},
				'Could not save the media folder.'
			)
		).toBe('Sorry, you are not allowed to do that.');
	});

	it('uses a string error as the message', () => {
		expect(restErrorMessage('Network failed', 'Could not save.')).toBe(
			'Network failed'
		);
	});

	it('falls back when the error has no usable message', () => {
		expect(restErrorMessage({}, 'Could not save.')).toBe('Could not save.');
		expect(restErrorMessage(null, 'Could not save.')).toBe(
			'Could not save.'
		);
		expect(restErrorMessage({ message: 123 }, 'Could not save.')).toBe(
			'Could not save.'
		);
	});
});
