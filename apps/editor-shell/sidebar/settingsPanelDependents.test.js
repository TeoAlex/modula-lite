/* eslint-env jest */
/**
 * Seam: when a host's dependents draw as one ↳ row instead of a box (canvas
 * `buildFields`), as the gallery editor and the Albums editor use it (album
 * 1:1 ticket 18, gallery ticket 77).
 */
import {
	countShownBlocks,
	isSingleRowDependents,
} from './settingsPanelDependents';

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

describe('countShownBlocks', () => {
	it('adds the rows each run of fields draws', () => {
		const blocks = [
			{ kind: 'fields', paths: ['slider.autoplaySpeed'] },
			{ kind: 'fields', paths: ['a.desktop', 'a.tablet', 'a.mobile'] },
		];
		// A per-device run draws one row for its three fields.
		const rowsByRun = { 1: 1, 3: 1 };

		expect(
			countShownBlocks(blocks, (paths) => rowsByRun[paths.length])
		).toEqual({ rows: 2, sections: 0 });
	});

	it('counts any other entry as a section', () => {
		const blocks = [
			{ kind: 'fields', paths: ['captions.compactCaptionMinSize'] },
			{ kind: 'entry', entry: { type: 'drill', id: 'nested' } },
			{ kind: 'entry', entry: { type: 'note', text: 'Note' } },
		];

		expect(countShownBlocks(blocks, () => 1)).toEqual({
			rows: 1,
			sections: 2,
		});
	});

	it('shows nothing for no blocks', () => {
		expect(countShownBlocks([], () => 1)).toEqual({
			rows: 0,
			sections: 0,
		});
	});
});
