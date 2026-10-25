/**
 * Seam: the filter names a visitor's filter bar matches an item by.
 *
 * @package
 */

import { filterItems, itemFilterTokens } from './clientLogic';

describe('itemFilterTokens', () => {
	it('reads comma-separated filters, trimmed, without blanks', () => {
		expect(itemFilterTokens({ filters: ' Kids, Pets ,,' })).toEqual([
			'Kids',
			'Pets',
		]);
		expect(itemFilterTokens({ filters: '' })).toEqual([]);
	});

	// Stored as the editor, the PHP helpers and the classic screens write it.
	it('reads a comma inside a name written as &#44;', () => {
		expect(itemFilterTokens({ filters: 'Rock&#44; pop,Kids' })).toEqual([
			'Rock, pop',
			'Kids',
		]);
	});
});

describe('filterItems', () => {
	it('matches a filter name with a comma', () => {
		const items = [
			{ id: 1, filters: 'Rock&#44; pop' },
			{ id: 2, filters: 'Rock' },
		];
		expect(
			filterItems(items, 'category', 'Rock, pop').map((item) => item.id)
		).toEqual([1]);
	});
});
