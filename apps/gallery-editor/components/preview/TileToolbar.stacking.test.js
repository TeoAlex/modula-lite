/*
 * Seam: the selected Freeform tile's canvas toolbar offers every stacking step
 * of the image panel's Stacking box, Send to back included (editor QA
 * 2026-10-29, ticket 12), each as a labelled icon button that a step with no
 * effect disables.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import TileToolbar from './TileToolbar';
import { FREEFORM_STACKING_STEPS } from '../../utils/freeformStacking';

// The editor-shell barrel pulls the whole takeover shell into jsdom.
jest.mock('editor-shell', () => ({
	AdminUiScope: ({ children }) => children,
}));

window.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

beforeEach(() => {
	container = document.createElement('div');
	document.body.appendChild(container);
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
	container.remove();
});

test('the canvas toolbar lists all four stacking steps with icons, Send to back last', () => {
	const onClick = jest.fn();
	const stacking = FREEFORM_STACKING_STEPS.map((step) => ({
		...step,
		disabled: step.action === 'forward',
		onClick: () => onClick(step.action),
	}));
	act(() =>
		root.render(
			createElement(TileToolbar, {
				findSelectButton: () => null,
				edit: null,
				stacking,
				onRemove: null,
			})
		)
	);
	const buttons = [...container.querySelectorAll('button')];
	expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
		'Bring to front',
		'Move forward',
		'Move backward',
		'Send to back',
	]);
	expect(buttons.every((button) => button.querySelector('svg path'))).toBe(
		true
	);
	expect(buttons.map((button) => button.disabled)).toEqual([
		false,
		true,
		false,
		false,
	]);
	act(() => buttons[3].click());
	expect(onClick).toHaveBeenCalledWith('back');
});
