/**
 * Seam: gallery editor history — typed settings/layout steps, drop, and jump.
 *
 * @jest-environment node
 */

import { createGalleryEditorHistory } from './galleryEditorHistory';

describe('gallery editor history settings steps', () => {
	it('undoes and redoes a grouped settings snapshot', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});

		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});

		expect(history.canUndo()).toBe(true);
		expect(history.canRedo()).toBe(false);
		expect(history.lastStepLabel()).toBe('Type → Custom grid');

		const undone = history.undo();
		expect(undone).toEqual({
			type: 'settings',
			settings: { general: { type: 'grid' } },
			layout: {},
		});
		expect(history.canUndo()).toBe(false);
		expect(history.canRedo()).toBe(true);
		expect(history.lastStepLabel()).toBe('');

		const redone = history.redo();
		expect(redone).toEqual({
			type: 'settings',
			settings: { general: { type: 'custom-grid' } },
			layout: {},
		});
		expect(history.lastStepLabel()).toBe('Type → Custom grid');
	});

	it('drops the oldest step when past exceeds max depth', () => {
		const history = createGalleryEditorHistory({
			maxPast: 2,
			initialSettings: { general: { columns: 1 } },
		});
		history.commitSettingsStep({
			label: 'Columns → 2',
			settings: { general: { columns: 2 } },
		});
		history.commitSettingsStep({
			label: 'Columns → 3',
			settings: { general: { columns: 3 } },
		});
		history.commitSettingsStep({
			label: 'Columns → 4',
			settings: { general: { columns: 4 } },
		});

		history.undo();
		const undone = history.undo();
		expect(undone.settings).toEqual({ general: { columns: 2 } });
		expect(history.canUndo()).toBe(false);
	});

	it('clears the stack on sync checkpoint and keeps it on adopt', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});

		history.adoptCheckpoint({
			settings: { general: { type: 'custom-grid' } },
		});
		expect(history.canUndo()).toBe(true);

		history.syncCheckpoint({
			settings: { general: { type: 'custom-grid' } },
		});
		expect(history.canUndo()).toBe(false);
		expect(history.canRedo()).toBe(false);
		expect(history.lastStepLabel()).toBe('');
	});

	it('uses the adopted document as the restore target for the next undo', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.adoptCheckpoint({
			settings: { general: { type: 'custom-grid', width: '100%' } },
		});
		history.commitSettingsStep({
			label: 'Gutter → 8',
			settings: {
				general: { type: 'custom-grid', width: '100%', gutter: 8 },
			},
		});

		expect(history.undo().settings).toEqual({
			general: { type: 'custom-grid', width: '100%' },
		});
	});
});

describe('gallery editor history layout steps', () => {
	it('holds a layout slice keyed by gallery item id', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
			initialLayout: {
				10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			},
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: {
				10: { gridX: 4, gridY: 1, width: 2, height: 2 },
			},
		});

		const undone = history.undo();
		expect(undone.type).toBe('layout');
		expect(undone.layout).toEqual({
			10: { gridX: 0, gridY: 0, width: 2, height: 2 },
		});

		const redone = history.redo();
		expect(redone.type).toBe('layout');
		expect(redone.layout).toEqual({
			10: { gridX: 4, gridY: 1, width: 2, height: 2 },
		});
	});

	it('drops layout steps and keeps settings steps', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
			initialLayout: {
				10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			},
		});
		history.commitSettingsStep({
			label: 'Gutter → 10',
			settings: {
				general: { type: 'custom-grid' },
				layout: { gutter: 10 },
			},
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: {
				10: { gridX: 4, gridY: 1, width: 2, height: 2 },
			},
		});

		history.dropLayoutSteps();

		expect(history.listEntries().map((entry) => entry.type)).toEqual([
			'settings',
		]);
		expect(history.canUndo()).toBe(true);

		const undone = history.undo();
		expect(undone.type).toBe('settings');
		expect(undone.settings).toEqual({ general: { type: 'custom-grid' } });
		expect(undone.layout).toEqual({
			10: { gridX: 4, gridY: 1, width: 2, height: 2 },
		});
	});

	it('adopts a layout baseline before the first layout step', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
		});
		history.adoptLayoutCheckpoint({
			10: { gridX: 0, gridY: 0, width: 2, height: 2 },
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: {
				10: { gridX: 4, gridY: 1, width: 2, height: 2 },
			},
		});

		expect(history.undo().layout).toEqual({
			10: { gridX: 0, gridY: 0, width: 2, height: 2 },
		});
	});

	it('seeds missing layout ids after layout steps already exist', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
		});
		history.adoptLayoutCheckpoint({
			10: { gridX: 0, gridY: 0, width: 2, height: 2, gridLocked: 0 },
		});
		history.commitLayoutStep({
			label: 'Lock tile',
			layout: {
				10: { gridX: 0, gridY: 0, width: 2, height: 2, gridLocked: 1 },
			},
		});

		history.adoptLayoutCheckpoint({
			10: { gridX: 9, gridY: 9, width: 9, height: 9, gridLocked: 0 },
			11: { gridX: 2, gridY: 0, width: 2, height: 2, gridLocked: 0 },
		});
		history.commitLayoutStep({
			label: 'Lock tile',
			layout: {
				11: { gridX: 2, gridY: 0, width: 2, height: 2, gridLocked: 1 },
			},
		});

		expect(history.undo().layout).toEqual({
			10: { gridX: 0, gridY: 0, width: 2, height: 2, gridLocked: 1 },
			11: { gridX: 2, gridY: 0, width: 2, height: 2, gridLocked: 0 },
		});
	});

	it('skips a layout commit that matches the current cells', () => {
		const history = createGalleryEditorHistory({
			initialLayout: {
				10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			},
		});
		expect(
			history.commitLayoutStep({
				label: 'Move tile',
				layout: {
					10: { gridX: 0, gridY: 0, width: 2, height: 2 },
				},
			})
		).toBe(false);
		expect(history.canUndo()).toBe(false);
	});
});

describe('gallery editor history jump', () => {
	it('lists past, current, and future step labels', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
		});
		history.commitSettingsStep({
			label: 'Gutter → 20',
			settings: {
				general: { type: 'custom-grid' },
				layout: { gutter: 20 },
			},
		});
		history.undo();

		expect(history.listEntries()).toEqual([
			expect.objectContaining({
				index: 0,
				type: 'settings',
				label: 'Type → Custom grid',
				position: 'past',
			}),
			expect.objectContaining({
				index: 1,
				type: 'layout',
				label: 'Move tile',
				position: 'current',
			}),
			expect.objectContaining({
				index: 2,
				type: 'settings',
				label: 'Gutter → 20',
				position: 'future',
			}),
		]);
	});

	it('restores a past snapshot and truncates every step after it', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
		});
		history.commitSettingsStep({
			label: 'Gutter → 20',
			settings: {
				general: { type: 'custom-grid' },
				layout: { gutter: 20 },
			},
		});

		const jumped = history.jumpTo(0);
		expect(jumped).toEqual({
			type: 'settings',
			settings: { general: { type: 'custom-grid' } },
			layout: {},
		});
		expect(history.listEntries().map((entry) => entry.label)).toEqual([
			'Type → Custom grid',
		]);
		expect(history.canRedo()).toBe(false);
		expect(history.lastStepLabel()).toBe('Type → Custom grid');
	});

	it('restores a future snapshot and truncates every step after it', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
		});
		history.commitSettingsStep({
			label: 'Gutter → 20',
			settings: {
				general: { type: 'custom-grid' },
				layout: { gutter: 20 },
			},
		});
		history.undo();
		history.undo();

		const jumped = history.jumpTo(1);
		expect(jumped.type).toBe('layout');
		expect(jumped.layout).toEqual({
			10: { gridX: 1, gridY: 0, width: 2, height: 2 },
		});
		expect(jumped.settings).toEqual({ general: { type: 'custom-grid' } });
		expect(history.listEntries().map((entry) => entry.label)).toEqual([
			'Type → Custom grid',
			'Move tile',
		]);
		expect(history.canRedo()).toBe(false);
	});

	it('treats a jump to the current entry as a no-op', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
		});

		expect(history.jumpTo(1)).toBe(null);
		expect(history.listEntries().map((entry) => entry.position)).toEqual([
			'past',
			'current',
		]);
	});
});

describe('gallery editor history clear', () => {
	it('empties the stack while keeping the current checkpoint', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
			initialLayout: {
				10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			},
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
			committedAt: 1000,
			change: { mode: 'single', fieldLabel: 'Type' },
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
			committedAt: 2000,
		});
		history.undo();

		history.clear();

		expect(history.canUndo()).toBe(false);
		expect(history.canRedo()).toBe(false);
		expect(history.undoableCount()).toBe(0);
		expect(history.listEntries()).toEqual([]);
		expect(history.lastStepLabel()).toBe('');

		history.commitSettingsStep({
			label: 'Columns → 4',
			settings: { general: { type: 'custom-grid', columns: 4 } },
			committedAt: 3000,
		});
		const undone = history.undo();
		expect(undone).toEqual({
			type: 'settings',
			settings: { general: { type: 'custom-grid' } },
			layout: {
				10: { gridX: 0, gridY: 0, width: 2, height: 2 },
			},
		});
	});

	it('reports undoable step count for the subtitle', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		expect(history.undoableCount()).toBe(0);
		history.commitSettingsStep({
			label: 'A',
			settings: { general: { type: 'a' } },
			committedAt: 1,
		});
		history.commitSettingsStep({
			label: 'B',
			settings: { general: { type: 'b' } },
			committedAt: 2,
		});
		expect(history.undoableCount()).toBe(2);
		history.undo();
		expect(history.undoableCount()).toBe(1);
	});

	it('lists committedAt and settings change on entries', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		const change = {
			mode: 'single',
			fieldLabel: 'Type',
			from: { kind: 'text', text: 'grid' },
			to: { kind: 'text', text: 'custom-grid' },
		};
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
			committedAt: 42,
			change,
		});
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
			committedAt: 99,
		});

		expect(history.listEntries()).toEqual([
			{
				index: 0,
				type: 'settings',
				label: 'Type → Custom grid',
				position: 'past',
				committedAt: 42,
				change,
			},
			{
				index: 1,
				type: 'layout',
				label: 'Move tile',
				position: 'current',
				committedAt: 99,
				change: undefined,
			},
		]);
	});
});
