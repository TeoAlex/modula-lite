import { gridIndexForKey } from './gridKeys';

// A 3 × 3 pad, numbered row by row:
// 0 1 2
// 3 4 5
// 6 7 8
describe('gridIndexForKey', () => {
	it.each([
		['ArrowRight', 4, 5],
		['ArrowLeft', 4, 3],
		['ArrowUp', 4, 1],
		['ArrowDown', 4, 7],
		['Home', 4, 0],
		['End', 4, 8],
	])('%s from cell %i goes to %i', (key, from, to) => {
		expect(gridIndexForKey(key, from, 3, 9)).toBe(to);
	});

	it.each([
		['ArrowRight', 2],
		['ArrowLeft', 3],
		['ArrowUp', 1],
		['ArrowDown', 7],
	])('%s stops at the edge (cell %i)', (key, edge) => {
		expect(gridIndexForKey(key, edge, 3, 9)).toBe(edge);
	});

	it('ignores other keys', () => {
		expect(gridIndexForKey('Enter', 4, 3, 9)).toBeNull();
	});
});
