/**
 * Seam: takeover Add New menu definition labels.
 *
 * @jest-environment node
 */

jest.mock('./addNewMenuIcons', () => ({
	addMenuContentBlockIcon: 'content-block-icon',
	addMenuContentGalleriesIcon: 'content-galleries-icon',
	addMenuFolderIcon: 'folder-icon',
	addMenuInstagramIcon: 'instagram-icon',
	addMenuMediaLibraryIcon: 'library-icon',
	addMenuUploadFilesIcon: 'upload-icon',
	addMenuVideoIcon: 'video-icon',
	addMenuVideoPlaylistIcon: 'playlist-icon',
	addMenuZipArchiveIcon: 'zip-icon',
}));

jest.mock('@wordpress/icons', () => ({
	archive: 'archive',
	blockDefault: 'blockDefault',
	box: 'box',
	cloudUpload: 'cloudUpload',
	gallery: 'gallery',
	loop: 'loop',
	media: 'media',
	share: 'share',
	video: 'video',
}));

jest.mock('../config/modulaSettingsEditorConfig', () => ({
	getModulaSettingsEditorConfig: () => ({}),
}));

import { getTakeoverAddNewMenuDefinition } from './takeoverAddNewMenuModel';

describe('getTakeoverAddNewMenuDefinition', () => {
	it('labels the content-galleries row as Content Galleries', () => {
		const row = getTakeoverAddNewMenuDefinition().find(
			(entry) => entry.id === 'content-galleries'
		);

		expect(row).toBeDefined();
		expect(row.label).toBe('Content Galleries');
	});
});
