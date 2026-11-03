import { isDialogBackdropClick } from './outsideClick';

const dialog = {};
const box = { top: 100, right: 500, bottom: 300, left: 100 };

/**
 * @param {Object} overrides
 * @return {Object} A click on the dialog element.
 */
function click(overrides) {
	return {
		target: dialog,
		currentTarget: dialog,
		detail: 1,
		clientX: 300,
		clientY: 200,
		...overrides,
	};
}

describe('isDialogBackdropClick', () => {
	it('counts a click outside the dialog box', () => {
		expect(isDialogBackdropClick(click({ clientX: 50 }), box)).toBe(true);
		expect(isDialogBackdropClick(click({ clientY: 350 }), box)).toBe(true);
	});

	it('ignores a click on the dialog padding', () => {
		expect(isDialogBackdropClick(click({}), box)).toBe(false);
	});

	it('ignores a click on content inside the dialog', () => {
		expect(
			isDialogBackdropClick(click({ target: {}, clientX: 50 }), box)
		).toBe(false);
	});

	it('ignores a keyboard click, which has no position', () => {
		expect(
			isDialogBackdropClick(
				click({ detail: 0, clientX: 0, clientY: 0 }),
				box
			)
		).toBe(false);
	});
});
