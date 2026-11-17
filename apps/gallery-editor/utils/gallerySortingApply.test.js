/**
 * Seam: the order the File name sort modes give a gallery's items.
 *
 * @jest-environment node
 */
import {
	computeSortedAttachmentOrder,
	GALLERY_SORT_MODES,
	isGallerySortMode,
} from './gallerySortingApply';

jest.mock('../api/wpRestMediaBatchApi', () => ({
	fetchAttachmentSortFields: jest.fn(),
}));

/**
 * @param {Array<[number, string|undefined]>} entries Item id and file name, in the gallery's current order.
 * @param {string}                            mode    Sort mode.
 * @return {number[]} Item ids after the sort.
 */
function sortByFileName(entries, mode) {
	const rows = entries.map(([id]) => ({ id }));
	const media = {};
	for (const [id, fileName] of entries) {
		if (fileName !== undefined) {
			media[id] = { date: '', modified: '', title: '', fileName };
		}
	}
	return computeSortedAttachmentOrder(rows, mode, media);
}

describe('file name sort modes', () => {
	it('are sort modes the editor knows', () => {
		expect(GALLERY_SORT_MODES).toEqual(
			expect.arrayContaining(['fileNameAZ', 'fileNameZA'])
		);
		expect(isGallerySortMode('fileNameAZ')).toBe(true);
		expect(isGallerySortMode('fileNameZA')).toBe(true);
		expect(isGallerySortMode('fileName')).toBe(false);
	});

	it('orders numbers by value, not digit by digit', () => {
		const entries = [
			[1, 'IMG_10'],
			[2, 'IMG_2'],
			[3, 'IMG_1'],
			[4, 'IMG_100'],
		];
		expect(sortByFileName(entries, 'fileNameAZ')).toEqual([3, 2, 1, 4]);
		expect(sortByFileName(entries, 'fileNameZA')).toEqual([4, 1, 2, 3]);
	});

	it('ignores letter case', () => {
		const entries = [
			[1, 'img_3'],
			[2, 'IMG_10'],
			[3, 'IMG_2'],
			[4, 'beach'],
			[5, 'Alps'],
		];
		expect(sortByFileName(entries, 'fileNameAZ')).toEqual([5, 4, 3, 1, 2]);
		expect(sortByFileName(entries, 'fileNameZA')).toEqual([2, 1, 3, 4, 5]);
	});

	it('sorts a duplicate suffix as part of the name', () => {
		const entries = [
			[1, 'IMG_1-2'],
			[2, 'IMG_2'],
			[3, 'IMG_1-1'],
			[4, 'IMG_1'],
		];
		expect(sortByFileName(entries, 'fileNameAZ')).toEqual([4, 3, 1, 2]);
	});

	it('keeps the previous order of items with the same name, in both directions', () => {
		const entries = [
			[1, 'IMG_2'],
			[2, 'IMG_1'],
			[3, 'img_1'],
			[4, 'IMG_1'],
		];
		expect(sortByFileName(entries, 'fileNameAZ')).toEqual([2, 3, 4, 1]);
		expect(sortByFileName(entries, 'fileNameZA')).toEqual([1, 2, 3, 4]);
	});

	it('puts items with no file last, in their previous order, in both directions', () => {
		const entries = [
			[1, ''],
			[2, 'b'],
			[3, undefined],
			[4, 'a'],
			[5, ''],
		];
		expect(sortByFileName(entries, 'fileNameAZ')).toEqual([4, 2, 1, 3, 5]);
		expect(sortByFileName(entries, 'fileNameZA')).toEqual([2, 4, 1, 3, 5]);
	});

	it('leaves the other modes as they were', () => {
		const rows = [{ id: 1 }, { id: 2 }];
		const media = {
			1: { date: '2024-01-02', modified: '', title: 'b', fileName: 'a' },
			2: { date: '2024-01-01', modified: '', title: 'a', fileName: 'b' },
		};
		expect(computeSortedAttachmentOrder(rows, 'titleAZ', media)).toEqual([
			2, 1,
		]);
		expect(
			computeSortedAttachmentOrder(rows, 'dateCreatedNew', media)
		).toEqual([1, 2]);
	});
});
