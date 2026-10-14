/**
 * Seam: custom-grid item cell snapshot/merge keyed by gallery item id.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	previewItemRowLookupKey: (row) => {
		if (!row || typeof row !== 'object') {
			return undefined;
		}
		if (
			row.embeddedId !== undefined &&
			row.embeddedId !== null &&
			String(row.embeddedId).trim() !== ''
		) {
			return String(row.embeddedId);
		}
		if (
			row.id !== undefined &&
			row.id !== null &&
			String(row.id).trim() !== ''
		) {
			return String(row.id);
		}
		return undefined;
	},
}));

import {
	mergeCustomGridItemCells,
	snapshotCustomGridItemCells,
} from './customGridItemCells';

describe('snapshotCustomGridItemCells', () => {
	it('snapshots a full catalog cell slice keyed by gallery item id', () => {
		const slice = snapshotCustomGridItemCells([
			{
				id: 10,
				gridX: 0,
				gridY: 1,
				width: 4,
				height: 2,
				gridLocked: 1,
				title: 'Keep me out of the slice',
			},
			{
				embeddedId: 'block-a',
				gridX: 4,
				gridY: 0,
				width: 2,
				height: 2,
				gridLocked: 0,
			},
		]);

		expect(slice).toEqual({
			10: {
				gridX: 0,
				gridY: 1,
				width: 4,
				height: 2,
				gridLocked: 1,
			},
			'block-a': {
				gridX: 4,
				gridY: 0,
				width: 2,
				height: 2,
				gridLocked: 0,
			},
		});
	});

	it('skips rows without a gallery item id', () => {
		expect(
			snapshotCustomGridItemCells([
				{ gridX: 0, gridY: 0, width: 2, height: 2 },
				null,
				{
					id: 3,
					gridX: 2,
					gridY: 0,
					width: 2,
					height: 2,
					gridLocked: 0,
				},
			])
		).toEqual({
			3: { gridX: 2, gridY: 0, width: 2, height: 2, gridLocked: 0 },
		});
	});
});

describe('mergeCustomGridItemCells', () => {
	it('merges a slice onto a catalog by gallery item id', () => {
		const catalog = [
			{ id: 10, gridX: 0, gridY: 0, width: 2, height: 2, title: 'A' },
			{ id: 11, gridX: 2, gridY: 0, width: 4, height: 2, title: 'B' },
		];
		const next = mergeCustomGridItemCells(catalog, {
			10: { gridX: 6, gridY: 2, width: 4, height: 4, gridLocked: 1 },
		});

		expect(next).toEqual([
			{
				id: 10,
				gridX: 6,
				gridY: 2,
				width: 4,
				height: 4,
				gridLocked: 1,
				title: 'A',
			},
			{ id: 11, gridX: 2, gridY: 0, width: 4, height: 2, title: 'B' },
		]);
		expect(catalog[0].gridX).toBe(0);
	});

	it('skips slice ids that are missing from the catalog', () => {
		const catalog = [{ id: 10, gridX: 0, gridY: 0, width: 2, height: 2 }];
		expect(
			mergeCustomGridItemCells(catalog, {
				10: { gridX: 1, gridY: 1, width: 2, height: 2 },
				999: { gridX: 9, gridY: 9, width: 2, height: 2 },
			})
		).toEqual([{ id: 10, gridX: 1, gridY: 1, width: 2, height: 2 }]);
	});
});

it('Undo restores implicit placement before the first drag, including displaced neighbors', () => {
	const before = [
		{ id: 10, width: 4, height: 3, title: 'First' },
		{ id: 11, width: 4, height: 3 },
	];
	const after = [
		{ ...before[0], gridX: 4, gridY: 0 },
		{ ...before[1], gridX: 4, gridY: 3 },
	];
	expect(
		mergeCustomGridItemCells(after, snapshotCustomGridItemCells(before))
	).toEqual(before);
});
