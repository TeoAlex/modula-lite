/**
 * @jest-environment node
 */

import {
	entireLibraryOffloadSurface,
	folderOffloadEnqueueRequest,
	folderOnloadEnqueueRequest,
	folderTransferCancelRequest,
	folderTransferStatusRequest,
	libraryOffloadRequest,
	libraryTransferEnqueueRequest,
	organizerSelectionOffloadAllowed,
	organizerViewOffloadAllowed,
	organizerViewOffloadNeedsConfirm,
	organizerViewUsesFolderOffload,
	organizerViewUsesLibraryTransfer,
	runLibraryOffloadBatches,
} from './libraryOffload';

const groups = [{ id: 'conn-1', label: 'photos' }];

describe('libraryOffloadRequest', () => {
	it('posts selection ids to the source-group offload route', () => {
		expect(
			libraryOffloadRequest('conn-1', {
				scope: 'selection',
				attachmentIds: [201, 202],
			})
		).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/offload',
			method: 'POST',
			data: {
				scope: 'selection',
				attachment_ids: [201, 202],
			},
		});
	});

	it('posts the current media-folder or All view', () => {
		expect(
			libraryOffloadRequest('conn-1', {
				scope: 'view',
				folder: 'all',
			})
		).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/offload',
			method: 'POST',
			data: {
				scope: 'view',
				folder: 'all',
			},
		});
		expect(
			libraryOffloadRequest('conn-1', {
				scope: 'view',
				folder: 12,
			})
		).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/offload',
			method: 'POST',
			data: {
				scope: 'view',
				folder: 12,
			},
		});
	});

	it('posts entire-library scope without a folder or selection', () => {
		expect(
			libraryOffloadRequest('conn-1', {
				scope: 'library',
			})
		).toEqual({
			path: '/wpchill-folders/v1/source-groups/conn-1/offload',
			method: 'POST',
			data: {
				scope: 'library',
			},
		});
	});
});

describe('folderOffloadEnqueueRequest', () => {
	it('enqueues folder offload instead of the scope=view walker', () => {
		expect(folderOffloadEnqueueRequest(12, 'conn-1')).toEqual({
			path: '/wpchill-folders/v1/folder-transfers',
			method: 'POST',
			data: {
				type: 'folder_offload',
				folder_id: 12,
				connection_id: 'conn-1',
			},
		});
		expect(folderTransferStatusRequest()).toEqual({
			path: '/wpchill-folders/v1/folder-transfers',
			method: 'GET',
		});
		expect(folderTransferCancelRequest()).toEqual({
			path: '/wpchill-folders/v1/folder-transfers/cancel',
			method: 'POST',
		});
	});

	it('routes Offload this view on a media folder to folder offload', () => {
		expect(organizerViewUsesFolderOffload(12)).toBe(true);
		expect(organizerViewUsesFolderOffload('all')).toBe(false);
	});
});

describe('libraryTransferEnqueueRequest', () => {
	it('enqueues entire-library as a folder transfer, not the REST walker', () => {
		expect(libraryTransferEnqueueRequest('conn-1')).toEqual({
			path: '/wpchill-folders/v1/folder-transfers',
			method: 'POST',
			data: {
				type: 'library',
				connection_id: 'conn-1',
			},
		});
	});

	it('routes Offload this view on All to the library folder transfer', () => {
		expect(organizerViewUsesLibraryTransfer('all')).toBe(true);
		expect(organizerViewUsesLibraryTransfer(12)).toBe(false);
	});
});

describe('folderOnloadEnqueueRequest', () => {
	it('enqueues folder onload for a storage-residence media folder', () => {
		expect(folderOnloadEnqueueRequest(12)).toEqual({
			path: '/wpchill-folders/v1/folder-transfers',
			method: 'POST',
			data: {
				type: 'folder_onload',
				folder_id: 12,
			},
		});
	});
});

describe('runLibraryOffloadBatches', () => {
	it('walks remaining batches using after until done', async () => {
		const calls = [];
		const fetcher = async (request) => {
			calls.push(request);
			if (calls.length === 1) {
				return {
					offloaded: [1],
					skipped: [],
					errors: [{ attachment_id: 2 }],
					after: 2,
					done: false,
				};
			}
			return {
				offloaded: [3],
				skipped: [4],
				errors: [],
				after: 4,
				done: true,
			};
		};

		await expect(
			runLibraryOffloadBatches(fetcher, 'conn-1', {
				scope: 'selection',
				attachmentIds: [1, 2, 3, 4],
			})
		).resolves.toEqual({
			offloaded: 2,
			skipped: 1,
			failed: 1,
		});
		expect(calls[0].data.scope).toBe('selection');
		expect(calls[1].data.after).toBe(2);
	});
});

describe('organizerViewOffloadAllowed', () => {
	it('allows All and the current media folder, not Uncategorized or storage views', () => {
		expect(organizerViewOffloadAllowed('all', groups)).toBe(true);
		expect(organizerViewOffloadAllowed(12, groups)).toBe(true);
		expect(organizerViewOffloadAllowed('uncategorized', groups)).toBe(
			false
		);
		expect(organizerViewOffloadAllowed('conn-1', groups)).toBe(false);
		expect(organizerViewOffloadAllowed('conn-1::photos/', groups)).toBe(
			false
		);
	});

	it('requires confirm for All view, not for a media folder', () => {
		expect(organizerViewOffloadNeedsConfirm('all')).toBe(true);
		expect(organizerViewOffloadNeedsConfirm(12)).toBe(false);
	});
});

describe('organizerSelectionOffloadAllowed', () => {
	it('allows selection in All, Uncategorized, and a media folder', () => {
		expect(organizerSelectionOffloadAllowed('all', groups)).toBe(true);
		expect(organizerSelectionOffloadAllowed('uncategorized', groups)).toBe(
			true
		);
		expect(organizerSelectionOffloadAllowed(12, groups)).toBe(true);
	});

	it('does not offer selection offload on a storage organizer view', () => {
		expect(organizerSelectionOffloadAllowed('conn-1', groups)).toBe(false);
		expect(
			organizerSelectionOffloadAllowed('conn-1::photos/', groups)
		).toBe(false);
	});
});

describe('entireLibraryOffloadSurface', () => {
	it('belongs on Folders settings, not the organizer sidebar', () => {
		expect(entireLibraryOffloadSurface()).toBe('settings');
	});
});
