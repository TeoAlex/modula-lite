import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import {
	addAsMediaFolderRequest,
	collectFolderAndDescendantIds,
	connectionIdForCreate,
	connectionNewFolderHelpText,
	connectionNewFolderHelpVisible,
	createDialogFromConnectionKebab,
	createFolderRequest,
	deleteFolderRequest,
	mediaFolderCount,
	nameFromRemotePrefix,
	parentIdForCreate,
	renameFolderRequest,
	restErrorMessage,
	shouldShowAddAsMediaFolder,
	shouldShowConnectionPicker,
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

	it('includes connection_id when creating on a storage connection', () => {
		expect(
			createFolderRequest({
				name: 'Weddings',
				connectionId: 'conn-1',
			}).data
		).toEqual({
			name: 'Weddings',
			connection_id: 'conn-1',
		});
	});

	it('omits parent_id when a connection is set so the folder is a connection root', () => {
		expect(
			createFolderRequest({
				name: 'Weddings',
				parentId: 12,
				connectionId: 'conn-1',
			}).data
		).toEqual({
			name: 'Weddings',
			connection_id: 'conn-1',
		});
	});

	it('nests under a storage-residence parent with parent_id and no connection field', () => {
		expect(
			createFolderRequest({
				name: 'Summer',
				parentId: 12,
			}).data
		).toEqual({
			name: 'Summer',
			parent_id: 12,
		});
	});

	it('claims an unmanaged prefix with connection_id and remote_prefix', () => {
		expect(
			createFolderRequest({
				name: 'Weddings',
				connectionId: 'conn-1',
				remotePrefix: 'Weddings/',
			}).data
		).toEqual({
			name: 'Weddings',
			connection_id: 'conn-1',
			remote_prefix: 'Weddings/',
		});
	});

	it('omits empty or non-string connection_id', () => {
		expect(
			createFolderRequest({ name: 'Root', connectionId: '' }).data
		).toEqual({ name: 'Root' });
		expect(
			createFolderRequest({ name: 'Root', connectionId: null }).data
		).toEqual({ name: 'Root' });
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

	it('nests under a storage-residence media folder', () => {
		expect(parentIdForCreate(12)).toBe(12);
		expect(parentIdForCreate('12')).toBe(12);
	});
});

describe('connectionIdForCreate', () => {
	const groups = [{ id: 'conn-1', label: 'photos' }];

	it('returns null when storage entitlement is off', () => {
		expect(
			connectionIdForCreate({
				selectedView: 'conn-1',
				sourceGroups: groups,
				storage: false,
			})
		).toBe(null);
	});

	it('preselects the current connection when the view is that source group', () => {
		expect(
			connectionIdForCreate({
				selectedView: 'conn-1',
				sourceGroups: groups,
				storage: true,
			})
		).toBe('conn-1');
		expect(
			connectionIdForCreate({
				selectedView: 'conn-1::photos/',
				sourceGroups: groups,
				storage: true,
			})
		).toBe('conn-1');
	});

	it('omits connection when nesting under a storage-residence media folder', () => {
		expect(
			connectionIdForCreate({
				selectedView: 12,
				sourceGroups: groups,
				storage: true,
				sourceChildren: {
					'conn-1': {
						'': [
							{ kind: 'folder', folderId: 12, key: 'weddings/' },
						],
					},
				},
			})
		).toBe(null);
	});

	it('returns null for All, Uncategorized, and local media folders', () => {
		expect(
			connectionIdForCreate({
				selectedView: FOLDER_VIEW_ALL,
				sourceGroups: groups,
				storage: true,
			})
		).toBe(null);
		expect(
			connectionIdForCreate({
				selectedView: FOLDER_VIEW_UNCATEGORIZED,
				sourceGroups: groups,
				storage: true,
			})
		).toBe(null);
		expect(
			connectionIdForCreate({
				selectedView: 12,
				sourceGroups: groups,
				storage: true,
			})
		).toBe(null);
	});
});

describe('shouldShowConnectionPicker', () => {
	const groups = [{ id: 'conn-1', label: 'photos' }];

	it('hides the picker when storage entitlement is off', () => {
		expect(
			shouldShowConnectionPicker({ storage: false, sourceGroups: groups })
		).toBe(false);
	});

	it('hides the picker when there are no source groups', () => {
		expect(
			shouldShowConnectionPicker({ storage: true, sourceGroups: [] })
		).toBe(false);
	});

	it('shows the picker when storage is on and connections exist', () => {
		expect(
			shouldShowConnectionPicker({
				storage: true,
				sourceGroups: groups,
			})
		).toBe(true);
	});

	it('shows the picker when wp_localize_script passed storage as "1"', () => {
		expect(
			shouldShowConnectionPicker({
				storage: '1',
				sourceGroups: groups,
			})
		).toBe(true);
	});

	it('hides the picker when nesting under a storage-residence media folder', () => {
		expect(
			shouldShowConnectionPicker({
				storage: true,
				sourceGroups: groups,
				selectedView: 12,
				sourceChildren: {
					'conn-1': {
						'': [
							{ kind: 'folder', folderId: 12, key: 'weddings/' },
						],
					},
				},
			})
		).toBe(false);
	});
});

describe('createDialogFromConnectionKebab', () => {
	it('forces that connection with picker hidden and help visible', () => {
		expect(createDialogFromConnectionKebab('conn-a')).toEqual({
			connectionId: 'conn-a',
			showConnectionPicker: false,
			parentId: null,
			helpVisible: true,
		});
	});

	it('still forces connection A while the selected view is All', () => {
		const dialog = createDialogFromConnectionKebab('conn-a');
		expect(dialog.connectionId).toBe('conn-a');
		expect(dialog.showConnectionPicker).toBe(false);
		expect(dialog.parentId).toBe(null);
	});

	it('keeps the picker hidden even when other connections exist', () => {
		const dialog = createDialogFromConnectionKebab('conn-a');
		expect(dialog.showConnectionPicker).toBe(false);
		expect(
			shouldShowConnectionPicker({
				storage: true,
				sourceGroups: [
					{ id: 'conn-a', label: 'A' },
					{ id: 'conn-b', label: 'B' },
				],
			})
		).toBe(true);
	});
});

describe('connectionNewFolderHelpText', () => {
	it('explains the folder lives on the connection and stays empty until upload', () => {
		expect(connectionNewFolderHelpText()).toBe(
			'This folder will live on this storage connection. It stays empty in WordPress until you upload into it.'
		);
	});
});

describe('connectionNewFolderHelpVisible', () => {
	it('shows help only for a connection-locked create dialog', () => {
		expect(
			connectionNewFolderHelpVisible(
				createDialogFromConnectionKebab('conn-1')
			)
		).toBe(true);
		expect(
			connectionNewFolderHelpVisible({
				connectionId: 'conn-1',
				showConnectionPicker: true,
				helpVisible: false,
			})
		).toBe(false);
		expect(
			connectionNewFolderHelpVisible({
				connectionId: '',
				showConnectionPicker: false,
				helpVisible: true,
			})
		).toBe(false);
	});
});

describe('nameFromRemotePrefix', () => {
	it('uses the last segment of an unmanaged prefix', () => {
		expect(nameFromRemotePrefix('Weddings/')).toBe('Weddings');
		expect(nameFromRemotePrefix('photos/2024/')).toBe('2024');
	});

	it('returns empty when the prefix is unusable', () => {
		expect(nameFromRemotePrefix('')).toBe('');
		expect(nameFromRemotePrefix('/')).toBe('');
		expect(nameFromRemotePrefix(null)).toBe('');
	});
});

describe('shouldShowAddAsMediaFolder', () => {
	it('shows only when storage entitlement is on', () => {
		expect(shouldShowAddAsMediaFolder({ storage: true })).toBe(true);
		expect(shouldShowAddAsMediaFolder({ storage: false })).toBe(false);
		expect(shouldShowAddAsMediaFolder({})).toBe(false);
	});
});

describe('addAsMediaFolderRequest', () => {
	it('posts connection_id and remote_prefix without ingest fields', () => {
		expect(
			addAsMediaFolderRequest({
				connectionId: 'conn-1',
				remotePrefix: 'Weddings/',
			})
		).toEqual({
			path: '/wpchill-folders/v1/folders',
			method: 'POST',
			data: {
				name: 'Weddings',
				connection_id: 'conn-1',
				remote_prefix: 'Weddings/',
			},
		});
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
				favorites_count: 2,
			})
		).toEqual({
			tree,
			allCount: 4,
			uncategorizedCount: 1,
			favoritesCount: 2,
		});
	});

	it('keeps a bare tree array as sidebar tree state with zero view counts', () => {
		expect(unwrapTreeResponse(tree)).toEqual({
			tree,
			allCount: 0,
			uncategorizedCount: 0,
			favoritesCount: 0,
		});
	});

	it('returns an empty tree when the body is not a tree payload', () => {
		expect(unwrapTreeResponse(null)).toEqual({
			tree: [],
			allCount: 0,
			uncategorizedCount: 0,
			favoritesCount: 0,
		});
		expect(unwrapTreeResponse({ all_count: 3 })).toEqual({
			tree: [],
			allCount: 0,
			uncategorizedCount: 0,
			favoritesCount: 0,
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
		expect(viewAfterDeletingFolder(FOLDER_VIEW_ALL, 1, tree)).toBe(
			FOLDER_VIEW_ALL
		);
		expect(
			viewAfterDeletingFolder(FOLDER_VIEW_UNCATEGORIZED, 1, tree)
		).toBe(FOLDER_VIEW_UNCATEGORIZED);
	});

	it('returns All when the selected view is the deleted media folder', () => {
		expect(viewAfterDeletingFolder(2, 2, tree)).toBe(FOLDER_VIEW_ALL);
	});

	it('returns All when the deleted media folder is not in the local tree', () => {
		expect(viewAfterDeletingFolder(12, 12, tree)).toBe(FOLDER_VIEW_ALL);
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
