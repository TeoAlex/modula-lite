/**
 * Seam: folder and ZIP import (explicit-save ticket 12). Importing creates the
 * attachments at once, like an upload, and returns their ids; adding them to
 * the gallery is the editor's unsaved change, so no `add-images` is sent.
 * The pipelines an older Pro calls still store the rows.
 *
 * @jest-environment node
 */
import apiFetch from '@wordpress/api-fetch';
import {
	importFoldersToMediaLibrary,
	importZipToMediaLibrary,
	runFoldersToGalleryPipeline,
} from './galleryUploadApi';

jest.mock('@wordpress/api-fetch', () => jest.fn());

const GALLERY_ID = 7;

/**
 * Answer the upload routes like the server: two folders, three files, one
 * attachment per file (the second file fails when `failSecond`).
 *
 * @param {{ failSecond?: boolean }} [options]
 * @return {string[]} The route suffixes requested, in order.
 */
function answerUploadRoutes({ failSecond = false } = {}) {
	const calls = [];
	apiFetch.mockImplementation(({ path, data }) => {
		const suffix = path.split('/upload/')[1];
		calls.push(suffix);
		switch (suffix) {
			case 'unzip':
				return Promise.resolve({ folders: ['/up/zip-a'] });
			case 'check-paths':
				return Promise.resolve({ folders: data.paths });
			case 'check-files':
				return Promise.resolve({
					files: ['/up/a.jpg', '/up/b.jpg', '/up/c.jpg'],
				});
			case 'import-media-file': {
				const id = {
					'/up/a.jpg': 31,
					'/up/b.jpg': 32,
					'/up/c.jpg': 33,
				}[data.file];
				if (failSecond && id === 32) {
					return Promise.reject(
						new Error('The file could not be uploaded.')
					);
				}
				return Promise.resolve({ attachment_id: id });
			}
			default:
				return Promise.resolve({});
		}
	});
	return calls;
}

afterEach(() => {
	apiFetch.mockReset();
});

describe('folder import into the Media Library', () => {
	it('creates one attachment per file, returns their ids in order and stores no gallery row', async () => {
		const calls = answerUploadRoutes();
		const progress = [];

		const ids = await importFoldersToMediaLibrary(GALLERY_ID, ['/up/x'], {
			deleteFiles: true,
			onImportProgress: (current, total) =>
				progress.push([current, total]),
		});

		expect(ids).toEqual([31, 32, 33]);
		expect(calls).toEqual([
			'check-paths',
			'check-files',
			// Media Library only: the route that never promotes or writes the gallery.
			'import-media-file',
			'import-media-file',
			'import-media-file',
		]);
		expect(apiFetch.mock.calls[2][0].data).toEqual({
			file: '/up/a.jpg',
			delete_files: true,
		});
		expect(progress).toEqual([
			[1, 3],
			[2, 3],
			[3, 3],
		]);
	});

	it('stops at a failed file with its error', async () => {
		answerUploadRoutes({ failSecond: true });

		await expect(
			importFoldersToMediaLibrary(GALLERY_ID, ['/up/x'], {
				deleteFiles: false,
			})
		).rejects.toThrow('The file could not be uploaded.');
	});
});

describe('ZIP import into the Media Library', () => {
	it('extracts, then imports the files and returns their ids without a gallery row', async () => {
		const calls = answerUploadRoutes();

		const ids = await importZipToMediaLibrary(GALLERY_ID, 90, {
			deleteFiles: false,
		});

		expect(ids).toEqual([31, 32, 33]);
		expect(calls[0]).toBe('unzip');
		expect(apiFetch.mock.calls[0][0].data).toEqual({ file_id: 90 });
		expect(calls).not.toContain('add-images');
	});
});

describe('the pipeline an older Pro calls', () => {
	it('still stores the imported attachments with add-images', async () => {
		const calls = answerUploadRoutes();

		await runFoldersToGalleryPipeline(GALLERY_ID, ['/up/x'], {
			deleteFiles: false,
			uploadPosition: 'start',
		});

		expect(calls.at(-1)).toBe('add-images');
		expect(apiFetch.mock.calls.at(-1)[0].data).toEqual({
			ids: [31, 32, 33],
			upload_position: 'start',
		});
	});
});
