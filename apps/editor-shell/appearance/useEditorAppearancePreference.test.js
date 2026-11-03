/*
 * Seam: the appearance both editors paint (gallery and Pro albums), as their
 * shared appearance provider holds it. The stored preference is resolved
 * against the OS at load and again on each explicit choice, never on its own
 * (ADR 0014), and the result is mirrored on `<html>` and the takeover mount
 * (album-editor-1to1 ticket 17).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { useEditorAppearancePreference } from './useEditorAppearancePreference';
import {
	APPEARANCE_DARK,
	APPEARANCE_LIGHT,
	APPEARANCE_SYSTEM,
	SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR,
	SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
} from './settingsEditorAppearance';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

let isOsDark = false;
let editor = null;

function Probe() {
	editor = useEditorAppearancePreference();
	return null;
}

function readPainted() {
	return {
		app: editor.appearance,
		html: document.documentElement.getAttribute(
			SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
		),
		mount: document
			.querySelector('.modula-takeover__mount')
			.getAttribute('data-appearance'),
	};
}

function paintedEverywhere(appearance) {
	return { app: appearance, html: appearance, mount: appearance };
}

describe('useEditorAppearancePreference', () => {
	let mount;
	let root;
	let previousMatchMedia;

	function renderEditor() {
		act(() => {
			root.render(createElement(Probe));
		});
	}

	beforeEach(() => {
		isOsDark = false;
		previousMatchMedia = window.matchMedia;
		window.matchMedia = (query) => ({
			matches: query === '(prefers-color-scheme: dark)' && isOsDark,
		});
		window.localStorage.removeItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY);
		document.documentElement.removeAttribute(
			SETTINGS_EDITOR_APPEARANCE_DOCUMENT_ATTR
		);
		// The boot shell's mount, painted before React from the html attribute.
		mount = document.createElement('div');
		mount.className = 'modula-takeover__mount';
		mount.setAttribute('data-appearance', APPEARANCE_LIGHT);
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
		window.matchMedia = previousMatchMedia;
		editor = null;
	});

	it('paints dark for System on a dark OS', () => {
		isOsDark = true;
		renderEditor();
		expect(editor.preference).toBe(APPEARANCE_SYSTEM);
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_DARK));
	});

	it('paints light for System on a light OS', () => {
		isOsDark = false;
		renderEditor();
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_LIGHT));
	});

	it('keeps a stored Light over a dark OS', () => {
		isOsDark = true;
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			APPEARANCE_LIGHT
		);
		renderEditor();
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_LIGHT));
	});

	it('keeps a stored Dark over a light OS', () => {
		isOsDark = false;
		window.localStorage.setItem(
			SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY,
			APPEARANCE_DARK
		);
		renderEditor();
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_DARK));
	});

	it('does not repaint when the OS changes without a choice', () => {
		isOsDark = true;
		renderEditor();
		isOsDark = false;
		renderEditor();
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_DARK));
	});

	it('repaints from the current OS when System is chosen again', () => {
		isOsDark = true;
		renderEditor();
		isOsDark = false;
		act(() => editor.setPreference(APPEARANCE_SYSTEM));
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_LIGHT));
	});

	it('paints an explicit choice and stores it', () => {
		isOsDark = true;
		renderEditor();
		act(() => editor.setPreference(APPEARANCE_LIGHT));
		expect(editor.preference).toBe(APPEARANCE_LIGHT);
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_LIGHT));
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBe(APPEARANCE_LIGHT);
	});

	it('ignores a choice that is not a preference', () => {
		isOsDark = true;
		renderEditor();
		act(() => editor.setPreference('midnight'));
		expect(editor.preference).toBe(APPEARANCE_SYSTEM);
		expect(readPainted()).toEqual(paintedEverywhere(APPEARANCE_DARK));
		expect(
			window.localStorage.getItem(SETTINGS_EDITOR_APPEARANCE_STORAGE_KEY)
		).toBeNull();
	});
});
