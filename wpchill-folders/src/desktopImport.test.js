/**
 * @jest-environment jsdom
 */

import {
	desktopPlanRequest,
	isDesktopFolderDrop,
	matchMappedFile,
	normalizeRelativePath,
	planDesktopTree,
	relativePathsFromFiles,
} from './desktopImport';

describe('normalizeRelativePath', () => {
	it('normalizes slashes and trims', () => {
		expect(normalizeRelativePath('\\Photos\\a.jpg')).toBe('Photos/a.jpg');
		expect(normalizeRelativePath('/x/')).toBe('x');
	});
});

describe('isDesktopFolderDrop', () => {
	it('detects nested webkitRelativePath', () => {
		expect(
			isDesktopFolderDrop([
				{ name: 'a.jpg', webkitRelativePath: 'Photos/a.jpg' },
			])
		).toBe(true);
		expect(
			isDesktopFolderDrop([{ name: 'a.jpg', webkitRelativePath: '' }])
		).toBe(false);
	});
});

describe('relativePathsFromFiles', () => {
	it('prefers webkitRelativePath', () => {
		expect(
			relativePathsFromFiles([
				{ name: 'a.jpg', webkitRelativePath: 'Photos/a.jpg' },
				{ name: 'b.jpg', webkitRelativePath: '' },
			])
		).toEqual(['Photos/a.jpg', 'b.jpg']);
	});
});

describe('planDesktopTree', () => {
	it('builds nested folders and file rows', () => {
		const plan = planDesktopTree([
			'Photos/a.jpg',
			'Photos/Vacation/b.jpg',
			'loose.gif',
		]);
		expect(plan.folders.map((f) => f.path)).toEqual([
			'Photos',
			'Photos/Vacation',
		]);
		expect(plan.files[0]).toEqual({
			relative_path: 'Photos/a.jpg',
			folder_path: 'Photos',
			filename: 'a.jpg',
		});
		expect(plan.files[2].folder_path).toBe('');
	});
});

describe('desktopPlanRequest', () => {
	it('posts paths and optional parent', () => {
		expect(
			desktopPlanRequest({ paths: ['Photos/a.jpg'], parentId: 9 })
		).toEqual({
			path: '/wpchill-folders/v1/import/desktop-plan',
			method: 'POST',
			data: {
				paths: ['Photos/a.jpg'],
				parent_id: 9,
			},
		});
	});
});

describe('matchMappedFile', () => {
	it('matches by relative path', () => {
		const mapped = [
			{ relative_path: 'Photos/a.jpg', folder_id: 3 },
			{ relative_path: 'loose.gif', folder_id: null },
		];
		expect(
			matchMappedFile(
				{ name: 'a.jpg', webkitRelativePath: 'Photos/a.jpg' },
				mapped
			)
		).toEqual(mapped[0]);
	});
});
