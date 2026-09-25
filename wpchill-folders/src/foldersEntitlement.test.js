/**
 * @jest-environment node
 */

import {
	FOLDER_COLOR_PALETTE,
	duplicateFolderTreeRequest,
	foldersUpsell,
	isFoldersEnabled,
	setFolderColorRequest,
} from './foldersEntitlement';
import {
	collectionObjectsRequest,
	createCollectionRequest,
	labelCollectionRequest,
	unlabelCollectionRequest,
} from './collections';
import {
	duplicateGroupsRequest,
	unusedObjectsRequest,
} from './discovery';

describe('isFoldersEnabled', () => {
	it('is off unless the host flag is true', () => {
		expect(isFoldersEnabled(false)).toBe(false);
		expect(isFoldersEnabled(undefined)).toBe(false);
		expect(isFoldersEnabled(0)).toBe(false);
		expect(isFoldersEnabled(true)).toBe(true);
		expect(isFoldersEnabled(1)).toBe(true);
		expect(isFoldersEnabled('1')).toBe(true);
	});
});

describe('foldersUpsell', () => {
	it('locks collections, colors, tree copy, and discovery when entitlement is off', () => {
		expect(
			foldersUpsell({
				folders: false,
				upsellUrl: 'https://example.test/pricing',
			})
		).toEqual({
			locked: true,
			href: 'https://example.test/pricing',
		});
	});

	it('unlocks when Folders entitlement is on', () => {
		expect(
			foldersUpsell({
				folders: true,
				upsellUrl: 'https://example.test/pricing',
			})
		).toEqual({
			locked: false,
			href: '',
		});
	});
});

describe('FOLDER_COLOR_PALETTE', () => {
	it('starts with the same red the server palette uses', () => {
		expect(FOLDER_COLOR_PALETTE[0]).toBe('#d63638');
		expect(FOLDER_COLOR_PALETTE).toContain('#2271b1');
		expect(FOLDER_COLOR_PALETTE).not.toContain('#ffffff');
	});
});

describe('collection requests', () => {
	it('creates a coloured collection', () => {
		expect(
			createCollectionRequest({ name: 'Hero', color: '#2271b1' })
		).toEqual({
			path: '/wpchill-folders/v1/collections',
			method: 'POST',
			data: { name: 'Hero', color: '#2271b1' },
		});
	});

	it('labels an object without sending a media folder', () => {
		expect(
			labelCollectionRequest({ collectionId: 4, objectId: 10 })
		).toEqual({
			path: '/wpchill-folders/v1/collections/4/labels',
			method: 'POST',
			data: { object_id: 10, object_type: 'attachment' },
		});
		expect(
			labelCollectionRequest({ collectionId: 4, objectId: 10 }).data
		).not.toHaveProperty('folder_id');
	});

	it('removes one label', () => {
		expect(
			unlabelCollectionRequest({ collectionId: 4, objectId: 10 })
		).toEqual({
			path: '/wpchill-folders/v1/collections/4/labels',
			method: 'DELETE',
			data: { object_id: 10, object_type: 'attachment' },
		});
	});

	it('lists objects for a collection', () => {
		expect(
			collectionObjectsRequest({ collectionId: 4, page: 2, perPage: 40 })
		).toEqual({
			path: '/wpchill-folders/v1/collections/4/objects?page=2&per_page=40&enrich=1',
		});
	});
});

describe('discovery requests', () => {
	it('lists unused objects', () => {
		expect(unusedObjectsRequest({ page: 2, perPage: 40 })).toEqual({
			path: '/wpchill-folders/v1/discovery/unused?page=2&per_page=40&enrich=1',
		});
	});

	it('lists duplicate groups by content hash', () => {
		expect(duplicateGroupsRequest()).toEqual({
			path: '/wpchill-folders/v1/discovery/duplicates?enrich=1',
		});
	});
});

describe('folder parity requests', () => {
	it('sets a folder colour', () => {
		expect(setFolderColorRequest(8, '#00a32a')).toEqual({
			path: '/wpchill-folders/v1/folders/8/color',
			method: 'POST',
			data: { color: '#00a32a' },
		});
	});

	it('duplicates a folder tree', () => {
		expect(duplicateFolderTreeRequest(8)).toEqual({
			path: '/wpchill-folders/v1/folders/8/duplicate',
			method: 'POST',
		});
	});
});
