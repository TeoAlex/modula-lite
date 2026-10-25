/**
 * Seam: the filter tags an item carries (a gallery image, an album member)
 * against the editor's filter name list, shared by the gallery editor and the
 * Albums editor.
 *
 * @package
 */

import {
	countFilterTags,
	filterListNames,
	formatFilterTags,
	mergeFilterTagsIntoList,
	parseFilterTags,
	stripFilterTags,
	stripOrphanFilterTags,
} from './filterTags';

describe('parseFilterTags / formatFilterTags', () => {
	it('reads comma-separated text or a list, trimmed, without blanks', () => {
		expect(parseFilterTags(' a, b ,,c ')).toEqual(['a', 'b', 'c']);
		expect(parseFilterTags([' a ', '', 7])).toEqual(['a', '7']);
		expect(parseFilterTags(undefined)).toEqual([]);
	});

	it('writes a list as comma-separated text and keeps text as it is', () => {
		expect(formatFilterTags([' a', 'b ', ''])).toBe('a,b');
		expect(formatFilterTags('a, b')).toBe('a, b');
		expect(formatFilterTags(null)).toBe('');
	});

	// Stored as the PHP helpers and the classic screens write it.
	it('keeps a comma inside a name as &#44; in the text', () => {
		expect(formatFilterTags(['Kids', ' Rock, pop '])).toBe(
			'Kids,Rock&#44; pop'
		);
		expect(parseFilterTags('Kids,Rock&#44; pop')).toEqual([
			'Kids',
			'Rock, pop',
		]);
		expect(
			parseFilterTags(formatFilterTags(['Rock, pop', 'Jazz']))
		).toEqual(['Rock, pop', 'Jazz']);
	});
});

describe('filterListNames', () => {
	it('keeps the list’s trimmed, non-empty names', () => {
		expect(filterListNames([' Kids ', '', 'Pets'])).toEqual([
			'Kids',
			'Pets',
		]);
		expect(filterListNames('Kids')).toEqual([]);
	});
});

describe('countFilterTags', () => {
	it('counts the rows that carry each name', () => {
		const counts = countFilterTags([
			{ filters: 'Kids,Pets' },
			{ filters: 'Kids' },
			{ filters: '' },
		]);
		expect([...counts]).toEqual([
			['Kids', 2],
			['Pets', 1],
		]);
	});

	it('counts a name with a comma once', () => {
		const counts = countFilterTags([{ filters: 'Rock&#44; pop,Kids' }]);
		expect([...counts]).toEqual([
			['Rock, pop', 1],
			['Kids', 1],
		]);
	});
});

describe('stripFilterTags', () => {
	const rows = [
		{ id: 1, filters: 'Kids,Pets' },
		{ id: 2, filters: 'Pets' },
		{ id: 3, type: 'embed', filters: 'Pets' },
	];

	it('removes the names from every taggable row', () => {
		const { items, changed } = stripFilterTags(
			rows,
			[' Pets'],
			(row) => row.type !== 'embed'
		);
		expect(changed).toBe(true);
		expect(items).toEqual([
			{ id: 1, filters: 'Kids' },
			{ id: 2, filters: '' },
			rows[2],
		]);
	});

	it('returns the rows unchanged when no name is removed', () => {
		expect(stripFilterTags(rows, ['Birds'])).toEqual({
			items: rows,
			changed: false,
		});
		expect(stripFilterTags(rows, [])).toEqual({
			items: rows,
			changed: false,
		});
	});

	it('keeps a remaining name’s comma encoded', () => {
		const { items } = stripFilterTags(
			[{ id: 1, filters: 'Kids,Rock&#44; pop' }],
			['Kids']
		);
		expect(items).toEqual([{ id: 1, filters: 'Rock&#44; pop' }]);
	});
});

describe('stripOrphanFilterTags', () => {
	const rows = [
		{ id: 1, filters: 'Kids,Old' },
		{ id: 2, filters: 'Old' },
	];

	it('removes names the list no longer has', () => {
		const { items, changed } = stripOrphanFilterTags(rows, ['Kids']);
		expect(changed).toBe(true);
		expect(items.map((row) => row.filters)).toEqual(['Kids', '']);
	});

	it('keeps a listed name with a comma', () => {
		const tagged = [{ id: 1, filters: 'Rock&#44; pop,Old' }];
		const { items } = stripOrphanFilterTags(tagged, ['Rock, pop']);
		expect(items).toEqual([{ id: 1, filters: 'Rock&#44; pop' }]);
	});

	it('leaves every name when the list is empty or placeholder-only', () => {
		expect(stripOrphanFilterTags(rows, ['', ' '])).toEqual({
			items: rows,
			changed: false,
		});
	});
});

describe('mergeFilterTagsIntoList', () => {
	it('appends names the list lacks', () => {
		expect(mergeFilterTagsIntoList(['Kids'], ['Kids', ' Pets '])).toEqual([
			'Kids',
			'Pets',
		]);
		expect(mergeFilterTagsIntoList(undefined, ['Pets'])).toEqual(['Pets']);
	});

	it('returns null when every name is already listed', () => {
		expect(mergeFilterTagsIntoList(['Kids'], ['Kids', ''])).toBeNull();
		expect(mergeFilterTagsIntoList(['Kids'], [])).toBeNull();
	});
});
