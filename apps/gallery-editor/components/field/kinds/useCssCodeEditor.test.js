/*
 * Seam: the Custom CSS code editor's textarea props as the settings form
 * drives them. The host holds the stored value like the form does;
 * `saveResponse()` replaces it the way an autosave response does (ticket 73).
 * A plain <textarea> stands in for admin-ui's Textarea (Jest here cannot
 * import JSX modules); like it, the host passes onChange the string value.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot, useState } from '@wordpress/element';
import { useCssCodeEditor } from './useCssCodeEditor';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

let saveResponse = null;
let changes = [];

function Host({ initial }) {
	const [stored, setStored] = useState(initial);
	saveResponse = setStored;
	const editor = useCssCodeEditor({
		value: stored,
		onChange: (next) => {
			changes.push(next);
			setStored(next);
		},
	});
	return createElement('textarea', {
		...editor,
		onChange: (event) => editor.onChange(event.target.value),
	});
}

/**
 * Types into the textarea as the browser does: the DOM value changes, the
 * caret moves, then `input` fires.
 *
 * @param {HTMLTextAreaElement} textarea
 * @param {string}              value
 * @param {number}              caret
 */
function typeValue(textarea, value, caret) {
	const setValue = Object.getOwnPropertyDescriptor(
		window.HTMLTextAreaElement.prototype,
		'value'
	).set;
	act(() => {
		setValue.call(textarea, value);
		textarea.setSelectionRange(caret, caret);
		textarea.dispatchEvent(new Event('input', { bubbles: true }));
	});
}

/**
 * @param {HTMLTextAreaElement} textarea
 * @param {string}              key
 * @param {Object}              [modifiers]
 * @return {boolean} Whether the browser default (leaving the field) still runs.
 */
function pressKey(textarea, key, modifiers = {}) {
	let notPrevented = true;
	act(() => {
		notPrevented = textarea.dispatchEvent(
			new window.KeyboardEvent('keydown', {
				key,
				bubbles: true,
				cancelable: true,
				...modifiers,
			})
		);
	});
	return notPrevented;
}

describe('useCssCodeEditor', () => {
	let container;
	let root;

	function render(initial) {
		act(() => root.render(createElement(Host, { initial })));
		return container.querySelector('textarea');
	}

	beforeEach(() => {
		changes = [];
		container = document.createElement('div');
		document.body.appendChild(container);
		root = createRoot(container);
	});

	afterEach(() => {
		act(() => root.unmount());
		container.remove();
	});

	describe('while typing across an autosave', () => {
		it('keeps the typed text and the caret when the save response differs', () => {
			const textarea = render('.a { color: red; }');
			act(() => textarea.focus());
			typeValue(textarea, '.a {\n  color: red; }', 6);

			act(() => saveResponse('.a { color: red; }'));

			expect(textarea.value).toBe('.a {\n  color: red; }');
			expect(textarea.selectionStart).toBe(6);
		});

		it('takes the stored value when the field loses focus', () => {
			const textarea = render('');
			act(() => textarea.focus());
			typeValue(textarea, '.a { content: "<"; }', 20);
			act(() => saveResponse('.a { content: ""; }'));

			act(() => textarea.blur());

			expect(textarea.value).toBe('.a { content: ""; }');
		});

		it('shows a stored change while it holds no local edits', () => {
			const textarea = render('.a {}');
			act(() => textarea.focus());

			act(() => saveResponse('.b {}'));

			expect(textarea.value).toBe('.b {}');
		});
	});

	describe('Tab', () => {
		it('inserts two spaces at the caret through onChange', () => {
			const textarea = render('.a {\ncolor: red; }');
			act(() => textarea.focus());
			act(() => textarea.setSelectionRange(5, 5));

			const leaves = pressKey(textarea, 'Tab');

			expect(leaves).toBe(false);
			expect(textarea.value).toBe('.a {\n  color: red; }');
			expect(changes).toEqual(['.a {\n  color: red; }']);
			expect(textarea.selectionStart).toBe(7);
			expect(textarea.selectionEnd).toBe(7);
		});

		it('indents each selected line and keeps them selected', () => {
			const textarea = render('a {}\nb {}\nc {}');
			act(() => textarea.focus());
			act(() => textarea.setSelectionRange(0, 9));

			pressKey(textarea, 'Tab');

			expect(textarea.value).toBe('  a {}\n  b {}\nc {}');
			expect(textarea.selectionStart).toBe(0);
			expect(textarea.selectionEnd).toBe(13);
		});

		it('Shift+Tab outdents the caret line and each selected line', () => {
			const textarea = render('  a {}\n    b {}\nc {}');
			act(() => textarea.focus());
			act(() => textarea.setSelectionRange(4, 4));

			pressKey(textarea, 'Tab', { shiftKey: true });

			expect(textarea.value).toBe('a {}\n    b {}\nc {}');
			expect(textarea.selectionStart).toBe(2);

			act(() => textarea.setSelectionRange(0, textarea.value.length));
			pressKey(textarea, 'Tab', { shiftKey: true });

			expect(textarea.value).toBe('a {}\n  b {}\nc {}');
		});

		it('Shift+Tab keeps a selection ending inside the last indent on that line', () => {
			const textarea = render('  a\n  b');
			act(() => textarea.focus());
			act(() => textarea.setSelectionRange(0, 5));

			pressKey(textarea, 'Tab', { shiftKey: true });

			expect(textarea.value).toBe('a\nb');
			expect(textarea.selectionStart).toBe(0);
			expect(textarea.selectionEnd).toBe(2);
		});

		it('leaves the editor after Escape, then indents again', () => {
			const textarea = render('.a {}');
			act(() => textarea.focus());
			act(() => textarea.setSelectionRange(0, 0));

			pressKey(textarea, 'Escape');
			expect(pressKey(textarea, 'Tab')).toBe(true);
			expect(textarea.value).toBe('.a {}');

			expect(pressKey(textarea, 'Tab')).toBe(false);
			expect(textarea.value).toBe('  .a {}');
		});

		it('leaves browser shortcuts such as Ctrl+Tab alone', () => {
			const textarea = render('.a {}');
			act(() => textarea.focus());

			expect(pressKey(textarea, 'Tab', { ctrlKey: true })).toBe(true);
			expect(textarea.value).toBe('.a {}');
		});
	});
});
