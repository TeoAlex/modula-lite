import { getFreeformItemFocusAspect } from './getFreeformItemFocusAspect';

// The preview barrel pulls in styles Jest cannot parse; serve its real Freeform geometry.
jest.mock('gallery-shared/preview', () =>
	jest.requireActual('gallery-shared/utils/freeformGeometry')
);

test('a placed tile locks focus to its cell span', () => {
	const items = [{ id: 12 }, { id: 14 }];
	const placements = [
		{ id: '12:0', x: 0, y: 0, w: 8, h: 6, z: 0 },
		{ id: '14:0', x: 8, y: 0, w: 6, h: 12, z: 1 },
	];
	expect(
		getFreeformItemFocusAspect({ items, storeIndex: 1, placements })
	).toEqual({
		ratio: 0.5,
		label: '1:2',
	});
});

test('repeated attachments use their own occurrence placement', () => {
	const items = [
		{ id: 12, freeformId: '12:0' },
		{ id: 12, freeformId: '12:1' },
	];
	const placements = [
		{ id: '12:1', x: 0, y: 0, w: 9, h: 6, z: 0 },
		{ id: '12:0', x: 9, y: 0, w: 4, h: 10, z: 1 },
	];
	const labelAt = (storeIndex) =>
		getFreeformItemFocusAspect({ items, storeIndex, placements })?.label;
	expect(labelAt(0)).toBe('2:5');
	expect(labelAt(1)).toBe('3:2');
});

test('an unplaced tile uses the shape it is painted with', () => {
	const items = [{ id: 12, imgAttributes: { width: 1600, height: 1200 } }];
	expect(
		getFreeformItemFocusAspect({ items, storeIndex: 0, placements: [] })
	).toEqual({ ratio: 8 / 6, label: '4:3' });
});

test('a missing item keeps focus unlocked', () => {
	expect(
		getFreeformItemFocusAspect({ items: [{ id: 12 }], storeIndex: 3 })
	).toBeNull();
	expect(
		getFreeformItemFocusAspect({ items: [], storeIndex: null })
	).toBeNull();
});
