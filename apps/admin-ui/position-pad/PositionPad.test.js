/*
 * Seam: every place on the position pad takes its own click (editor-qa
 * ticket 17: in the settings row the top row's places lost theirs).
 *
 * @jest-environment jsdom
 */
import { readFileSync } from 'fs';
import { join } from 'path';
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { PositionPad } from './PositionPad';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const PLACES = [
	'top_left',
	'top_center',
	'top_right',
	'middle_left',
	'center',
	'middle_right',
	'bottom_left',
	'bottom_center',
	'bottom_right',
];

describe('PositionPad', () => {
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

	it.each(PLACES)('chooses %s when its place is clicked', (place) => {
		const onChange = jest.fn();

		act(() => {
			root.render(
				createElement(PositionPad, {
					positions: PLACES.map((value) => ({ value, label: value })),
					value: 'center',
					onChange,
					'aria-label': 'Position',
				})
			);
		});
		act(() => {
			mount.querySelector(`[aria-label="${place}"]`).click();
		});

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(place);
	});
});

/*
 * jsdom has no layout, so the rule that keeps the rows from overlapping is
 * read from the Sass: a row track never gets shorter than its places, and
 * the pad keeps the width whose 4:3 frame holds three of them.
 */
describe('PositionPad rows', () => {
	const source = readFileSync(join(__dirname, '_position-pad.scss'), 'utf8');
	const padRule = source.slice(
		source.indexOf('.modula-admin-position-pad {'),
		source.indexOf('.modula-admin-position-pad__guide {')
	);

	it('sizes each row track to at least a place', () => {
		expect(padRule).toMatch(
			/grid-template-rows:\s*repeat\(3,\s*minmax\(24px,\s*1fr\)\)/
		);
	});

	it('keeps a width whose 4:3 frame fits three rows', () => {
		const minWidth = Number(padRule.match(/min-width:\s*(\d+)px/)?.[1]);
		// Three 24px rows, two 2px gaps, 6px padding and a 1px border a side.
		const rowsHeight = 3 * 24 + 2 * 2 + 2 * 6 + 2 * 1;

		expect(padRule).toMatch(/aspect-ratio:\s*4\s*\/\s*3/);
		expect((minWidth * 3) / 4).toBeGreaterThanOrEqual(rowsHeight);
	});
});
