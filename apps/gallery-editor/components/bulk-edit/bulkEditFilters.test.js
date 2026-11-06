/**
 * Seam: Bulk edit's Add / Remove filter turn one name into draft patches for
 * the ticked rows, reading each row's draft first.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
}));

import {
	bulkEditAddFilterPatches,
	bulkEditFilterNamesOnRows,
	bulkEditRemoveFilterPatches,
} from './bulkEditFilters';
import { bulkEditTickedRows } from './bulkEditUtils';

const rows = [
	{ id: 11, filters: 'Nature' },
	{ id: 12, filters: '' },
	{ id: 13, filters: 'Nature,City' },
];

/** Row 12's draft already has "City". */
const draft = { 12: { filters: 'City' } };

/**
 * @param {Object} row
 * @param {string} field
 * @return {unknown} The draft value, else the row's.
 */
function getRowField(row, field) {
	const changes = draft[String(row.id)];
	return changes && field in changes ? changes[field] : row[field];
}

describe('bulk edit ticked rows', () => {
	it('keeps row order and only the ticked rows', () => {
		expect(bulkEditTickedRows(rows, ['13', '11'])).toEqual([
			rows[0],
			rows[2],
		]);
	});

	it('is empty when none is ticked', () => {
		expect(bulkEditTickedRows(rows, [])).toEqual([]);
	});
});

describe('bulk edit add filter', () => {
	it('patches only the rows that lack the name, after their draft', () => {
		expect(bulkEditAddFilterPatches(rows, getRowField, 'City')).toEqual([
			{ rowKey: '11', filters: 'Nature,City' },
		]);
	});

	it('adds a new name to every row', () => {
		expect(bulkEditAddFilterPatches(rows, getRowField, ' Night ')).toEqual([
			{ rowKey: '11', filters: 'Nature,Night' },
			{ rowKey: '12', filters: 'City,Night' },
			{ rowKey: '13', filters: 'Nature,City,Night' },
		]);
	});

	it('encodes a comma inside a name', () => {
		expect(
			bulkEditAddFilterPatches([rows[1]], () => '', 'Paris, France')
		).toEqual([{ rowKey: '12', filters: 'Paris&#44; France' }]);
	});

	it('does nothing for an empty name', () => {
		expect(bulkEditAddFilterPatches(rows, getRowField, '  ')).toEqual([]);
	});
});

describe('bulk edit remove filter', () => {
	it('patches only the rows that carry the name', () => {
		expect(
			bulkEditRemoveFilterPatches(rows, getRowField, 'Nature')
		).toEqual([
			{ rowKey: '11', filters: '' },
			{ rowKey: '13', filters: 'City' },
		]);
	});

	it('compares names as they are', () => {
		expect(
			bulkEditRemoveFilterPatches(rows, getRowField, 'nature')
		).toEqual([]);
	});
});

describe('bulk edit filter names on rows', () => {
	it('lists each name once, first seen first, drafts included', () => {
		expect(bulkEditFilterNamesOnRows(rows, getRowField)).toEqual([
			'Nature',
			'City',
		]);
	});
});
