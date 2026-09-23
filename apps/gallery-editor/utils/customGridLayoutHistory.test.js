/**
 * Seam: custom-grid drag/resize → gallery editor history layout step → undo/redo catalog.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	previewItemRowLookupKey: (row) => {
		if (!row || typeof row !== 'object') {
			return undefined;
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

import { createGalleryEditorHistory } from './galleryEditorHistory';
import {
	commitCustomGridLayoutHistoryStep,
	commitCustomGridLockHistoryStep,
	describeCustomGridLayoutStep,
	describeCustomGridLockStep,
	restoreCatalogFromLayoutHistory,
} from './customGridLayoutHistory';

describe('describeCustomGridLayoutStep', () => {
	it('labels drag vs resize briefly', () => {
		expect(describeCustomGridLayoutStep('drag')).toBe('Move tile');
		expect(describeCustomGridLayoutStep('resize')).toBe('Resize tile');
	});
});

describe('describeCustomGridLockStep', () => {
	it('labels lock vs unlock briefly', () => {
		expect(describeCustomGridLockStep(true)).toBe('Lock tile');
		expect(describeCustomGridLockStep(false)).toBe('Unlock tile');
	});
});

describe('custom-grid layout history commit → undo → redo', () => {
	const beforeCatalog = [
		{ id: 10, gridX: 0, gridY: 0, width: 2, height: 2, title: 'A' },
		{ id: 11, gridX: 2, gridY: 0, width: 2, height: 2, title: 'B' },
	];
	/** After drag: primary tile moved; compact also shifted the neighbor. */
	const afterCatalog = [
		{ id: 10, gridX: 4, gridY: 1, width: 2, height: 2, title: 'A' },
		{ id: 11, gridX: 0, gridY: 0, width: 2, height: 2, title: 'B' },
	];

	it('pushes one full-catalog layout step and restores cells on undo/redo', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
		});
		history.adoptLayoutCheckpoint(
			Object.fromEntries(
				beforeCatalog.map((row) => [
					String(row.id),
					{
						gridX: row.gridX,
						gridY: row.gridY,
						width: row.width,
						height: row.height,
					},
				])
			)
		);

		commitCustomGridLayoutHistoryStep(history, {
			kind: 'drag',
			catalog: afterCatalog,
		});

		expect(history.lastStepLabel()).toBe('Move tile');
		expect(history.canUndo()).toBe(true);

		const undone = history.undo();
		expect(undone.type).toBe('layout');
		expect(
			restoreCatalogFromLayoutHistory(afterCatalog, undone.layout)
		).toEqual([
			{ id: 10, gridX: 0, gridY: 0, width: 2, height: 2, title: 'A' },
			{ id: 11, gridX: 2, gridY: 0, width: 2, height: 2, title: 'B' },
		]);

		const redone = history.redo();
		expect(redone.type).toBe('layout');
		expect(
			restoreCatalogFromLayoutHistory(beforeCatalog, redone.layout)
		).toEqual([
			{ id: 10, gridX: 4, gridY: 1, width: 2, height: 2, title: 'A' },
			{ id: 11, gridX: 0, gridY: 0, width: 2, height: 2, title: 'B' },
		]);
	});

	it('interleaves with a prior settings step on the unified stack', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.adoptLayoutCheckpoint({
			10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			11: { gridX: 2, gridY: 0, width: 2, height: 2 },
		});
		commitCustomGridLayoutHistoryStep(history, {
			kind: 'resize',
			catalog: [
				{
					id: 10,
					gridX: 0,
					gridY: 0,
					width: 4,
					height: 4,
					title: 'A',
				},
				{
					id: 11,
					gridX: 4,
					gridY: 0,
					width: 2,
					height: 2,
					title: 'B',
				},
			],
		});

		expect(history.lastStepLabel()).toBe('Resize tile');

		const layoutUndone = history.undo();
		expect(layoutUndone.type).toBe('layout');
		expect(layoutUndone.layout).toEqual({
			10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			11: { gridX: 2, gridY: 0, width: 2, height: 2 },
		});
		expect(layoutUndone.settings).toEqual({
			general: { type: 'custom-grid' },
		});

		const settingsUndone = history.undo();
		expect(settingsUndone.type).toBe('settings');
		expect(settingsUndone.settings).toEqual({
			general: { type: 'grid' },
		});
	});
});

describe('custom-grid lock history commit → undo → redo', () => {
	const unlockedCatalog = [
		{
			id: 10,
			gridX: 0,
			gridY: 0,
			width: 2,
			height: 2,
			gridLocked: 0,
			title: 'A',
		},
		{
			id: 11,
			gridX: 2,
			gridY: 0,
			width: 2,
			height: 2,
			gridLocked: 0,
			title: 'B',
		},
	];
	const lockedCatalog = [
		{
			id: 10,
			gridX: 0,
			gridY: 0,
			width: 2,
			height: 2,
			gridLocked: 1,
			title: 'A',
		},
		{
			id: 11,
			gridX: 2,
			gridY: 0,
			width: 2,
			height: 2,
			gridLocked: 0,
			title: 'B',
		},
	];

	it('pushes one single-id layout step and restores lock on undo/redo', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
		});
		history.adoptLayoutCheckpoint({
			10: {
				gridX: 0,
				gridY: 0,
				width: 2,
				height: 2,
				gridLocked: 0,
			},
		});

		const committed = commitCustomGridLockHistoryStep(history, {
			locked: true,
			galleryItemId: 10,
			catalog: lockedCatalog,
		});

		expect(committed).toEqual({
			10: {
				gridX: 0,
				gridY: 0,
				width: 2,
				height: 2,
				gridLocked: 1,
			},
		});
		expect(history.lastStepLabel()).toBe('Lock tile');
		expect(history.canUndo()).toBe(true);

		const undone = history.undo();
		expect(undone.type).toBe('layout');
		expect(
			restoreCatalogFromLayoutHistory(lockedCatalog, undone.layout)
		).toEqual(unlockedCatalog);

		const redone = history.redo();
		expect(redone.type).toBe('layout');
		expect(
			restoreCatalogFromLayoutHistory(unlockedCatalog, redone.layout)
		).toEqual(lockedCatalog);
	});

	it('seeds a second item before-state so unlock undo still restores', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
		});
		history.adoptLayoutCheckpoint({
			10: {
				gridX: 0,
				gridY: 0,
				width: 2,
				height: 2,
				gridLocked: 0,
			},
		});
		commitCustomGridLockHistoryStep(history, {
			locked: true,
			galleryItemId: 10,
			catalog: lockedCatalog,
		});

		history.adoptLayoutCheckpoint({
			11: {
				gridX: 2,
				gridY: 0,
				width: 2,
				height: 2,
				gridLocked: 0,
			},
		});
		const bothLocked = [
			{ ...lockedCatalog[0] },
			{ ...lockedCatalog[1], gridLocked: 1 },
		];
		commitCustomGridLockHistoryStep(history, {
			locked: true,
			galleryItemId: 11,
			catalog: bothLocked,
		});

		expect(history.lastStepLabel()).toBe('Lock tile');

		const undoneB = history.undo();
		expect(
			restoreCatalogFromLayoutHistory(bothLocked, undoneB.layout)
		).toEqual(lockedCatalog);
	});
});
