/**
 * Seam: an image removed from the gallery, as a history change — Undo puts it
 * back where it was, Redo takes it out again.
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
	applyItemRemovalOp,
	buildItemRemovalChange,
	describeRemovedItem,
} from './galleryItemRemovalHistory';

const catalog = [
	{ id: 11, title: 'Alps' },
	{ id: 12, title: 'Porsche' },
	{ id: 13, title: 'Flowers' },
];

describe('item removal history change', () => {
	it('records the removed row and its position', () => {
		expect(buildItemRemovalChange(catalog, 1)).toEqual({
			kind: 'remove',
			coreIndex: 1,
			row: { id: 12, title: 'Porsche' },
		});
	});

	it('records nothing for a position outside the catalog', () => {
		expect(buildItemRemovalChange(catalog, 3)).toBeNull();
		expect(buildItemRemovalChange(catalog, -1)).toBeNull();
	});

	it('undo puts the row back at its original position', () => {
		const change = buildItemRemovalChange(catalog, 1);
		const afterRemove = [catalog[0], catalog[2]];

		expect(
			applyItemRemovalOp(afterRemove, { direction: 'undo', change })
		).toEqual(catalog);
	});

	it('undo appends the row when the catalog has since shrunk', () => {
		const change = buildItemRemovalChange(catalog, 2);

		expect(
			applyItemRemovalOp([catalog[0]], { direction: 'undo', change })
		).toEqual([catalog[0], catalog[2]]);
	});

	it('redo removes the row again', () => {
		const change = buildItemRemovalChange(catalog, 1);

		expect(
			applyItemRemovalOp(catalog, { direction: 'redo', change })
		).toEqual([catalog[0], catalog[2]]);
	});

	it('redo finds the row by identity when it moved', () => {
		const change = buildItemRemovalChange(catalog, 0);
		const reordered = [catalog[1], catalog[2], catalog[0]];

		expect(
			applyItemRemovalOp(reordered, { direction: 'redo', change })
		).toEqual([catalog[1], catalog[2]]);
	});

	it('redo leaves the catalog alone when the row is gone', () => {
		const change = buildItemRemovalChange(catalog, 0);

		expect(
			applyItemRemovalOp([catalog[1]], { direction: 'redo', change })
		).toBeNull();
	});

	it('ignores a direction it does not know', () => {
		const change = buildItemRemovalChange(catalog, 0);

		expect(
			applyItemRemovalOp(catalog, { direction: 'jump', change })
		).toBeNull();
	});

	it('ignores a change it does not know', () => {
		expect(
			applyItemRemovalOp(catalog, {
				direction: 'undo',
				change: { kind: 'move', coreIndex: 0, row: catalog[0] },
			})
		).toBeNull();
	});
});

describe('removed item copy', () => {
	it('names an image', () => {
		expect(describeRemovedItem({ id: 12 })).toEqual({
			stepLabel: 'Remove image',
			removedMessage: 'Image removed',
			restoredMessage: 'Image restored',
		});
	});

	it('names a content block', () => {
		expect(
			describeRemovedItem({ itemKind: 'content_block', embeddedId: 'b1' })
				.removedMessage
		).toBe('Content block removed');
	});
});
