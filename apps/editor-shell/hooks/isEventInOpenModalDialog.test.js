/*
 * Builds the DOM the guard reads.
 *
 * @jest-environment jsdom
 */
import { isEventInOpenModalDialog } from './useModalEscapeKey';

function keydownFrom(target) {
	return { key: 'Escape', target };
}

describe('isEventInOpenModalDialog', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('is true for a key pressed inside an open dialog', () => {
		document.body.innerHTML =
			'<dialog open><button type="button">Close</button></dialog>';

		expect(
			isEventInOpenModalDialog(
				keydownFrom(document.querySelector('button'))
			)
		).toBe(true);
	});

	it('is false outside a dialog or inside a closed one', () => {
		document.body.innerHTML =
			'<button id="page" type="button">Sort</button><dialog><button id="closed" type="button">Close</button></dialog>';

		expect(
			isEventInOpenModalDialog(
				keydownFrom(document.getElementById('page'))
			)
		).toBe(false);
		expect(
			isEventInOpenModalDialog(
				keydownFrom(document.getElementById('closed'))
			)
		).toBe(false);
	});

	it('is false for a target that is not an element (window)', () => {
		expect(isEventInOpenModalDialog(keydownFrom(window))).toBe(false);
		expect(isEventInOpenModalDialog(keydownFrom(null))).toBe(false);
	});
});
