/*
 * Renders a probe component, so the store is read through its hook as the
 * dialog and the Add entries read it.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import {
	closeAddMedia,
	openAddMedia,
	useAddMediaDialog,
} from './addMediaDialogStore';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

let seen = null;

function Probe() {
	seen = useAddMediaDialog();
	return null;
}

describe('addMediaDialogStore', () => {
	let root;

	beforeEach(() => {
		root = createRoot(document.createElement('div'));
		act(() => root.render(createElement(Probe)));
	});

	afterEach(() => {
		act(() => closeAddMedia());
		act(() => root.unmount());
	});

	it('starts closed', () => {
		expect(seen.isOpen).toBe(false);
		expect(seen.openTab).toBeNull();
	});

	it('opens on the Media library by default, as the primary Add', () => {
		act(() => openAddMedia());

		expect(seen.isOpen).toBe(true);
		expect(seen.openTab).toBe('library');
	});

	it('opens on a named tab and switches tabs while open', () => {
		act(() => openAddMedia('upload'));
		expect(seen.openTab).toBe('upload');

		act(() => openAddMedia('link'));
		expect(seen.openTab).toBe('link');
	});

	it('falls back to the Media library for an unknown tab', () => {
		act(() => openAddMedia('zip'));

		expect(seen.openTab).toBe('library');
	});

	it('closes', () => {
		act(() => openAddMedia('upload'));
		act(() => closeAddMedia());

		expect(seen.isOpen).toBe(false);
	});
});
