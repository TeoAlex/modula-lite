import { focusTrapTarget } from './focusTrapTarget';

describe('focusTrapTarget', () => {
	it('wraps Tab from the last control to the first', () => {
		expect(focusTrapTarget(false, 2, 3)).toBe(0);
	});

	it('wraps Shift+Tab from the first control to the last', () => {
		expect(focusTrapTarget(true, 0, 3)).toBe(2);
	});

	it('leaves Tab between inner controls to the browser', () => {
		expect(focusTrapTarget(false, 0, 3)).toBeNull();
		expect(focusTrapTarget(true, 2, 3)).toBeNull();
	});

	it('brings focus back in when it is outside the panel', () => {
		expect(focusTrapTarget(false, -1, 3)).toBe(0);
		expect(focusTrapTarget(true, -1, 3)).toBe(2);
	});

	it('does nothing for a panel without controls', () => {
		expect(focusTrapTarget(false, -1, 0)).toBeNull();
	});
});
