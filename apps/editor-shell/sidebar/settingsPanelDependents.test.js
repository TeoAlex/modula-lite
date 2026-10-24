/* eslint-env jest */
/**
 * Seam: when a host's dependents draw as one ↳ row instead of a box (canvas
 * `buildFields`), as the Albums editor uses it (album 1:1 ticket 18).
 */
import { isSingleRowDependents } from './settingsPanelDependents';

const arrows = {
	type: 'drill',
	id: 'arrows',
	label: 'Arrows',
	nestedUnder: 'slider.arrows',
};

describe('isSingleRowDependents', () => {
	it('draws one shown row as a ↳ row', () => {
		expect(
			isSingleRowDependents(arrows, () => ({ rows: 1, sections: 0 }))
		).toBe(true);
	});

	it.each([
		['two rows', { rows: 2, sections: 0 }],
		['a row and a section', { rows: 1, sections: 1 }],
		['a section only', { rows: 0, sections: 1 }],
		['nothing shown', { rows: 0, sections: 0 }],
	])('keeps the box for %s', (_, shown) => {
		expect(isSingleRowDependents(arrows, () => shown)).toBe(false);
	});

	it('keeps a section that is not a dependents box, without counting it', () => {
		const accordion = { type: 'drill', id: 'captions', label: 'Captions' };
		const countShown = jest.fn(() => ({ rows: 1, sections: 0 }));

		expect(isSingleRowDependents(accordion, countShown)).toBe(false);
		expect(countShown).not.toHaveBeenCalled();
	});
});
