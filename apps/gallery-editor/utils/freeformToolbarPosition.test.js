import { freeformToolbarPosition } from './freeformToolbarPosition';

describe('freeformToolbarPosition', () => {
	it('sits 48px above a tile with room above it', () => {
		expect(freeformToolbarPosition({ left: 120, top: 200 }, 1000)).toEqual({
			left: 120,
			top: 152,
		});
	});

	it('moves inside the top edge of a tile near the surface top', () => {
		expect(freeformToolbarPosition({ left: 0, top: 49 }, 1000)).toEqual({
			left: 0,
			top: 57,
		});
		expect(freeformToolbarPosition({ left: 0, top: 50 }, 1000).top).toBe(2);
	});

	it('keeps 300px of room before the surface right edge', () => {
		expect(
			freeformToolbarPosition({ left: 900, top: 200 }, 1000).left
		).toBe(700);
		expect(freeformToolbarPosition({ left: 100, top: 200 }, 250).left).toBe(
			0
		);
	});
});
