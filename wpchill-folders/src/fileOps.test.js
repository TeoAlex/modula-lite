/**
 * @jest-environment node
 */

import {
	clipboardRequest,
	duplicateAttachmentRequest,
	pasteFolderIdFromView,
	renameAttachmentRequest,
	usageDeleteWarning,
	usageRequest,
} from './fileOps';

describe('fileOps', () => {
	it('builds usage and rename requests on wpchill-folders/v1', () => {
		expect(usageRequest(12)).toEqual({
			path: '/wpchill-folders/v1/usage/12',
		});
		expect(
			renameAttachmentRequest({ attachmentId: 4, filename: 'a.jpg' })
		).toEqual({
			path: '/wpchill-folders/v1/attachments/rename',
			method: 'POST',
			data: { attachment_id: 4, filename: 'a.jpg' },
		});
	});

	it('builds duplicate and clipboard requests', () => {
		expect(
			duplicateAttachmentRequest({ attachmentId: 9, folderId: 3 })
		).toEqual({
			path: '/wpchill-folders/v1/attachments/duplicate',
			method: 'POST',
			data: { attachment_id: 9, folder_id: 3 },
		});
		expect(clipboardRequest('cut', { attachmentIds: [1, 2] }).data).toEqual(
			{
				action: 'cut',
				attachment_ids: [1, 2],
			}
		);
		expect(clipboardRequest('paste', { folderId: 5 }).data).toEqual({
			action: 'paste',
			folder_id: 5,
		});
	});

	it('resolves paste folder and usage warning helpers', () => {
		expect(pasteFolderIdFromView(12)).toBe(12);
		expect(pasteFolderIdFromView('all')).toBe(0);
		expect(pasteFolderIdFromView('favorites')).toBe(0);
		expect(usageDeleteWarning(3)).toBe('3');
		expect(usageDeleteWarning(0)).toBe('');
	});
});
