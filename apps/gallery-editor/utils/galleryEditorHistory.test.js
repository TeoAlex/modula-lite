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
			items: [],
		});
		expect(history.canUndo()).toBe(false);
		expect(history.canRedo()).toBe(true);
		expect(history.lastStepLabel()).toBe('');

		const redone = history.redo();
		expect(redone).toEqual({
			type: 'settings',
			settings: { general: { type: 'custom-grid' } },
			layout: {},
			items: [],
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
			items: [],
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

	it('jumps back to the original settings and drops every step', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
			initialLayout: { 10: { gridX: 0, gridY: 0, width: 1, height: 1 } },
		});
		history.commitSettingsStep({
			label: 'Type → Custom grid',
			settings: { general: { type: 'custom-grid' } },
		});
		history.commitItemsStep({ label: 'Remove image', change: { id: 10 } });

		const jumped = history.jumpTo(-1);
		expect(jumped.settings).toEqual({ general: { type: 'grid' } });
		expect(jumped.layout).toEqual({
			10: { gridX: 0, gridY: 0, width: 1, height: 1 },
		});
		expect(jumped.items).toEqual([
			{ direction: 'undo', change: { id: 10 } },
		]);
		expect(history.listEntries()).toEqual([]);
		expect(history.canUndo()).toBe(false);
		expect(history.jumpTo(-1)).toBe(null);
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
			items: [],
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

describe('gallery editor history item steps', () => {
	const removeA = { kind: 'remove', coreIndex: 2, row: { id: 11 } };
	const removeB = { kind: 'remove', coreIndex: 0, row: { id: 12 } };

	it('returns the item change to undo, then to redo', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'grid' } },
		});
		history.commitItemsStep({ label: 'Remove image', change: removeA });

		expect(history.lastStepLabel()).toBe('Remove image');
		expect(history.undo()).toEqual({
			type: 'items',
			settings: { general: { type: 'grid' } },
			layout: {},
			items: [{ direction: 'undo', change: removeA }],
		});
		expect(history.redo()).toEqual({
			type: 'items',
			settings: { general: { type: 'grid' } },
			layout: {},
			items: [{ direction: 'redo', change: removeA }],
		});
	});

	it('keeps settings undo free of item changes', () => {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { columns: 1 } },
		});
		history.commitItemsStep({ label: 'Remove image', change: removeA });
		history.commitSettingsStep({
			label: 'Columns → 2',
			settings: { general: { columns: 2 } },
		});

		expect(history.undo()).toEqual({
			type: 'settings',
			settings: { general: { columns: 1 } },
			layout: {},
			items: [],
		});
	});

	it('jumps back through item steps newest first, and forward in order', () => {
		const history = createGalleryEditorHistory();
		history.commitSettingsStep({
			label: 'Columns → 2',
			settings: { general: { columns: 2 } },
		});
		history.commitItemsStep({ label: 'Remove A', change: removeA });
		history.commitItemsStep({ label: 'Remove B', change: removeB });

		history.undo();
		history.undo();
		expect(history.jumpTo(2).items).toEqual([
			{ direction: 'redo', change: removeA },
			{ direction: 'redo', change: removeB },
		]);

		expect(history.jumpTo(0).items).toEqual([
			{ direction: 'undo', change: removeB },
			{ direction: 'undo', change: removeA },
		]);
		expect(history.listEntries().map((entry) => entry.label)).toEqual([
			'Columns → 2',
		]);
	});

	it('keeps item steps when layout steps are dropped', () => {
		const history = createGalleryEditorHistory();
		history.commitLayoutStep({
			label: 'Move tile',
			layout: { 10: { gridX: 1, gridY: 0, width: 2, height: 2 } },
		});
		history.commitItemsStep({ label: 'Remove image', change: removeA });

		history.dropLayoutSteps();

		expect(history.listEntries()).toEqual([
			expect.objectContaining({
				type: 'items',
				label: 'Remove image',
				position: 'current',
			}),
		]);
	});

	it('names the current step by the id its commit returned', () => {
		const history = createGalleryEditorHistory();
		expect(history.currentStepId()).toBeNull();

		const first = history.commitItemsStep({
			label: 'Remove A',
			change: removeA,
		});
		const second = history.commitItemsStep({
			label: 'Remove B',
			change: removeB,
		});

		expect(second).not.toBe(first);
		expect(history.currentStepId()).toBe(second);
		history.undo();
		expect(history.currentStepId()).toBe(first);
		history.undo();
		expect(history.currentStepId()).toBeNull();
	});

	it('stores a copy of the change', () => {
		const history = createGalleryEditorHistory();
		const change = { kind: 'remove', coreIndex: 1, row: { id: 13 } };
		history.commitItemsStep({ label: 'Remove image', change });
		change.row.id = 99;

		expect(history.undo().items[0].change.row.id).toBe(13);
	});
});
