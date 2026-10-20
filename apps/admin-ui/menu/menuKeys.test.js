import { menuIndexForKey } from './menuKeys';

describe('menuIndexForKey', () => {
	it.each([
		['ArrowDown', 0, 1],
		['ArrowDown', 2, 0],
		['ArrowUp', 0, 2],
		['ArrowUp', 2, 1],
		['Home', 2, 0],
		['End', 0, 2],
	])('%s from item %i of 3 goes to %i', (key, from, to) => {
		expect(menuIndexForKey(key, from, 3)).toBe(to);
	});

	it('starts from the first item when none has focus', () => {
		expect(menuIndexForKey('ArrowDown', -1, 3)).toBe(0);
		expect(menuIndexForKey('ArrowUp', -1, 3)).toBe(2);
	});

	it('ignores other keys and empty menus', () => {
		expect(menuIndexForKey('Enter', 1, 3)).toBeNull();
		expect(menuIndexForKey('ArrowDown', -1, 0)).toBeNull();
	});
});
