/**
 * Caption on the overlay is independent of Dim images with overlay.
 *
 * @jest-environment node
 */

import { isFieldVisible } from './fieldVisibility';

const caption = { groupedPath: 'layout.parallaxCaption' };
const dimColor = { groupedPath: 'layout.parallaxOverlayBackground' };

describe('Parallax Masonry caption visibility', () => {
	it('shows Caption on the overlay when Dim images with overlay is off', () => {
		expect(
			isFieldVisible(caption, {
				general: { type: 'parallax-masonry' },
				layout: { parallaxOverlayEnabled: false },
			})
		).toBe(true);
	});

	it('keeps Dim color hidden when Dim images with overlay is off', () => {
		expect(
			isFieldVisible(dimColor, {
				general: { type: 'parallax-masonry' },
				layout: { parallaxOverlayEnabled: false },
			})
		).toBe(false);
	});

	it('shows Dim color and Caption on the overlay when Dim images with overlay is on', () => {
		const grouped = {
			general: { type: 'parallax-masonry' },
			layout: { parallaxOverlayEnabled: true },
		};
		expect(isFieldVisible(caption, grouped)).toBe(true);
		expect(isFieldVisible(dimColor, grouped)).toBe(true);
	});

	it('hides Caption on the overlay for other gallery types', () => {
		expect(
			isFieldVisible(caption, {
				general: { type: 'grid' },
				layout: { parallaxOverlayEnabled: true },
			})
		).toBe(false);
	});
});
