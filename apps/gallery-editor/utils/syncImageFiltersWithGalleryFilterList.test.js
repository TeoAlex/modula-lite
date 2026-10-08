/**
 * Seam: gallery filter list ↔ image tag sync must not wipe tags on empty list.
 *
 * @package
 */

jest.mock('gallery-shared/preview', () => ({
	isEmbeddedGalleryItemRow: (row) =>
		Boolean(
			row && (row.type === 'content_block' || row.type === 'shortcode')
		),
	isContentBlockGalleryItemRow: () => false,
}));

import {
	stripOrphanedImageFiltersFromCoreItems,
	stripRemovedImageFiltersFromCoreItems,
} from './syncImageFiltersWithGalleryFilterList';

describe('stripOrphanedImageFiltersFromCoreItems', () => {
	const items = [
		{ id: 1, filters: 'hello,world' },
		{ id: 2, filters: 'extra' },
	];

	it('does not mass-strip image tags when the gallery filter list is empty', () => {
		const { items: next, changed } = stripOrphanedImageFiltersFromCoreItems(
			items,
			[]
		);
		expect(changed).toBe(false);
		expect(next).toEqual(items);
	});

	it('does not mass-strip when the gallery list is placeholder-only', () => {
		const { items: next, changed } = stripOrphanedImageFiltersFromCoreItems(
			items,
			['', '  ']
		);
		expect(changed).toBe(false);
		expect(next).toEqual(items);
	});

	it('still strips orphans when the gallery list has real names', () => {
		const { items: next, changed } = stripOrphanedImageFiltersFromCoreItems(
			items,
			['hello', 'world']
		);
		expect(changed).toBe(true);
		expect(next[0].filters).toBe('hello,world');
		expect(next[1].filters).toBe('');
	});
});

describe('stripRemovedImageFiltersFromCoreItems', () => {
	it('removes only the named tags', () => {
		const { items: next, changed } = stripRemovedImageFiltersFromCoreItems(
			[{ id: 1, filters: 'hello,world' }],
			['world']
		);
		expect(changed).toBe(true);
		expect(next[0].filters).toBe('hello');
	});

	it('clears every tag when all gallery filter names are dismissed', () => {
		const { items: next, changed } = stripRemovedImageFiltersFromCoreItems(
			[
				{ id: 1, filters: 'alpha,beta' },
				{ id: 2, filters: 'beta' },
			],
			['alpha', 'beta']
		);
		expect(changed).toBe(true);
		expect(next[0].filters).toBe('');
		expect(next[1].filters).toBe('');
	});
});
