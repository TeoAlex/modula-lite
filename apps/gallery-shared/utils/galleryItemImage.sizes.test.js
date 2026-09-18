/**
 * Seam: gallery image sizes estimate + effective sizes priority.
 *
 * @package
 */

import {
	estimateGalleryImageSizes,
	getEffectiveSizes,
} from './galleryItemImage';

describe('estimateGalleryImageSizes', () => {
	it('uses gridType for masonry desktop columns, not columns', () => {
		expect(
			estimateGalleryImageSizes({
				type: 'grid',
				gridType: '3',
				columns: 6,
				enableResponsive: true,
				tabletColumns: 2,
				mobileColumns: 1,
			})
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33.33vw');
	});

	it('uses conservative estimate when gridType is automatic', () => {
		expect(
			estimateGalleryImageSizes({
				type: 'grid',
				gridType: 'automatic',
				columns: 6,
			})
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33vw');
	});

	it('falls back to columns for parallax when gridType is automatic', () => {
		expect(
			estimateGalleryImageSizes({
				type: 'parallax-masonry',
				gridType: 'automatic',
				columns: 4,
			})
		).toBe('(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw');
	});

	it('uses columns for creative-gallery with responsive breakpoints', () => {
		expect(
			estimateGalleryImageSizes({
				type: 'creative-gallery',
				columns: 4,
				enableResponsive: true,
				tabletColumns: 2,
				mobileColumns: 1,
			})
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 25vw');
	});

	it('uses conservative fallback for custom-grid without span', () => {
		expect(
			estimateGalleryImageSizes({
				type: 'custom-grid',
				columns: 12,
				enableResponsive: true,
				tabletColumns: 2,
				mobileColumns: 1,
			})
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 50vw');
	});

	it('uses 12-unit span for custom-grid tiles', () => {
		expect(
			estimateGalleryImageSizes(
				{
					type: 'custom-grid',
					columns: 12,
					enableResponsive: true,
					mobileColumns: 1,
				},
				3
			)
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 25vw, 25vw');
	});

	it('uses 100vw for full-span custom-grid tiles', () => {
		expect(
			estimateGalleryImageSizes(
				{
					type: 'custom-grid',
					enableResponsive: true,
					mobileColumns: 1,
				},
				12
			)
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 100vw');
	});
});

describe('getEffectiveSizes', () => {
	it('prefers measured slotWidth', () => {
		expect(
			getEffectiveSizes({
				slotWidth: 320.4,
				imageSizes: '25vw',
				lazyLoad: false,
				config: { type: 'grid', gridType: '3' },
			})
		).toBe('320px');
	});

	it('uses auto when lazy', () => {
		expect(
			getEffectiveSizes({
				slotWidth: null,
				imageSizes: '25vw',
				lazyLoad: true,
				config: { type: 'grid', gridType: '3' },
			})
		).toBe('auto');
	});

	it('falls back to column estimate when eager and no slot', () => {
		expect(
			getEffectiveSizes({
				slotWidth: null,
				imageSizes: '25vw',
				lazyLoad: false,
				config: {
					type: 'grid',
					gridType: '3',
					enableResponsive: true,
					tabletColumns: 2,
					mobileColumns: 1,
				},
			})
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 33.33vw');
	});

	it('uses custom-grid span when eager and no slot', () => {
		expect(
			getEffectiveSizes({
				slotWidth: null,
				imageSizes: '8.33vw',
				lazyLoad: false,
				config: {
					type: 'custom-grid',
					columns: 12,
					enableResponsive: true,
					mobileColumns: 1,
				},
				spanWidth: 3,
			})
		).toBe('(max-width: 600px) 100vw, (max-width: 1024px) 25vw, 25vw');
	});
});
