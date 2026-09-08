import { FOLDER_VIEW_ALL, FOLDER_VIEW_UNCATEGORIZED } from './mediaLibraryView';
import {
	nextUploaderMultipartParams,
	nextUploaderSettings,
	uploadFolderParam,
} from './uploadFolderAssign';

describe('uploadFolderParam', () => {
	it('returns the folder id string for a selected media folder', () => {
		expect(uploadFolderParam(12)).toBe('12');
		expect(uploadFolderParam('12')).toBe('12');
	});

	it('returns null for All so plupload omits wpchill_folder', () => {
		expect(uploadFolderParam(FOLDER_VIEW_ALL)).toBeNull();
	});

	it('returns null for Uncategorized so no fake folder is invented', () => {
		expect(uploadFolderParam(FOLDER_VIEW_UNCATEGORIZED)).toBeNull();
	});

	it('returns null for junk folder views', () => {
		expect(uploadFolderParam('')).toBeNull();
		expect(uploadFolderParam(null)).toBeNull();
		expect(uploadFolderParam(undefined)).toBeNull();
		expect(uploadFolderParam(0)).toBeNull();
		expect(uploadFolderParam('nope')).toBeNull();
	});
});

describe('nextUploaderMultipartParams', () => {
	it('sets wpchill_folder when a media folder is selected', () => {
		expect(nextUploaderMultipartParams({ foo: 'bar' }, 7)).toEqual({
			foo: 'bar',
			wpchill_folder: '7',
		});
	});

	it('does not mutate the existing params object', () => {
		const existing = { foo: 'bar' };
		const next = nextUploaderMultipartParams(existing, 7);
		expect(next).not.toBe(existing);
		expect(existing).toEqual({ foo: 'bar' });
	});

	it('deletes wpchill_folder for All', () => {
		expect(
			nextUploaderMultipartParams(
				{ nonce: 'x', wpchill_folder: '7' },
				FOLDER_VIEW_ALL
			)
		).toEqual({ nonce: 'x' });
	});

	it('deletes wpchill_folder for Uncategorized', () => {
		expect(
			nextUploaderMultipartParams(
				{ nonce: 'x', wpchill_folder: '7' },
				FOLDER_VIEW_UNCATEGORIZED
			)
		).toEqual({ nonce: 'x' });
	});

	it('deletes wpchill_folder for junk', () => {
		expect(
			nextUploaderMultipartParams({ wpchill_folder: '7' }, 'nope')
		).toEqual({});
	});
});

describe('nextUploaderSettings', () => {
	const groups = [{ id: 'conn-1', label: 'photos' }];
	const options = {
		restUrl: 'https://example.test/wp-json/wpchill-folders/v1/',
		restNonce: 'restnonce',
		wpUploadUrl: 'https://example.test/wp-admin/async-upload.php',
	};
	const wpDefaults = {
		url: 'https://example.test/wp-admin/async-upload.php',
		multipart_params: { action: 'upload-attachment', _wpnonce: 'media' },
		headers: {},
	};

	it('points plupload at the transfer route when a remote prefix is selected', () => {
		expect(
			nextUploaderSettings(wpDefaults, 'conn-1::photos/', groups, options)
		).toEqual({
			url: 'https://example.test/wp-json/wpchill-folders/v1/source-groups/conn-1/transfer',
			multipart_params: {
				action: 'upload-attachment',
				_wpnonce: 'media',
				parent_key: 'photos/',
			},
			headers: { 'X-WP-Nonce': 'restnonce' },
		});
	});

	it('points plupload at the transfer route when the source group root is selected', () => {
		expect(
			nextUploaderSettings(wpDefaults, 'conn-1', groups, options)
		).toEqual({
			url: 'https://example.test/wp-json/wpchill-folders/v1/source-groups/conn-1/transfer',
			multipart_params: {
				action: 'upload-attachment',
				_wpnonce: 'media',
			},
			headers: { 'X-WP-Nonce': 'restnonce' },
		});
	});

	it('keeps WordPress async-upload when All is selected', () => {
		expect(
			nextUploaderSettings(
				{
					url: 'https://example.test/wp-json/wpchill-folders/v1/source-groups/conn-1/transfer',
					multipart_params: {
						action: 'upload-attachment',
						parent_key: 'photos/',
					},
					headers: { 'X-WP-Nonce': 'restnonce' },
				},
				FOLDER_VIEW_ALL,
				groups,
				options
			)
		).toEqual({
			url: 'https://example.test/wp-admin/async-upload.php',
			multipart_params: { action: 'upload-attachment' },
			headers: {},
		});
	});

	it('keeps WordPress async-upload when Uncategorized is selected', () => {
		expect(
			nextUploaderSettings(
				wpDefaults,
				FOLDER_VIEW_UNCATEGORIZED,
				groups,
				options
			)
		).toEqual({
			url: 'https://example.test/wp-admin/async-upload.php',
			multipart_params: {
				action: 'upload-attachment',
				_wpnonce: 'media',
			},
			headers: {},
		});
	});

	it('keeps WordPress async-upload when a local media folder is selected', () => {
		expect(nextUploaderSettings(wpDefaults, 12, groups, options)).toEqual({
			url: 'https://example.test/wp-admin/async-upload.php',
			multipart_params: {
				action: 'upload-attachment',
				_wpnonce: 'media',
				wpchill_folder: '12',
			},
			headers: {},
		});
	});

	it('points plupload at offload transfer for a storage-residence media folder', () => {
		expect(
			nextUploaderSettings(wpDefaults, 12, groups, {
				...options,
				sourceChildren: {
					'conn-1': {
						'': [
							{
								key: 'weddings/',
								name: 'Weddings',
								kind: 'folder',
								folderId: 12,
								ingested: false,
							},
						],
					},
				},
			})
		).toEqual({
			url: 'https://example.test/wp-json/wpchill-folders/v1/source-groups/conn-1/transfer',
			multipart_params: {
				action: 'upload-attachment',
				_wpnonce: 'media',
				wpchill_folder: '12',
				parent_key: 'weddings/',
				folder_id: '12',
			},
			headers: { 'X-WP-Nonce': 'restnonce' },
		});
	});

	it('does not mutate the existing settings object', () => {
		const existing = {
			url: 'https://example.test/wp-admin/async-upload.php',
			multipart_params: { action: 'upload-attachment' },
			headers: {},
		};
		nextUploaderSettings(existing, 'conn-1', groups, options);
		expect(existing).toEqual({
			url: 'https://example.test/wp-admin/async-upload.php',
			multipart_params: { action: 'upload-attachment' },
			headers: {},
		});
	});
});
