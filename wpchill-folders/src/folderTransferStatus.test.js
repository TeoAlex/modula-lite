/**
 * @jest-environment node
 */

import {
	cancelFolderTransferRequest,
	folderTransferBadgeVisible,
	folderTransferFromPayload,
	pollFolderTransferStatusRequest,
	shouldRefreshLibraryForFolderTransfer,
} from './folderTransferStatus';

describe('folderTransferFromPayload', () => {
	it('normalizes a running folder offload status', () => {
		expect(
			folderTransferFromPayload({
				id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
				type: 'folder_offload',
				folder_id: 12,
				processed: 1,
				failed: 0,
				skipped: 0,
				total: 3,
				status: 'running',
				locked: true,
			})
		).toEqual({
			id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
			type: 'folder_offload',
			folderId: 12,
			processed: 1,
			failed: 0,
			skipped: 0,
			total: 3,
			status: 'running',
			locked: true,
		});
	});

	it('returns null for an empty idle payload', () => {
		expect(folderTransferFromPayload({})).toBeNull();
		expect(folderTransferFromPayload(null)).toBeNull();
	});
});

describe('folderTransferBadgeVisible', () => {
	it('shows on the locked folder while running', () => {
		expect(
			folderTransferBadgeVisible(
				{ status: 'running', folderId: 12 },
				12
			)
		).toBe(true);
		expect(
			folderTransferBadgeVisible(
				{ status: 'running', folderId: 12 },
				99
			)
		).toBe(false);
		expect(
			folderTransferBadgeVisible({ status: 'done', folderId: 12 }, 12)
		).toBe(false);
	});
});

describe('shouldRefreshLibraryForFolderTransfer', () => {
	it('refreshes when more members have been copied', () => {
		expect(
			shouldRefreshLibraryForFolderTransfer(
				{
					status: 'running',
					processed: 1,
					skipped: 0,
					failed: 0,
				},
				{
					status: 'running',
					processed: 2,
					skipped: 0,
					failed: 0,
				}
			)
		).toBe(true);
	});

	it('refreshes when the transfer finishes so stale local URLs are dropped', () => {
		expect(
			shouldRefreshLibraryForFolderTransfer(
				{
					status: 'running',
					processed: 3,
					skipped: 0,
					failed: 0,
				},
				null
			)
		).toBe(true);
	});

	it('refreshes when opening onto an in-flight transfer', () => {
		expect(
			shouldRefreshLibraryForFolderTransfer(null, {
				status: 'running',
				processed: 1,
				skipped: 0,
				failed: 0,
			})
		).toBe(true);
	});

	it('does not refresh while counters are unchanged', () => {
		expect(
			shouldRefreshLibraryForFolderTransfer(
				{
					status: 'running',
					processed: 1,
					skipped: 0,
					failed: 0,
				},
				{
					status: 'running',
					processed: 1,
					skipped: 0,
					failed: 0,
				}
			)
		).toBe(false);
	});

	it('does not refresh when idle stays idle', () => {
		expect(shouldRefreshLibraryForFolderTransfer(null, null)).toBe(false);
	});
});

describe('poll and cancel requests', () => {
	it('hit the folder-transfers REST routes', () => {
		expect(pollFolderTransferStatusRequest()).toEqual({
			path: '/wpchill-folders/v1/folder-transfers',
			method: 'GET',
		});
		expect(cancelFolderTransferRequest()).toEqual({
			path: '/wpchill-folders/v1/folder-transfers/cancel',
			method: 'POST',
		});
	});
});
