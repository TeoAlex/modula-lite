import { EMPTY_PICKER_SELECTION, pressPickerItem } from './pickerSelection';

const items = [1, 2, 3, 4, 5].map((id) => ({ id }));

function press(selection, id, shiftKey = false, grid = items) {
	return pressPickerItem(selection, id, grid, { shiftKey });
}

function picked(selection) {
	return [...selection.selectedIds].sort((a, b) => a - b);
}

describe('pressPickerItem', () => {
	it('toggles an item on a plain press', () => {
		const one = press(EMPTY_PICKER_SELECTION, 2);
		expect(picked(one)).toEqual([2]);

		const two = press(one, 4);
		expect(picked(two)).toEqual([2, 4]);

		expect(picked(press(two, 2))).toEqual([4]);
	});

	it('picks the range from the last plain press on a Shift press', () => {
		const range = press(press(EMPTY_PICKER_SELECTION, 2), 4, true);
		expect(picked(range)).toEqual([2, 3, 4]);
	});

	it('picks a range upwards', () => {
		const range = press(press(EMPTY_PICKER_SELECTION, 4), 1, true);
		expect(picked(range)).toEqual([1, 2, 3, 4]);
	});

	it('keeps earlier picks and the anchor across Shift presses', () => {
		const first = press(press(EMPTY_PICKER_SELECTION, 1), 3);
		const range = press(first, 4, true);
		expect(picked(range)).toEqual([1, 3, 4]);

		expect(picked(press(range, 5, true))).toEqual([1, 3, 4, 5]);
	});

	it('skips items that cannot be picked', () => {
		const grid = [{ id: 1 }, { id: 2, disabled: true }, { id: 3 }];
		const anchored = press(EMPTY_PICKER_SELECTION, 1, false, grid);
		const range = press(anchored, 3, true, grid);
		expect(picked(range)).toEqual([1, 3]);
	});

	it('reaches items loaded after the anchor was pressed', () => {
		const anchored = press(EMPTY_PICKER_SELECTION, 4);
		const longer = [...items, { id: 6 }, { id: 7 }];
		expect(picked(press(anchored, 7, true, longer))).toEqual([4, 5, 6, 7]);
	});

	it('toggles on a Shift press without an anchor in the grid', () => {
		expect(picked(press(EMPTY_PICKER_SELECTION, 3, true))).toEqual([3]);

		const anchored = press(EMPTY_PICKER_SELECTION, 1);
		const filtered = [{ id: 3 }, { id: 4 }];
		expect(picked(press(anchored, 4, true, filtered))).toEqual([1, 4]);
	});

	it('leaves the selection it was given untouched', () => {
		const one = press(EMPTY_PICKER_SELECTION, 2);
		press(one, 4, true);
		expect(picked(one)).toEqual([2]);
		expect(EMPTY_PICKER_SELECTION.selectedIds.size).toBe(0);
	});
});
