/**
 * Seam: wp.media Select frame defaults to Upload files; force the Media Library tab.
 *
 * @jest-environment node
 */

import { preferWpMediaLibraryBrowseTab } from './preferWpMediaLibraryBrowseTab';

describe('preferWpMediaLibraryBrowseTab', () => {
	it('persists libraryContent=browse and switches the frame to browse', () => {
		const setUserSetting = jest.fn();
		const mode = jest.fn().mockReturnValue('upload');

		preferWpMediaLibraryBrowseTab({ content: { mode } }, setUserSetting);

		expect(setUserSetting).toHaveBeenCalledWith('libraryContent', 'browse');
		expect(mode).toHaveBeenCalledWith('browse');
	});

	it('still writes the user setting when the frame has no content yet', () => {
		const setUserSetting = jest.fn();

		preferWpMediaLibraryBrowseTab({}, setUserSetting);

		expect(setUserSetting).toHaveBeenCalledWith('libraryContent', 'browse');
	});
});
