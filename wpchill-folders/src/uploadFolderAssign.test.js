import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
} from './mediaLibraryView';
import {
	nextUploaderMultipartParams,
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
