/*
 * Seam: the Custom grid editor's gesture-cancel signature. A drag or resize
 * is cancelled only by a real layout change, never by an object recreated
 * with the same values (ticket 75; moved from the item autosave coordinator's
 * tests when the editor save replaced it).
 */
import {
	buildCustomGridEditorSections,
	customGridGestureLayoutSignature,
} from './customGridEditorSections';

const GRID_WIDTH = 1200;
const freshConfig = () => ({ type: 'custom-grid', columns: 12, gutter: 8 });
const tiles = [
	{ id: 1, gridX: 0, gridY: 0, width: 4, height: 3, gridLocked: 1 },
	{ id: 2, gridX: 4, gridY: 0, width: 4, height: 3, gridLocked: 0 },
	{ id: 3, gridX: 8, gridY: 0, width: 4, height: 3, gridLocked: 0 },
];

function gestureSignature(
	items,
	galleryConfig,
	width = GRID_WIDTH,
	editable = true
) {
	return customGridGestureLayoutSignature(
		width,
		editable,
		buildCustomGridEditorSections([items], width, galleryConfig)
	);
}

describe('customGridGestureLayoutSignature', () => {
	it('changes for a real layout change only', () => {
		const signature = gestureSignature(tiles, freshConfig());
		const echoed = tiles.map((item) => ({ ...item }));
		const reordered = [tiles[1], tiles[0]];
		const narrower = { ...freshConfig(), columns: 8 };

		expect(gestureSignature(echoed, freshConfig())).toBe(signature);
		expect(gestureSignature(reordered, freshConfig())).not.toBe(signature);
		expect(gestureSignature(tiles.slice(1), freshConfig())).not.toBe(
			signature
		);
		expect(gestureSignature(tiles, narrower)).not.toBe(signature);
		expect(
			gestureSignature(tiles, freshConfig(), GRID_WIDTH - 20)
		).not.toBe(signature);
		expect(
			gestureSignature(tiles, freshConfig(), GRID_WIDTH, false)
		).not.toBe(signature);
	});
});
