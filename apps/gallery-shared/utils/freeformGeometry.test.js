import {
	freeformOccurrenceIds,
	resolveFreeformComposition,
	freeformMetrics,
	freeformRectangle,
	constrainFreeformPlacement,
	changeFreeformStacking,
	freeformPaint,
	placeFreeformLayoutSlots,
} from './freeformGeometry';

test('a preset layout puts slot N on the working catalog item N, kept on the surface', () => {
	const slots = [
		{ x: 30, y: 0, w: 30, h: 6, z: 0 },
		{ x: 2, y: 1, w: 8, h: 4, z: 1 },
		{ x: 0, y: 9, w: 8, h: 4, z: 2 },
	];

	expect(placeFreeformLayoutSlots(['new:0', '12:0'], slots)).toEqual([
		{ id: 'new:0', x: 0, y: 0, w: 24, h: 6, z: 0 },
		{ id: '12:0', x: 2, y: 1, w: 8, h: 4, z: 1 },
	]);
	// Items beyond the slots get none (the composition appends them).
	expect(
		placeFreeformLayoutSlots(['a:0', 'b:0', 'c:0', 'd:0'], slots)
	).toHaveLength(3);
	expect(placeFreeformLayoutSlots(['a:0'], [])).toEqual([]);
});

test('catalog additions start below surviving authored tiles and removals leave survivors intact', () => {
	const items = [{ id: 12 }, { id: 14 }, { id: 16 }, { id: 18 }];
	const saved = [
		{ id: '12:0', x: 4, y: 10, w: 9, h: 7, z: 8 },
		{ id: 'removed:0', x: 0, y: 90, w: 8, h: 6, z: 9 },
	];
	expect(
		resolveFreeformComposition(freeformOccurrenceIds(items), saved, items)
	).toEqual([
		saved[0],
		{ id: '14:0', x: 0, y: 17, w: 8, h: 6, z: 9 },
		{ id: '16:0', x: 8, y: 17, w: 8, h: 6, z: 10 },
		{ id: '18:0', x: 16, y: 17, w: 8, h: 6, z: 11 },
	]);
});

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

test('surviving duplicate identities stay stable and new duplicates avoid existing identities', () => {
	expect(
		freeformOccurrenceIds([{ id: 12, freeformId: '12:1' }, { id: 12 }])
	).toEqual(['12:1', '12:0']);
	expect(
		freeformOccurrenceIds([{ id: 12 }, { id: 12, freeformId: '12:0' }])
	).toEqual(['12:1', '12:0']);
});

test('automatic mobile paint retains authored cell aspect and fractional extent without rewriting desktop', () => {
	const composition = [
		{ id: 'photo:0', x: 1, y: 2, w: 8, h: 6, z: 4 },
		{ id: 'block:0', x: 0, y: 1, w: 7, h: 3, z: 0 },
	];
	const metrics = freeformMetrics(470, 10);
	expect(freeformPaint(composition, metrics, 'tablet')).toEqual({
		rectangles: [
			{ left: 20, top: 40, width: 150, height: 110 },
			{ left: 0, top: 20, width: 130, height: 50 },
		],
		height: 150,
	});
	const mobile = freeformPaint(composition, metrics, 'mobile');
	expect(mobile.rectangles[0]).toEqual({
		left: 0,
		top: 0,
		width: 470,
		height: 352.5,
	});
	expect(mobile.rectangles[1]).toEqual({
		left: 0,
		top: 362.5,
		width: 470,
		height: (470 * 3) / 7,
	});
	expect(mobile.height).toBeCloseTo(563.928571);
	expect(freeformPaint([], metrics, 'mobile')).toEqual({
		rectangles: [],
		height: 0,
	});
	expect(composition.map((p) => [p.x, p.y, p.z])).toEqual([
		[1, 2, 4],
		[0, 1, 0],
	]);
});

test('stacking moves one occurrence through a deterministic order without moving the catalog', () => {
	const composition = [
		{ id: 'photo:0', x: 0, y: 2, w: 8, h: 6, z: 4 },
		{ id: 'photo:1', x: 1, y: 2, w: 8, h: 6, z: 0 },
		{ id: 'block:0', x: 2, y: 2, w: 8, h: 6, z: 4 },
	];
	const forward = changeFreeformStacking(composition, 'photo:0', 'forward');
	expect(forward).toEqual([
		{ ...composition[0], z: 2 },
		{ ...composition[1], z: 0 },
		{ ...composition[2], z: 1 },
	]);
	expect(
		changeFreeformStacking(forward, 'photo:0', 'backward').map((p) => p.z)
	).toEqual([1, 0, 2]);
	expect(
		changeFreeformStacking(forward, 'photo:0', 'back').map((p) => p.z)
	).toEqual([0, 1, 2]);
	expect(
		changeFreeformStacking(composition, 'photo:1', 'front').map((p) => p.z)
	).toEqual([0, 2, 1]);
	expect(composition.map((p) => p.z)).toEqual([4, 0, 4]);
});

// Paint order (z) a..d = 0..3: only `a` and `d` overlap; `c` shares an edge with both.
const SPREAD = [
	{ id: 'a', x: 0, y: 0, w: 8, h: 6, z: 0 },
	{ id: 'b', x: 16, y: 0, w: 8, h: 6, z: 1 },
	{ id: 'c', x: 8, y: 0, w: 8, h: 6, z: 2 },
	{ id: 'd', x: 2, y: 3, w: 6, h: 6, z: 3 },
];

test('one step moves past the next overlapping image, skipping images that do not overlap', () => {
	const forward = changeFreeformStacking(SPREAD, 'a', 'forward');
	expect(forward.map((p) => p.z)).toEqual([3, 0, 1, 2]);
	// Back under `d` only; `b` and `c` stay below because they never covered it.
	expect(
		changeFreeformStacking(forward, 'a', 'backward').map((p) => p.z)
	).toEqual([2, 0, 1, 3]);
	expect(
		changeFreeformStacking(SPREAD, 'd', 'backward').map((p) => p.z)
	).toEqual([1, 2, 3, 0]);
});

test('a step stops at the nearest overlapping image in that direction', () => {
	const layers = [
		{ id: 'a', x: 0, y: 0, w: 8, h: 6, z: 0 },
		{ id: 'apart', x: 16, y: 0, w: 8, h: 6, z: 1 },
		{ id: 'near', x: 2, y: 2, w: 8, h: 6, z: 2 },
		{ id: 'far', x: 4, y: 4, w: 8, h: 6, z: 3 },
	];
	expect(
		changeFreeformStacking(layers, 'a', 'forward').map((p) => p.z)
	).toEqual([2, 0, 1, 3]);
	expect(
		changeFreeformStacking(layers, 'far', 'backward').map((p) => p.z)
	).toEqual([0, 1, 3, 2]);
});

test('with no overlapping image in that direction a step returns the same composition', () => {
	expect(changeFreeformStacking(SPREAD, 'b', 'forward')).toBe(SPREAD);
	expect(changeFreeformStacking(SPREAD, 'b', 'backward')).toBe(SPREAD);
	expect(changeFreeformStacking(SPREAD, 'a', 'backward')).toBe(SPREAD);
	expect(changeFreeformStacking(SPREAD, 'd', 'forward')).toBe(SPREAD);
	// Tiles that share an edge do not overlap.
	expect(changeFreeformStacking(SPREAD, 'c', 'forward')).toBe(SPREAD);
});

test('Bring to front and Send to back ignore overlap', () => {
	expect(
		changeFreeformStacking(SPREAD, 'b', 'front').map((p) => p.z)
	).toEqual([0, 3, 1, 2]);
	expect(changeFreeformStacking(SPREAD, 'c', 'back').map((p) => p.z)).toEqual(
		[1, 2, 0, 3]
	);
	expect(changeFreeformStacking(SPREAD, 'a', 'back')).toBe(SPREAD);
	expect(changeFreeformStacking(SPREAD, 'b', 'toString')).toBe(SPREAD);
});
