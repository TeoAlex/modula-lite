/**
 * @jest-environment node
 */

import {
	childrenFromPayload,
	ingestRequest,
	ingestedBadgeVisible,
	isRemotePrefixView,
	isSourceGroupView,
	offloadTransferRequest,
	sourceGroupChildrenRequest,
	sourceGroupChildView,
	sourceGroupPrefixView,
	storageResidenceTransferTarget,
	usesOffloadTransfer,
	visibleSourceGroups,
} from './sourceGroups';
import {
	ROW_ACTION_SLOT_MEDIA_FOLDER,
	ROW_ACTION_SLOT_REMOTE_PREFIX,
	rowActionEventDetail,
	rowActionsForSlot,
} from './rowActions';

describe('visibleSourceGroups', () => {
	const dummy = [{ id: 'dummy', label: 'Dummy Drive' }];

	it('hides source groups when storage entitlement is off', () => {
		expect(
			visibleSourceGroups({ storage: false, sourceGroups: dummy })
		).toEqual([]);
		expect(
			visibleSourceGroups({ storage: undefined, sourceGroups: dummy })
		).toEqual([]);
	});

	it('lists registered source groups when storage entitlement is on', () => {
		expect(
			visibleSourceGroups({ storage: true, sourceGroups: dummy })
		).toEqual(dummy);
	});

	it('treats wp_localize_script string "1" as storage entitlement on', () => {
		expect(
			visibleSourceGroups({ storage: '1', sourceGroups: dummy })
		).toEqual(dummy);
	});
});

describe('isSourceGroupView', () => {
	const groups = [{ id: 'dummy', label: 'Dummy Drive' }];

	it('recognizes a registered source group id', () => {
		expect(isSourceGroupView('dummy', groups)).toBe(true);
	});

	it('rejects All, Uncategorized, and media folder ids', () => {
		expect(isSourceGroupView('all', groups)).toBe(false);
		expect(isSourceGroupView('uncategorized', groups)).toBe(false);
		expect(isSourceGroupView(12, groups)).toBe(false);
	});
});

describe('sourceGroupChildrenRequest', () => {
	it('is prefix-scoped on wpchill-folders/v1', () => {
		expect(sourceGroupChildrenRequest('dummy', '')).toEqual({
			path: '/wpchill-folders/v1/source-groups/dummy/children',
			method: 'GET',
		});
		expect(sourceGroupChildrenRequest('dummy', 'photos/')).toEqual({
			path: '/wpchill-folders/v1/source-groups/dummy/children?parent_key=photos%2F',
			method: 'GET',
		});
	});
});

describe('usesOffloadTransfer', () => {
	const groups = [{ id: 'conn-1', label: 'photos' }];

	it('is used when a storage source group or remote prefix is selected', () => {
		expect(usesOffloadTransfer('conn-1', groups)).toBe(true);
		expect(usesOffloadTransfer('conn-1::photos/', groups)).toBe(true);
	});

	it('is not used for All, Uncategorized, or a local media folder', () => {
		expect(usesOffloadTransfer('all', groups)).toBe(false);
		expect(usesOffloadTransfer('uncategorized', groups)).toBe(false);
		expect(usesOffloadTransfer(12, groups)).toBe(false);
	});

	it('is used for a storage-residence media folder view', () => {
		expect(
			usesOffloadTransfer(12, groups, {
				'conn-1': {
					'': [
						{
							key: 'weddings/',
							kind: 'folder',
							folderId: 12,
						},
					],
				},
			})
		).toBe(true);
	});
});

describe('storageResidenceTransferTarget', () => {
	it('resolves connection + remote prefix for a storage-residence folder id', () => {
		expect(
			storageResidenceTransferTarget(12, {
				'conn-1': {
					'': [
						{
							key: 'weddings/',
							kind: 'folder',
							folderId: 12,
						},
					],
				},
			})
		).toEqual({
			groupId: 'conn-1',
			parentKey: 'weddings/',
			folderId: 12,
		});
	});
});

describe('offloadTransferRequest', () => {
	it('posts the file to the source-group transfer route', () => {
		expect(offloadTransferRequest('conn-1', '')).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/transfer',
			method: 'POST',
			data: {},
		});
		expect(offloadTransferRequest('conn-1', 'photos/')).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/transfer',
			method: 'POST',
			data: { parent_key: 'photos/' },
		});
	});
});

describe('ingestRequest', () => {
	it('posts to the source-group ingest route without a media folder', () => {
		expect(ingestRequest('conn-1', 'cat.jpg')).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/ingest',
			method: 'POST',
			data: { key: 'cat.jpg' },
		});
	});

	it('includes folder_id when dragging onto a media folder', () => {
		expect(ingestRequest('conn-1', 'album/dog.png', 12)).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/ingest',
			method: 'POST',
			data: { key: 'album/dog.png', folder_id: 12 },
		});
	});
});

describe('childrenFromPayload', () => {
	it('keeps never-ingested prefixes and objects', () => {
		expect(
			childrenFromPayload({
				children: [
					{
						key: 'photos/',
						name: 'photos',
						kind: 'prefix',
						ingested: false,
					},
					{
						key: 'readme.txt',
						name: 'readme.txt',
						kind: 'object',
						ingested: false,
					},
				],
			})
		).toEqual([
			{
				key: 'photos/',
				name: 'photos',
				kind: 'prefix',
				ingested: false,
			},
			{
				key: 'readme.txt',
				name: 'readme.txt',
				kind: 'object',
				ingested: false,
			},
		]);
	});

	it('treats missing ingested as empty badge', () => {
		expect(
			childrenFromPayload({
				children: [{ key: 'a.jpg', name: 'a.jpg', kind: 'object' }],
			})
		).toEqual([
			{
				key: 'a.jpg',
				name: 'a.jpg',
				kind: 'object',
				ingested: false,
			},
		]);
	});

	it('keeps a storage-residence media folder in place of a matching prefix', () => {
		expect(
			childrenFromPayload({
				children: [
					{
						key: 'weddings/',
						name: 'Weddings',
						kind: 'folder',
						folder_id: 12,
						ingested: false,
					},
					{
						key: 'photos/',
						name: 'photos',
						kind: 'prefix',
						ingested: false,
					},
				],
			})
		).toEqual([
			{
				key: 'weddings/',
				name: 'Weddings',
				kind: 'folder',
				folderId: 12,
				ingested: false,
			},
			{
				key: 'photos/',
				name: 'photos',
				kind: 'prefix',
				ingested: false,
			},
		]);
	});
});

describe('sourceGroupChildView', () => {
	it('selects a storage-residence media folder by id', () => {
		expect(
			sourceGroupChildView('conn-1', {
				key: 'weddings/',
				kind: 'folder',
				folderId: 12,
			})
		).toBe(12);
	});

	it('selects an unmanaged prefix by source-group view token', () => {
		expect(
			sourceGroupChildView('conn-1', {
				key: 'photos/',
				kind: 'prefix',
			})
		).toBe('conn-1::photos/');
	});
});

describe('sourceGroupPrefixView', () => {
	it('encodes a remote prefix under a source group', () => {
		expect(sourceGroupPrefixView('dummy', '')).toBe('dummy');
		expect(sourceGroupPrefixView('dummy', 'photos/')).toBe(
			'dummy::photos/'
		);
	});
});

describe('isRemotePrefixView', () => {
	const groups = [{ id: 'dummy', label: 'Dummy Drive' }];

	it('recognizes a remote prefix under a source group', () => {
		expect(isRemotePrefixView('dummy::photos/', groups)).toBe(true);
	});

	it('rejects the source group root and media folder views', () => {
		expect(isRemotePrefixView('dummy', groups)).toBe(false);
		expect(isRemotePrefixView('all', groups)).toBe(false);
		expect(isRemotePrefixView(12, groups)).toBe(false);
	});
});

describe('ingestedBadgeVisible', () => {
	it('is empty until ingest exists', () => {
		expect(ingestedBadgeVisible(false)).toBe(false);
		expect(ingestedBadgeVisible(undefined)).toBe(false);
		expect(ingestedBadgeVisible(true)).toBe(true);
	});
});

describe('rowActionsForSlot', () => {
	const rowActions = {
		media_folder: [{ id: 'dummy-bind', label: 'Dummy bind' }],
		remote_prefix: [{ id: 'dummy-prefix', label: 'Dummy prefix bind' }],
	};

	it('returns host actions for the media folder slot', () => {
		expect(
			rowActionsForSlot(rowActions, ROW_ACTION_SLOT_MEDIA_FOLDER)
		).toEqual([{ id: 'dummy-bind', label: 'Dummy bind' }]);
	});

	it('returns host actions for the remote prefix slot', () => {
		expect(
			rowActionsForSlot(rowActions, ROW_ACTION_SLOT_REMOTE_PREFIX)
		).toEqual([{ id: 'dummy-prefix', label: 'Dummy prefix bind' }]);
	});

	it('returns an empty list when the slot is missing', () => {
		expect(rowActionsForSlot({}, ROW_ACTION_SLOT_MEDIA_FOLDER)).toEqual([]);
		expect(rowActionsForSlot(null, ROW_ACTION_SLOT_MEDIA_FOLDER)).toEqual(
			[]
		);
	});
});

describe('rowActionEventDetail', () => {
	it('describes a host row action without naming a gallery post type', () => {
		expect(
			rowActionEventDetail({
				actionId: 'dummy-bind',
				slot: ROW_ACTION_SLOT_MEDIA_FOLDER,
				targetId: 12,
			})
		).toEqual({
			actionId: 'dummy-bind',
			slot: 'media_folder',
			targetId: 12,
		});
	});
});
