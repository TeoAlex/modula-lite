import {
	freeformOccurrenceIds,
	resolveFreeformComposition,
	freeformMetrics,
	freeformRectangle,
	constrainFreeformPlacement,
} from './freeformGeometry';

test('repeated attachments have independent placements and keep catalog order', () => {
	const items = [
		{ id: 12, imgAttributes: { width: 1600, height: 1200 } },
		{ id: 12 },
		{ id: 'block-a', itemKind: 'content_block' },
		{ id: 14 },
	];
	const ids = freeformOccurrenceIds(items);
	expect(new Set(ids).size).toBe(4);
	const initial = resolveFreeformComposition(ids, [], items);
	expect(initial.map(({ x, y, w, h, z }) => ({ x, y, w, h, z }))).toEqual([
		{ x: 0, y: 0, w: 8, h: 6, z: 0 },
		{ x: 8, y: 0, w: 8, h: 6, z: 1 },
		{ x: 16, y: 0, w: 8, h: 6, z: 2 },
		{ x: 0, y: 6, w: 8, h: 6, z: 3 },
	]);
	const saved = initial.map((p, i) =>
		i === 1 ? { ...p, x: 1, y: 2, w: 10 } : p
	);
	expect(resolveFreeformComposition(ids, saved, items)).toEqual(saved);
	const metrics = freeformMetrics(470, 10);
	expect(freeformRectangle(saved[1], metrics)).toEqual({
		left: 20,
		top: 40,
		width: 190,
		height: 110,
	});
	expect(
		constrainFreeformPlacement({ id: 'a', x: 25, y: -2, w: 0, h: 0, z: 0 })
	).toEqual({ id: 'a', x: 23, y: 0, w: 1, h: 1, z: 0 });
});
