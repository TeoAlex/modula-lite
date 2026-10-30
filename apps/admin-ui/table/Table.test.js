/*
 * Seam: the admin-ui Table as a page drives it (Content page ticket 02).
 * The page owns rows, selection, filters and the expanded row; the Table
 * reports changes and moves focus.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot, useState } from '@wordpress/element';
import { Table, TableHoverLine } from './Table';
import {
	selectAllState,
	selectionAfterSelectAll,
	toggleValue,
} from './tableSelection';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const ROWS = [
	{ id: 1, title: 'Weddings' },
	{ id: 2, title: 'Travel' },
	{ id: 3, title: 'Studio' },
];

const TYPE_OPTIONS = [
	{ value: 'masonry', label: 'Masonry', count: 2 },
	{ value: 'slider', label: 'Slider', count: 1 },
];

/**
 * Holds what a page holds and renders the Table with it.
 *
 * @param {Object}   props
 * @param {Array}    [props.rows]
 * @param {Array}    [props.initialSelection]
 * @param {Array}    [props.initialTypes]
 * @param {Function} [props.onSelectionChange]
 * @param {Function} [props.onSelectionSource] Receives the change's `{ selectAll }`.
 * @param {Function} [props.isSelectable]
 */
function Harness({
	rows = ROWS,
	initialSelection = [],
	initialTypes = [],
	onSelectionChange = () => {},
	onSelectionSource = () => {},
	isSelectable,
}) {
	const [selectedIds, setSelectedIds] = useState(initialSelection);
	const [types, setTypes] = useState(initialTypes);
	const [expandedId, setExpandedId] = useState(null);

	return createElement(Table, {
		label: 'Galleries',
		rows,
		getRowId: (row) => row.id,
		selection: {
			selectedIds,
			onChange: (next, source) => {
				onSelectionChange(next);
				onSelectionSource(source);
				setSelectedIds(next);
			},
			selectAllLabel: 'Select all',
			rowLabel: (row) => `Select ${row.title}`,
			isSelectable,
		},
		columns: [
			{
				id: 'title',
				label: 'Gallery',
				render: (row) =>
					createElement(
						'div',
						null,
						row.title,
						createElement(
							TableHoverLine,
							{
								hover: createElement(
									'button',
									{
										type: 'button',
										onClick: () => setExpandedId(row.id),
									},
									`Quick Edit ${row.title}`
								),
							},
							'12 photos'
						)
					),
			},
			{
				id: 'type',
				label: 'Type',
				width: '170px',
				render: () => 'Masonry',
				filter: {
					label: 'Filter by type',
					options: TYPE_OPTIONS,
					value: types,
					onChange: setTypes,
					clearLabel: 'Clear filter',
				},
			},
		],
		expandedRowId: expandedId,
		renderExpansion: (row) =>
			createElement('input', {
				'aria-label': `Title of ${row.title}`,
				defaultValue: row.title,
			}),
		onExpansionClose: () => setExpandedId(null),
		emptyMessage: 'No galleries yet',
	});
}

describe('table selection rules', () => {
	it('reads none, some or all of the shown rows', () => {
		expect(selectAllState([1, 2], [])).toBe('none');
		expect(selectAllState([1, 2], [2])).toBe('some');
		expect(selectAllState([1, 2], [1, 2])).toBe('all');
		// A row selected on another page does not count.
		expect(selectAllState([1, 2], [9])).toBe('none');
	});

	it('selects every shown row from none, and clears from some or all', () => {
		expect(selectionAfterSelectAll([1, 2], [])).toEqual([1, 2]);
		expect(selectionAfterSelectAll([1, 2], [1])).toEqual([]);
		expect(selectionAfterSelectAll([1, 2], [1, 2])).toEqual([]);
	});

	it('toggles one value and keeps the order of the rest', () => {
		expect(toggleValue(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
		expect(toggleValue(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
	});
});

describe('Table', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	function render(props = {}) {
		act(() => {
			root.render(createElement(Harness, props));
		});
	}

	function selectAll() {
		return mount.querySelector('input[aria-label="Select all"]');
	}

	function click(element) {
		act(() => {
			element.click();
		});
	}

	function focus(element) {
		act(() => {
			element.focus();
		});
	}

	function pressEscape(element) {
		act(() => {
			element.dispatchEvent(
				new window.KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true,
				})
			);
		});
	}

	function filterTrigger() {
		return mount.querySelector('.modula-admin-table__filter');
	}

	function filterItems() {
		return [...document.querySelectorAll('[role="menuitemcheckbox"]')];
	}

	describe('select-all', () => {
		it('is unchecked with no row selected and selects every row', () => {
			const onSelectionChange = jest.fn();
			render({ onSelectionChange });

			expect(selectAll().checked).toBe(false);
			expect(selectAll().indeterminate).toBe(false);

			click(selectAll());

			expect(onSelectionChange).toHaveBeenLastCalledWith([1, 2, 3]);
			expect(selectAll().checked).toBe(true);
		});

		it('is indeterminate with some rows selected and clears them', () => {
			const onSelectionChange = jest.fn();
			render({ initialSelection: [2], onSelectionChange });

			expect(selectAll().indeterminate).toBe(true);
			expect(selectAll().checked).toBe(false);

			click(selectAll());

			expect(onSelectionChange).toHaveBeenLastCalledWith([]);
			expect(selectAll().indeterminate).toBe(false);
		});

		it('becomes indeterminate when a row checkbox is checked', () => {
			render();

			click(mount.querySelector('input[aria-label="Select Travel"]'));

			expect(selectAll().indeterminate).toBe(true);
		});

		it('tells a head change from a row change', () => {
			const onSelectionSource = jest.fn();
			render({ onSelectionSource });

			click(mount.querySelector('input[aria-label="Select Travel"]'));
			expect(onSelectionSource).toHaveBeenLastCalledWith({
				selectAll: false,
			});

			click(selectAll());
			expect(onSelectionSource).toHaveBeenLastCalledWith({
				selectAll: true,
			});
		});

		it('leaves rows that are not selectable without a checkbox and out of select-all', () => {
			const onSelectionChange = jest.fn();
			render({
				onSelectionChange,
				isSelectable: (row) => 2 !== row.id,
			});

			expect(
				mount.querySelector('input[aria-label="Select Travel"]')
			).toBeNull();

			click(selectAll());

			expect(onSelectionChange).toHaveBeenLastCalledWith([1, 3]);
			expect(selectAll().checked).toBe(true);
		});

		it('is disabled when no row is selectable', () => {
			render({ isSelectable: () => false });

			expect(selectAll().disabled).toBe(true);
		});

		it('is disabled with no rows, which show the empty message', () => {
			render({ rows: [] });

			expect(selectAll().disabled).toBe(true);
			expect(
				mount.querySelector('.modula-admin-table__empty').textContent
			).toBe('No galleries yet');
		});
	});

	describe('column filter', () => {
		it('checks options without closing, marks the head and clears', () => {
			render();

			expect(filterTrigger().classList.contains('is-active')).toBe(false);

			click(filterTrigger());
			click(filterItems()[0]);

			// The menu stays open for the next pick.
			expect(filterItems()[0].getAttribute('aria-checked')).toBe('true');

			click(filterItems()[1]);

			expect(
				filterItems().map((item) => item.getAttribute('aria-checked'))
			).toEqual(['true', 'true']);
			expect(filterTrigger().classList.contains('is-active')).toBe(true);
			expect(filterTrigger().textContent).toContain('2');

			click(filterItems()[0]);

			expect(filterTrigger().textContent).toContain('1');

			const clear = [
				...document.querySelectorAll('[role="menuitem"]'),
			].find((item) => 'Clear filter' === item.textContent);
			click(clear);

			expect(filterTrigger().classList.contains('is-active')).toBe(false);
			expect(document.querySelector('[role="menu"]')).toBeNull();
			expect(document.activeElement).toBe(filterTrigger());
		});

		it('offers Clear only while the filter is active', () => {
			render({ initialTypes: [] });

			click(filterTrigger());

			expect(
				document.querySelector('.modula-admin-table__filter-clear')
			).toBeNull();
		});
	});

	describe('hover line', () => {
		it('swaps to the hover content when focus enters the row', () => {
			render();
			const line = mount.querySelector('.modula-admin-table__hover-line');
			const rest = line.querySelector('.modula-admin-table__hover-rest');

			expect(line.classList.contains('is-active')).toBe(false);
			expect(rest.getAttribute('aria-hidden')).toBeNull();

			focus(line.querySelector('button'));

			expect(line.classList.contains('is-active')).toBe(true);
			expect(rest.getAttribute('aria-hidden')).toBe('true');

			// Focus moving to another row swaps this one back.
			focus(mount.querySelector('input[aria-label="Select Studio"]'));

			expect(line.classList.contains('is-active')).toBe(false);
		});
	});

	describe('expansion row', () => {
		it('takes focus when it opens and returns it on Escape', () => {
			render();
			const quickEdit = [...mount.querySelectorAll('button')].find(
				(button) => 'Quick Edit Travel' === button.textContent
			);

			focus(quickEdit);
			click(quickEdit);

			const field = mount.querySelector(
				'input[aria-label="Title of Travel"]'
			);
			expect(field).not.toBeNull();
			expect(document.activeElement).toBe(field);
			// The expansion sits right under its row.
			expect(
				field.closest('tr').previousElementSibling.textContent
			).toContain('Travel');

			pressEscape(field);

			expect(
				mount.querySelector('.modula-admin-table__expansion')
			).toBeNull();
			expect(document.activeElement).toBe(quickEdit);
		});

		it('stays open on the Escape that ends an IME composition', () => {
			render();
			const quickEdit = [...mount.querySelectorAll('button')].find(
				(button) => 'Quick Edit Travel' === button.textContent
			);
			focus(quickEdit);
			click(quickEdit);
			const field = mount.querySelector(
				'input[aria-label="Title of Travel"]'
			);

			act(() => {
				field.dispatchEvent(
					new window.KeyboardEvent('keydown', {
						key: 'Escape',
						bubbles: true,
						isComposing: true,
					})
				);
			});

			expect(
				mount.querySelector('.modula-admin-table__expansion')
			).not.toBeNull();
		});
	});

	it('shows skeleton rows while loading', () => {
		act(() => {
			root.render(
				createElement(Table, {
					label: 'Galleries',
					rows: [],
					getRowId: (row) => row.id,
					columns: [
						{ id: 'title', label: 'Gallery', render: () => '' },
					],
					loading: true,
					loadingRows: 3,
				})
			);
		});

		expect(mount.querySelector('table').getAttribute('aria-busy')).toBe(
			'true'
		);
		expect(mount.querySelectorAll('.modula-admin-skeleton')).toHaveLength(
			3
		);
		expect(mount.querySelector('.modula-admin-table__empty')).toBeNull();
	});
});
