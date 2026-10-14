/**
 * @jest-environment node
 */

import {
	folderOptionsFromTree,
	locationChangeRequest,
	parseLocationValue,
} from './mediaFolderLocation';

describe('mediaFolderLocation', () => {
	it('parses empty and uncategorized as null', () => {
		expect(parseLocationValue('')).toBeNull();
		expect(parseLocationValue('uncategorized')).toBeNull();
		expect(parseLocationValue('12')).toBe(12);
	});

	it('builds assign or unassign requests for location changes', () => {
		expect(locationChangeRequest({ objectId: 9, folderId: null })).toEqual({
			path: '/wpchill-folders/v1/memberships',
			method: 'DELETE',
			data: { object_id: 9, object_type: 'attachment' },
		});
		expect(
			locationChangeRequest({ objectId: 9, folderId: 4 }).data
		).toEqual({
			folder_id: 4,
			object_id: 9,
			object_type: 'attachment',
		});
	});

	it('flattens nested folders for a select control', () => {
		expect(
			folderOptionsFromTree([
				{
					id: 1,
					name: 'Root',
					children: [{ id: 2, name: 'Child', children: [] }],
				},
			])
		).toEqual([
			{ value: '1', label: 'Root' },
			{ value: '2', label: '— Child' },
		]);
	});
});
