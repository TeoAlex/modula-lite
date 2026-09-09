import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	nextMediaLibraryUrl,
	parseFolderView,
	preferredFolderViewFromUrlOrChrome,
	resolveFolderView,
	urlHasWpchillFolderParam,
} from './mediaLibraryView';

describe('parseFolderView', () => {
	it('defaults empty input to All (same as REST folder=all)', () => {
		expect(parseFolderView('')).toBe(FOLDER_VIEW_ALL);
		expect(parseFolderView(null)).toBe(FOLDER_VIEW_ALL);
		expect(parseFolderView(undefined)).toBe(FOLDER_VIEW_ALL);
	});

	it('accepts Uncategorized and All REST tokens', () => {
		expect(parseFolderView('uncategorized')).toBe(
			FOLDER_VIEW_UNCATEGORIZED
		);
		expect(parseFolderView('ALL')).toBe(FOLDER_VIEW_ALL);
	});

	it('accepts a positive media folder id', () => {
		expect(parseFolderView('12')).toBe(12);
		expect(parseFolderView(12)).toBe(12);
	});

	it('falls back to All for junk', () => {
		expect(parseFolderView('0')).toBe(FOLDER_VIEW_ALL);
		expect(parseFolderView('nope')).toBe(FOLDER_VIEW_ALL);
	});
});

describe('resolveFolderView', () => {
	const tree = [
		{
			id: 1,
			name: 'Root',
			children: [{ id: 2, name: 'Nested', children: [] }],
		},
	];

	it('keeps All and Uncategorized without looking up the tree', () => {
		expect(resolveFolderView('all', tree)).toBe(FOLDER_VIEW_ALL);
		expect(resolveFolderView('uncategorized', tree)).toBe(
			FOLDER_VIEW_UNCATEGORIZED
		);
	});

	it('keeps a nested media folder that exists in the REST tree', () => {
		expect(resolveFolderView('2', tree)).toBe(2);
	});

	it('falls back to All when the id is not in the tree', () => {
		expect(resolveFolderView('99', tree)).toBe(FOLDER_VIEW_ALL);
	});
});

describe('nextMediaLibraryUrl', () => {
	it('writes wpchill_folder for Uncategorized and folder ids', () => {
		expect(
			nextMediaLibraryUrl(
				'https://example.test/wp-admin/upload.php?mode=grid',
				FOLDER_VIEW_UNCATEGORIZED
			)
		).toBe(
			'https://example.test/wp-admin/upload.php?mode=grid&wpchill_folder=uncategorized'
		);

		expect(
			nextMediaLibraryUrl('https://example.test/wp-admin/upload.php', 7)
		).toBe('https://example.test/wp-admin/upload.php?wpchill_folder=7');
	});

	it('omits wpchill_folder for All', () => {
		expect(
			nextMediaLibraryUrl(
				'https://example.test/wp-admin/upload.php?mode=list&wpchill_folder=7',
				FOLDER_VIEW_ALL
			)
		).toBe('https://example.test/wp-admin/upload.php?mode=list');
	});
});

describe('urlHasWpchillFolderParam', () => {
	it('is true only when wpchill_folder is present in the query', () => {
		expect(urlHasWpchillFolderParam('?mode=grid')).toBe(false);
		expect(urlHasWpchillFolderParam('')).toBe(false);
		expect(
			urlHasWpchillFolderParam(
				'https://example.test/wp-admin/upload.php?wpchill_folder=7'
			)
		).toBe(true);
		expect(urlHasWpchillFolderParam('?wpchill_folder=all')).toBe(true);
	});
});

describe('preferredFolderViewFromUrlOrChrome', () => {
	it('lets wpchill_folder in the URL win over stored startup view', () => {
		expect(
			preferredFolderViewFromUrlOrChrome({
				search: '?wpchill_folder=uncategorized',
				chromeFolderView: 7,
			})
		).toBe(FOLDER_VIEW_UNCATEGORIZED);
	});

	it('restores chrome when the URL has no wpchill_folder', () => {
		expect(
			preferredFolderViewFromUrlOrChrome({
				search: '?mode=grid',
				chromeFolderView: 7,
			})
		).toBe(7);
		expect(
			preferredFolderViewFromUrlOrChrome({
				search: '',
				chromeFolderView: FOLDER_VIEW_UNCATEGORIZED,
			})
		).toBe(FOLDER_VIEW_UNCATEGORIZED);
	});

	it('opens All when chrome has no usable view', () => {
		expect(
			preferredFolderViewFromUrlOrChrome({
				search: '',
				chromeFolderView: undefined,
			})
		).toBe(FOLDER_VIEW_ALL);
		expect(
			preferredFolderViewFromUrlOrChrome({
				search: '?mode=list',
				chromeFolderView: 'nope',
			})
		).toBe(FOLDER_VIEW_ALL);
	});
});
