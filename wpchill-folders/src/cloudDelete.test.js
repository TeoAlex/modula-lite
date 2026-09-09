/**
 * @jest-environment node
 */

import {
	cloudDeleteButtonLabel,
	cloudDeleteConfirmMessage,
	cloudDeleteHelp,
	cloudDeleteNeedsConfirm,
	defaultIngestedDestructiveAction,
	deleteFromBucketRequest,
	ingestedMediaActionsAllowed,
	remoteObjectDeleteFromBucketVisible,
	runIngestedDestructiveAction,
	uningestButtonLabel,
	uningestConfirmMessage,
	uningestHelp,
	uningestRequest,
} from './cloudDelete';

const groups = [{ id: 'conn-1', label: 'photos' }];

describe('uningestRequest', () => {
	it('posts to the attachment uningest route', () => {
		expect(uningestRequest(42)).toEqual({
			path: '/wpchill-folders/v1/attachments/42/uningest',
			method: 'POST',
		});
	});
});

describe('deleteFromBucketRequest', () => {
	it('posts to the attachment delete-from-bucket route', () => {
		expect(deleteFromBucketRequest(42)).toEqual({
			path: '/wpchill-folders/v1/attachments/42/delete-from-bucket',
			method: 'POST',
		});
	});
});

describe('ingestedMediaActionsAllowed', () => {
	it('offers both actions in All, Uncategorized, and a media folder', () => {
		expect(
			ingestedMediaActionsAllowed({
				view: 'all',
				groups,
				libraryMode: 'grid',
				storage: true,
			})
		).toBe(true);
		expect(
			ingestedMediaActionsAllowed({
				view: 'uncategorized',
				groups,
				libraryMode: 'list',
				storage: true,
			})
		).toBe(true);
		expect(
			ingestedMediaActionsAllowed({
				view: 12,
				groups,
				libraryMode: 'grid',
				storage: true,
			})
		).toBe(true);
	});

	it('does not offer cloud delete on a storage organizer view', () => {
		expect(
			ingestedMediaActionsAllowed({
				view: 'conn-1',
				groups,
				libraryMode: 'grid',
				storage: true,
			})
		).toBe(false);
		expect(
			ingestedMediaActionsAllowed({
				view: 'conn-1::photos/',
				groups,
				libraryMode: 'grid',
				storage: true,
			})
		).toBe(false);
	});

	it('does not offer cloud delete in the media modal (gallery editor)', () => {
		expect(
			ingestedMediaActionsAllowed({
				view: 'all',
				groups,
				libraryMode: 'modal',
				storage: true,
			})
		).toBe(false);
		expect(
			ingestedMediaActionsAllowed({
				view: 12,
				groups,
				libraryMode: 'modal',
				storage: true,
			})
		).toBe(false);
	});

	it('hides both actions when storage entitlement is off', () => {
		expect(
			ingestedMediaActionsAllowed({
				view: 'all',
				groups,
				libraryMode: 'grid',
				storage: false,
			})
		).toBe(false);
	});
});

describe('defaultIngestedDestructiveAction', () => {
	it('defaults to remove from WordPress, not delete from bucket', () => {
		expect(defaultIngestedDestructiveAction()).toBe('uningest');
	});
});

describe('cloudDeleteNeedsConfirm', () => {
	it('requires ConfirmDialog for uningest and delete from bucket', () => {
		expect(cloudDeleteNeedsConfirm('delete-from-bucket')).toBe(true);
		expect(cloudDeleteNeedsConfirm('uningest')).toBe(true);
	});
});

describe('ingested attachment labels and copy', () => {
	it('uses Remove from Media Library and Delete from bucket and WordPress', () => {
		expect(uningestButtonLabel()).toBe('Remove from Media Library');
		expect(cloudDeleteButtonLabel()).toBe(
			'Delete from bucket and WordPress'
		);
	});

	it('uses the grill package for uningest and cloud delete microcopy', () => {
		expect(uningestHelp()).toBe(
			'Remove the WordPress attachments. Files stay in the bucket.'
		);
		expect(cloudDeleteHelp()).toBe(
			'Delete the files from the bucket and from WordPress. This cannot be undone.'
		);
	});

	it('uses the grill package for uningest and cloud delete confirms', () => {
		expect(uningestConfirmMessage()).toBe(
			'Remove the selected attachments from the Media Library? Files stay in the bucket. You can ingest them again later.'
		);
		expect(cloudDeleteConfirmMessage()).toBe(
			'Delete the selected attachments from WordPress and from the bucket? This cannot be undone.'
		);
	});
});

describe('remoteObjectDeleteFromBucketVisible', () => {
	it('hides Delete from bucket on never-ingested S3 keys', () => {
		expect(
			remoteObjectDeleteFromBucketVisible({
				ingested: false,
				kind: 'object',
			})
		).toBe(false);
	});

	it('keeps Delete from bucket off ingested S3 objects (media-folder views only)', () => {
		expect(
			remoteObjectDeleteFromBucketVisible({
				ingested: true,
				kind: 'object',
			})
		).toBe(false);
	});
});

describe('runIngestedDestructiveAction', () => {
	it('uningests each selected attachment and skips never-ingested ids', async () => {
		const calls = [];
		const fetcher = async (request) => {
			calls.push(request);
			if (request.path.includes('/99/')) {
				const error = new Error('This attachment is not ingested.');
				error.code = 'wpchill_folders_not_ingested';
				throw error;
			}
			return { deleted: true, object_deleted: false };
		};

		await expect(
			runIngestedDestructiveAction(fetcher, 'uningest', [42, 99])
		).resolves.toEqual({
			done: 1,
			skipped: 1,
			failed: 0,
		});
		expect(calls[0]).toEqual(uningestRequest(42));
		expect(calls[1]).toEqual(uningestRequest(99));
	});

	it('posts delete-from-bucket for the selected attachment', async () => {
		const calls = [];
		const fetcher = async (request) => {
			calls.push(request);
			return { deleted: true, object_deleted: true };
		};

		await expect(
			runIngestedDestructiveAction(fetcher, 'delete-from-bucket', [7])
		).resolves.toEqual({
			done: 1,
			skipped: 0,
			failed: 0,
		});
		expect(calls[0]).toEqual(deleteFromBucketRequest(7));
	});
});
