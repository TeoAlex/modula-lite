/* @jest-environment node */

/**
 * Seam: drop gallery editor layout steps when leaving custom-grid or when a
 * settings/effect repack mutates custom-grid item cells.
 */

import { createGalleryEditorHistory } from './galleryEditorHistory';
import {
	dropGalleryEditorLayoutStepsIfNeeded,
	shouldDropGalleryEditorLayoutSteps,
} from './galleryEditorLayoutHistoryHygiene';

describe('shouldDropGalleryEditorLayoutSteps', () => {
	it('drops when leaving custom-grid', () => {
		expect(
			shouldDropGalleryEditorLayoutSteps({
				prevType: 'custom-grid',
				nextType: 'grid',
			})
		).toBe(true);
	});

	it('drops when a settings/effect repack mutates cells while type stays custom-grid', () => {
		expect(
			shouldDropGalleryEditorLayoutSteps({
				prevType: 'custom-grid',
				nextType: 'custom-grid',
				cellsMutated: true,
			})
		).toBe(true);
	});

	it('keeps layout steps for a settings change that does not mutate cells', () => {
		expect(
			shouldDropGalleryEditorLayoutSteps({
				prevType: 'custom-grid',
				nextType: 'custom-grid',
				cellsMutated: false,
			})
		).toBe(false);
	});

	it('does not drop when entering custom-grid', () => {
		expect(
			shouldDropGalleryEditorLayoutSteps({
				prevType: 'grid',
				nextType: 'custom-grid',
			})
		).toBe(false);
	});
});

describe('layout history hygiene on the gallery editor stack', () => {
	const beforeCells = {
		10: { gridX: 0, gridY: 0, width: 2, height: 2 },
	};
	const afterMoveCells = {
		10: { gridX: 4, gridY: 1, width: 2, height: 2 },
	};

	function historyWithSettingsAndLayout() {
		const history = createGalleryEditorHistory({
			initialSettings: { general: { type: 'custom-grid' } },
			initialLayout: beforeCells,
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
			layout: afterMoveCells,
		});
		return history;
	}

	it('drops layout steps when leaving custom-grid and keeps settings undoable without restoring cells', () => {
		const history = historyWithSettingsAndLayout();

		dropGalleryEditorLayoutStepsIfNeeded(history.dropLayoutSteps, {
			prevType: 'custom-grid',
			nextType: 'grid',
		});
		history.commitSettingsStep({
			label: 'Type → Grid',
			settings: { general: { type: 'grid' }, layout: { gutter: 10 } },
		});

		expect(history.listEntries().map((entry) => entry.type)).toEqual([
			'settings',
			'settings',
		]);
		expect(history.canUndo()).toBe(true);

		const undone = history.undo();
		expect(undone.type).toBe('settings');
		expect(undone.settings).toEqual({
			general: { type: 'custom-grid' },
			layout: { gutter: 10 },
		});
		expect(undone.layout).toEqual(afterMoveCells);
		expect(undone.layout).not.toEqual(beforeCells);
	});

	it('drops layout steps after a settings-driven cell reshuffle and keeps settings undo from restoring cells', () => {
		const history = historyWithSettingsAndLayout();
		const packedCells = {
			10: { gridX: 0, gridY: 2, width: 2, height: 2 },
		};

		dropGalleryEditorLayoutStepsIfNeeded(history.dropLayoutSteps, {
			prevType: 'custom-grid',
			nextType: 'custom-grid',
			cellsMutated: true,
		});
		history.commitSettingsStep({
			label: 'Pagination → On',
			settings: {
				general: { type: 'custom-grid' },
				layout: { gutter: 10 },
				pagination: { enablePagination: true },
			},
		});

		expect(history.listEntries().map((entry) => entry.type)).toEqual([
			'settings',
			'settings',
		]);

		const undone = history.undo();
		expect(undone.type).toBe('settings');
		expect(undone.settings.pagination).toBeUndefined();
		expect(undone.layout).toEqual(afterMoveCells);
		expect(undone.layout).not.toEqual(beforeCells);
		expect(undone.layout).not.toEqual(packedCells);
	});
});
