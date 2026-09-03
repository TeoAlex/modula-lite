import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	nextMediaLibraryUrl,
	parseFolderView,
	resolveFolderView,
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
