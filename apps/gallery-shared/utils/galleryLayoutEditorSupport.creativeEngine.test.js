/**
 * Seam: the Creative gallery's fixed-height and infinite-scroll rules follow
 * its tile engine; polaroid and the other types are unchanged.
 */

import {
	isFixedHeightGalleryLayout,
	isInfiniteScrollSupportedForGalleryType,
	isResponsiveSettingsSupportedForGalleryType,
} from './galleryLayoutEditorSupport';

describe('Creative gallery by tile engine', () => {
	it('is fixed-height and refuses infinite scroll on packery, whichever settings shape the rule holds', () => {
		for (const context of [
			undefined,
			{},
			{ general: { creativeEngine: 'packery' } },
			{ creativeEngine: 'packery' },
			{ creative_engine: 'packery' },
		]) {
			expect(
				isFixedHeightGalleryLayout('creative-gallery', context)
			).toBe(true);
			expect(
				isInfiniteScrollSupportedForGalleryType(
					'creative-gallery',
					context
				)
			).toBe(false);
		}
	});

	it('flows and allows infinite scroll on mosaic, from grouped, config or flat settings', () => {
		for (const context of [
			{ general: { creativeEngine: 'mosaic' } },
			{ creativeEngine: 'mosaic' },
			{ creative_engine: 'mosaic' },
		]) {
			expect(
				isFixedHeightGalleryLayout('creative-gallery', context)
			).toBe(false);
			expect(
				isInfiniteScrollSupportedForGalleryType(
					'creative-gallery',
					context
				)
			).toBe(true);
		}
	});

	it('keeps the Responsive hub hidden on both engines', () => {
		expect(
			isResponsiveSettingsSupportedForGalleryType('creative-gallery')
		).toBe(false);
	});

	it('leaves polaroid and the grid types as they were', () => {
		expect(isFixedHeightGalleryLayout('polaroid')).toBe(true);
		expect(
			isInfiniteScrollSupportedForGalleryType('polaroid', {
				polaroid: { uniformSize: false },
			})
		).toBe(false);
		expect(isFixedHeightGalleryLayout('justified-grid')).toBe(false);
		expect(isInfiniteScrollSupportedForGalleryType('justified-grid')).toBe(
			true
		);
	});
});
