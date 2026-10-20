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

import {
	getAddNewRowActionable,
	getAddNewRowDisabledBadge,
	getTakeoverAddNewMenuDefinition,
} from './takeoverAddNewMenuModel';

describe('Upload and Media library rows (Add media dialog)', () => {
	const row = (id) =>
		getTakeoverAddNewMenuDefinition().find((entry) => entry.id === id);

	it.each(['upload', 'library'])(
		'%s works once the gallery is saved, without wp.media',
		(id) => {
			const editor = { takeover: true, galleryId: 12 };

			expect(getAddNewRowActionable(row(id), editor)).toBe(true);
			expect(getAddNewRowDisabledBadge(row(id), editor)).toBeNull();
		}
	);

	it.each(['upload', 'library'])('%s waits for the first save', (id) => {
		const editor = { takeover: true, galleryId: 0 };

		expect(getAddNewRowActionable(row(id), editor)).toBe(false);
		expect(getAddNewRowDisabledBadge(row(id), editor)?.variant).toBe(
			'muted'
		);
	});
});

describe('getTakeoverAddNewMenuDefinition', () => {
	it('labels the content-galleries row as Content Galleries', () => {
		const row = getTakeoverAddNewMenuDefinition().find(
			(entry) => entry.id === 'content-galleries'
		);

		expect(row).toBeDefined();
		expect(row.label).toBe('Content Galleries');
	});
});
