/**
 * @jest-environment node
 */

import {
	FOLDER_VIEW_FAVORITES,
	parseViewMode,
	parseWorkspaceView,
	workspaceObjectsRequest,
	workspaceViewToFolderParam,
} from './workspaceView';

describe('workspaceView', () => {
	it('parses favorites as a first-class workspace view', () => {
		expect(parseWorkspaceView('favorites')).toBe(FOLDER_VIEW_FAVORITES);
		expect(parseWorkspaceView('all')).toBe('all');
		expect(parseWorkspaceView(12)).toBe(12);
	});

	it('defaults view mode to grid', () => {
		expect(parseViewMode('list')).toBe('list');
		expect(parseViewMode('column')).toBe('grid');
		expect(parseViewMode(undefined)).toBe('grid');
	});

	it('builds enriched paginated objects request', () => {
		expect(
			workspaceObjectsRequest({
				folder: 'favorites',
				page: 2,
				perPage: 20,
			})
		).toEqual({
			path: '/wpchill-folders/v1/objects?folder=favorites&page=2&per_page=20&enrich=1',
		});
		expect(workspaceViewToFolderParam(5)).toBe('5');
	});
});
