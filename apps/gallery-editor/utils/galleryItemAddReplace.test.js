/**
 * Seam: images added to or replacing others in the editor's catalog, as store
 * changes and history steps — Undo takes an added image out and puts a
 * replaced one back, Redo does it again.
 *
 * @jest-environment node
 */

// The preview entry also exports the gallery components (JSX); the rules
// under test only need the row identity and kind modules.
jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
	...jest.requireActual('gallery-shared/video/videoGalleryModel'),
}));

import {
	insertAddedItems,
	replaceItemsInCatalog,
} from './galleryItemAddReplace';
import { applyGalleryItemHistoryOp } from './galleryItemHistory';
import { buildItemRemovalChange } from './galleryItemRemovalHistory';

const catalog = [
	{ id: 11, title: 'Alps' },
	{ id: 12, title: 'Porsche' },
];
const harbour = { id: 83, title: 'Harbour' };
const lighthouse = { id: 84, title: 'Lighthouse' };

describe('adding images', () => {
	it('puts the new items at the end', () => {
		const added = insertAddedItems(catalog, [harbour, lighthouse], 'end');

		expect(added.catalog).toEqual([...catalog, harbour, lighthouse]);
	});

	it('puts the new items at the start', () => {
		const added = insertAddedItems(catalog, [harbour, lighthouse], 'start');

		expect(added.catalog).toEqual([harbour, lighthouse, ...catalog]);
	});

	it('skips images already in the gallery, as add-images did', () => {
		const added = insertAddedItems(
			catalog,
			[{ id: 12, title: 'Porsche again' }, harbour],
			'end'
		);

		expect(added.catalog).toEqual([...catalog, harbour]);
	});

	it('adds nothing when every image is already there', () => {
		expect(
			insertAddedItems(catalog, [{ id: '11', title: 'Alps' }], 'end')
		).toBeNull();
	});

	it('undo takes the added items out, redo puts them back', () => {
		const added = insertAddedItems(catalog, [harbour, lighthouse], 'start');

		const undone = applyGalleryItemHistoryOp(added.catalog, {
			direction: 'undo',
			change: added.change,
		});
		expect(undone).toEqual(catalog);

		expect(
			applyGalleryItemHistoryOp(undone, {
				direction: 'redo',
				change: added.change,
			})
		).toEqual([harbour, lighthouse, ...catalog]);
	});

	it('undo finds an added item that moved since', () => {
		const added = insertAddedItems(catalog, [harbour], 'end');
		const moved = [harbour, ...catalog];

		expect(
			applyGalleryItemHistoryOp(moved, {
				direction: 'undo',
				change: added.change,
			})
		).toEqual(catalog);
	});
});

describe('replacing images', () => {
	it('puts the new row at the old position', () => {
		const replaced = replaceItemsInCatalog(catalog, [
			{ coreIndex: 1, row: harbour },
		]);

		expect(replaced.catalog).toEqual([catalog[0], harbour]);
	});

	it('replaces several positions in one step', () => {
		const replaced = replaceItemsInCatalog(catalog, [
			{ coreIndex: 0, row: harbour },
			{ coreIndex: 1, row: lighthouse },
		]);

		expect(replaced.catalog).toEqual([harbour, lighthouse]);
		expect(
			applyGalleryItemHistoryOp(replaced.catalog, {
				direction: 'undo',
				change: replaced.change,
			})
		).toEqual(catalog);
	});

	it('ignores a position outside the catalog', () => {
		expect(
			replaceItemsInCatalog(catalog, [{ coreIndex: 5, row: harbour }])
		).toBeNull();
	});

	it('undo restores the replaced row, redo replaces it again', () => {
		const replaced = replaceItemsInCatalog(catalog, [
			{ coreIndex: 0, row: harbour },
		]);

		const undone = applyGalleryItemHistoryOp(replaced.catalog, {
			direction: 'undo',
			change: replaced.change,
		});
		expect(undone).toEqual(catalog);
		expect(
			applyGalleryItemHistoryOp(undone, {
				direction: 'redo',
				change: replaced.change,
			})
		).toEqual([harbour, catalog[1]]);
	});
});

describe('item history ops', () => {
	it('still applies a removal', () => {
		const change = buildItemRemovalChange(catalog, 0);

		expect(
			applyGalleryItemHistoryOp([catalog[1]], {
				direction: 'undo',
				change,
			})
		).toEqual(catalog);
	});

	it('applies nothing for an unknown change', () => {
		expect(
			applyGalleryItemHistoryOp(catalog, {
				direction: 'undo',
				change: { kind: 'paint' },
			})
		).toBeNull();
	});
});
