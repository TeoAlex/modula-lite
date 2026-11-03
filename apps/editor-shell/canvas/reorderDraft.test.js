import {
	dropReorderKey,
	moveReorderKey,
	reconcileReorderKeys,
} from './reorderDraft';

describe('reconcileReorderKeys', () => {
	it('keeps the draft order while the item set is the same', () => {
		const draft = ['c', 'a', 'b'];
		expect(reconcileReorderKeys(draft, ['a', 'b', 'c'])).toBe(draft);
	});

	it('takes the document order when an item came or went', () => {
		expect(reconcileReorderKeys(['b', 'a'], ['a', 'b', 'c'])).toEqual([
			'a',
			'b',
			'c',
		]);
		expect(reconcileReorderKeys(['b', 'a', 'c'], ['a', 'c'])).toEqual([
			'a',
			'c',
		]);
		expect(reconcileReorderKeys(['b', 'a'], ['a', 'd'])).toEqual([
			'a',
			'd',
		]);
	});

	it('takes the document order when the draft is empty', () => {
		expect(reconcileReorderKeys([], ['a'])).toEqual(['a']);
	});
});

describe('moveReorderKey', () => {
	it('moves an item one place backward or forward', () => {
		expect(moveReorderKey(['a', 'b', 'c'], 'b', -1)).toEqual([
			'b',
			'a',
			'c',
		]);
		expect(moveReorderKey(['a', 'b', 'c'], 'b', 1)).toEqual([
			'a',
			'c',
			'b',
		]);
	});

	it('leaves the order alone past either end or for an unknown item', () => {
		const keys = ['a', 'b'];
		expect(moveReorderKey(keys, 'a', -1)).toBe(keys);
		expect(moveReorderKey(keys, 'b', 1)).toBe(keys);
		expect(moveReorderKey(keys, 'z', 1)).toBe(keys);
	});
});

describe('dropReorderKey', () => {
	it('puts the dragged item at the place of the one it was dropped on', () => {
		expect(dropReorderKey(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual([
			'b',
			'c',
			'a',
			'd',
		]);
		expect(dropReorderKey(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual([
			'a',
			'd',
			'b',
			'c',
		]);
	});

	it('leaves the order alone for a drop on itself or an unknown item', () => {
		const keys = ['a', 'b'];
		expect(dropReorderKey(keys, 'a', 'a')).toBe(keys);
		expect(dropReorderKey(keys, 'a', 'z')).toBe(keys);
		expect(dropReorderKey(keys, 'z', 'a')).toBe(keys);
	});
});
