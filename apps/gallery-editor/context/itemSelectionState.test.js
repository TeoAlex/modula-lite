import {
	INITIAL_ITEM_SELECTION,
	itemSelectionReducer,
} from './itemSelectionState';

const run = (actions, state = INITIAL_ITEM_SELECTION) =>
	actions.reduce(itemSelectionReducer, state);

describe('itemSelectionReducer', () => {
	it('a tile click selects without opening the image panel', () => {
		expect(run([{ type: 'select', index: 2 }])).toEqual({
			selectedIndex: 2,
			editIndex: null,
			view: 'edit',
		});
	});

	it('Edit opens the panel for the selected tile', () => {
		expect(
			run([
				{ type: 'select', index: 2 },
				{ type: 'open', index: 2 },
			])
		).toEqual({ selectedIndex: 2, editIndex: 2, view: 'edit' });
	});

	it('a double-click (two clicks, then the dblclick) opens the panel like Edit', () => {
		expect(
			run([
				{ type: 'select', index: 3 },
				{ type: 'select', index: 3 },
				{ type: 'open', index: 3 },
			])
		).toEqual({ selectedIndex: 3, editIndex: 3, view: 'edit' });
		expect(
			run(
				[
					{ type: 'select', index: 3 },
					{ type: 'select', index: 3 },
					{ type: 'open', index: 3 },
				],
				{ selectedIndex: 1, editIndex: 1, view: 'focus' }
			)
		).toEqual({ selectedIndex: 3, editIndex: 3, view: 'edit' });
	});

	it('with the panel open, selecting another tile moves the panel too', () => {
		expect(
			run([
				{ type: 'open', index: 1 },
				{ type: 'select', index: 4 },
			])
		).toEqual({ selectedIndex: 4, editIndex: 4, view: 'edit' });
	});

	it('panel paging moves the selection', () => {
		expect(
			run([
				{ type: 'open', index: 1 },
				{ type: 'open', index: 2 },
			]).selectedIndex
		).toBe(2);
	});

	it('Image focus keeps the tile selected and returns to the panel', () => {
		const focused = run([{ type: 'openFocus', index: 3 }]);
		expect(focused).toEqual({
			selectedIndex: 3,
			editIndex: 3,
			view: 'focus',
		});
		expect(itemSelectionReducer(focused, { type: 'closeFocus' })).toEqual({
			selectedIndex: 3,
			editIndex: 3,
			view: 'edit',
		});
	});

	it('Back leaves the panel and keeps the selection', () => {
		expect(run([{ type: 'open', index: 1 }, { type: 'back' }])).toEqual({
			selectedIndex: 1,
			editIndex: null,
			view: 'edit',
		});
	});

	it('clear drops the panel and the selection', () => {
		expect(run([{ type: 'open', index: 1 }, { type: 'clear' }])).toEqual(
			INITIAL_ITEM_SELECTION
		);
	});

	it('Escape steps back: focus, then the panel, then the selection', () => {
		const escape = { type: 'escape' };
		let state = run([{ type: 'openFocus', index: 3 }]);
		state = itemSelectionReducer(state, escape);
		expect(state).toEqual({ selectedIndex: 3, editIndex: 3, view: 'edit' });
		state = itemSelectionReducer(state, escape);
		expect(state).toEqual({
			selectedIndex: 3,
			editIndex: null,
			view: 'edit',
		});
		state = itemSelectionReducer(state, escape);
		expect(state).toEqual(INITIAL_ITEM_SELECTION);
	});

	it('Escape with nothing selected leaves the state untouched', () => {
		expect(
			itemSelectionReducer(INITIAL_ITEM_SELECTION, { type: 'escape' })
		).toBe(INITIAL_ITEM_SELECTION);
	});

	it('ignores indices that are not whole non-negative numbers', () => {
		for (const index of [-1, 1.5, NaN, null, undefined, '2']) {
			expect(
				itemSelectionReducer(INITIAL_ITEM_SELECTION, {
					type: 'select',
					index,
				})
			).toBe(INITIAL_ITEM_SELECTION);
		}
	});

	it('rejects unknown actions', () => {
		expect(() =>
			itemSelectionReducer(INITIAL_ITEM_SELECTION, { type: 'nope' })
		).toThrow(/nope/);
	});
});
