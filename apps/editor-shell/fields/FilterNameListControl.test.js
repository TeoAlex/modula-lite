/*
 * Seam: the filter name list both editors draw (gallery and Pro albums). A
 * blank row is the schema default's placeholder (`['']`), not a filter: it
 * draws no chip, and the other rows keep their indexes for rename and remove.
 * The stored list itself is passed through as the editor holds it (gallery
 * ticket 83).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot, useState } from '@wordpress/element';
import FilterNameListControl from './FilterNameListControl';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const USAGE = new Map([
	['Weddings', 3],
	['Travel', 1],
]);

/**
 * Holds the list as an editor form would, recording each change.
 *
 * @param {Object}   props
 * @param {unknown}  props.initial
 * @param {Function} props.onChange
 * @param {Function} props.onNamesRemoved
 * @param {Function} props.onRenameDone
 */
function Harness({ initial, onChange, onNamesRemoved, onRenameDone }) {
	const [value, setValue] = useState(initial);
	return createElement(FilterNameListControl, {
		value,
		onChange: (next) => {
			onChange(next);
			setValue(next);
		},
		disabled: false,
		usageByFilter: USAGE,
		listLabel: 'Filter labels',
		renameLabel: (name, count) => `Rename filter ${name} (${count})`,
		onNamesRemoved,
		onRenameDone,
	});
}

describe('FilterNameListControl', () => {
	let mount;
	let root;
	let onChange;
	let onNamesRemoved;
	let onRenameDone;

	function renderList(initial) {
		act(() => {
			root.render(
				createElement(Harness, {
					initial,
					onChange,
					onNamesRemoved,
					onRenameDone,
				})
			);
		});
	}

	function chipNames() {
		return [
			...mount.querySelectorAll(
				'.modula-settings-editor__filter-name-list-chip-wrap'
			),
		].map((chip) => chip.textContent);
	}

	function chipList() {
		return mount.querySelector('[role="list"]');
	}

	function byLabel(label) {
		return mount.querySelector(`[aria-label="${label}"]`);
	}

	function click(element) {
		act(() => {
			element.dispatchEvent(
				new window.MouseEvent('click', { bubbles: true })
			);
		});
	}

	// React tracks an input's value; set it through the native setter so the
	// input event reads as a change.
	function typeInto(input, text) {
		const setNativeValue = Object.getOwnPropertyDescriptor(
			window.HTMLInputElement.prototype,
			'value'
		).set;
		act(() => {
			setNativeValue.call(input, text);
			input.dispatchEvent(new window.Event('input', { bubbles: true }));
		});
	}

	function blur(input) {
		act(() => {
			input.blur();
		});
	}

	function addFilter(name) {
		typeInto(byLabel('New filter name'), name);
		click(
			[...mount.querySelectorAll('button')].find(
				(button) => button.textContent === 'Add'
			)
		);
	}

	beforeEach(() => {
		onChange = jest.fn();
		onNamesRemoved = jest.fn();
		onRenameDone = jest.fn();
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	it('draws no chip for the placeholder list', () => {
		renderList(['']);
		expect(chipList()).toBeNull();
		expect(byLabel('New filter name')).not.toBeNull();
		expect(onChange).not.toHaveBeenCalled();
	});

	it('draws no chip for a cleared list and leaves it as it is', () => {
		renderList([]);
		expect(chipList()).toBeNull();
		expect(onChange).not.toHaveBeenCalled();
	});

	it('draws chips for the names only, with their counts', () => {
		renderList(['Weddings', '', 'Travel', '  ']);
		expect(chipNames()).toEqual(['Weddings3', 'Travel1']);
	});

	it('adds the first name after the placeholder, which the save drops', () => {
		renderList(['']);
		addFilter('Weddings');
		expect(onChange).toHaveBeenLastCalledWith(['', 'Weddings']);
		expect(chipNames()).toEqual(['Weddings3']);
	});

	it('renames the row it was opened on past a blank row', () => {
		renderList(['Weddings', '', 'Travel']);
		click(byLabel('Rename filter Travel (1)'));
		typeInto(byLabel('Filter name'), 'Trips');
		expect(onChange).toHaveBeenLastCalledWith(['Weddings', '', 'Trips']);
	});

	it('keeps a rename field open while its text is cleared', () => {
		renderList(['', 'Weddings']);
		click(byLabel('Rename filter Weddings (3)'));
		typeInto(byLabel('Filter name'), '');
		expect(onChange).toHaveBeenLastCalledWith(['', '']);
		expect(byLabel('Filter name')).not.toBeNull();
	});

	it('removes the row it was asked to past a blank row', () => {
		renderList(['', 'Weddings', 'Travel']);
		click(byLabel('Remove filter Travel'));
		expect(onChange).toHaveBeenLastCalledWith(['', 'Weddings']);
		expect(onNamesRemoved).toHaveBeenCalledWith(['Travel']);
		expect(chipNames()).toEqual(['Weddings3']);
	});

	it('clears the list when the only name is removed', () => {
		renderList(['Weddings']);
		click(byLabel('Remove filter Weddings'));
		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(chipList()).toBeNull();
	});

	// `['']` would read as the placeholder, and the save keeps the stored
	// names over it.
	it('clears the list when the last name goes past a blank row', () => {
		renderList(['', 'Weddings']);
		click(byLabel('Remove filter Weddings'));
		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(onNamesRemoved).toHaveBeenCalledWith(['Weddings']);
		expect(chipList()).toBeNull();
	});

	it('drops the chip of a name renamed to blank, keeping the rest', () => {
		renderList(['Weddings', 'Travel']);
		click(byLabel('Rename filter Weddings (3)'));
		typeInto(byLabel('Filter name'), '');
		blur(byLabel('Filter name'));
		expect(onChange).toHaveBeenLastCalledWith(['', 'Travel']);
		expect(onRenameDone).toHaveBeenCalledTimes(1);
		expect(chipNames()).toEqual(['Travel1']);

		click(byLabel('Remove filter Travel'));
		expect(onChange).toHaveBeenLastCalledWith([]);
	});

	it('clears the list when the only name is renamed to blank', () => {
		renderList(['Weddings']);
		click(byLabel('Rename filter Weddings (3)'));
		typeInto(byLabel('Filter name'), '');
		blur(byLabel('Filter name'));
		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(onRenameDone).toHaveBeenCalledTimes(1);
		expect(chipList()).toBeNull();
	});
});
