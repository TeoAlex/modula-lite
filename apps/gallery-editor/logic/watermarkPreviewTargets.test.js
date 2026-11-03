import {
	NO_RESTORED_IDS,
	diffWatermarkApplied,
	isWatermarkPreviewTarget,
} from './watermarkPreviewTargets';

const ALL = {
	scope: 'all',
	isSelected: () => false,
	restoredIds: NO_RESTORED_IDS,
};

describe('isWatermarkPreviewTarget', () => {
	it('previews every clean image when Apply covers all images', () => {
		expect(isWatermarkPreviewTarget({ id: 5 }, ALL)).toBe(true);
		expect(
			isWatermarkPreviewTarget({ id: 5, watermarkApplied: false }, ALL)
		).toBe(true);
	});

	it('never previews a burned image or a row without an attachment', () => {
		expect(
			isWatermarkPreviewTarget({ id: 5, watermarkApplied: true }, ALL)
		).toBe(false);
		expect(
			isWatermarkPreviewTarget({ id: 5, watermarkApplied: '1' }, ALL)
		).toBe(false);
		expect(isWatermarkPreviewTarget({ id: 0 }, ALL)).toBe(false);
		expect(isWatermarkPreviewTarget(null, ALL)).toBe(false);
	});

	it('previews only the selected images with "Selected only"', () => {
		const selected = {
			...ALL,
			scope: 'selected',
			isSelected: (id) => id === 2 || id === 3,
		};
		expect(isWatermarkPreviewTarget({ id: 2 }, selected)).toBe(true);
		expect(isWatermarkPreviewTarget({ id: 3 }, selected)).toBe(true);
		expect(isWatermarkPreviewTarget({ id: 4 }, selected)).toBe(false);
	});

	it('previews nothing with "Selected only" and no selection', () => {
		const none = { ...ALL, scope: 'selected' };
		expect(isWatermarkPreviewTarget({ id: 2 }, none)).toBe(false);
	});

	it('leaves the images Remove just restored clean', () => {
		const restored = { ...ALL, restoredIds: new Set([7]) };
		expect(isWatermarkPreviewTarget({ id: 7 }, restored)).toBe(false);
		expect(isWatermarkPreviewTarget({ id: 8 }, restored)).toBe(true);
	});
});

describe('diffWatermarkApplied', () => {
	it('reports images that went from watermarked to clean', () => {
		const first = diffWatermarkApplied(new Map(), [
			{ id: 1, watermarkApplied: true },
			{ id: 2, watermarkApplied: true },
			{ id: 3, watermarkApplied: false },
		]);
		expect(first.restoredIds).toEqual([]);

		const second = diffWatermarkApplied(first.applied, [
			{ id: 1, watermarkApplied: false },
			{ id: 2, watermarkApplied: true },
			{ id: 3, watermarkApplied: false },
		]);
		expect(second.restoredIds).toEqual([1]);
		expect(second.applied.get(1)).toBe(false);
	});

	it('does not report an Apply, or a first sight of a clean image', () => {
		const { restoredIds } = diffWatermarkApplied(new Map([[3, false]]), [
			{ id: 3, watermarkApplied: true },
			{ id: 4 },
		]);
		expect(restoredIds).toEqual([]);
	});

	it('keeps records across a store refresh that empties the list', () => {
		const before = diffWatermarkApplied(new Map(), [
			{ id: 1, watermarkApplied: true },
		]);
		const emptied = diffWatermarkApplied(before.applied, []);
		const after = diffWatermarkApplied(emptied.applied, [
			{ id: 1, watermarkApplied: false },
		]);
		expect(after.restoredIds).toEqual([1]);
	});
});
