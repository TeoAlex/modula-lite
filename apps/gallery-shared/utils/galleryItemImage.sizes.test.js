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
});
