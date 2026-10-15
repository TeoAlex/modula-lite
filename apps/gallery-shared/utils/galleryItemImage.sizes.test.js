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
	it('prefers the measured rendered width', () => {
		expect(
			getEffectiveSizes({
				renderedWidth: 320.4,
				imageSizes: '25vw',
				lazyLoad: false,
				config: { type: 'grid', gridType: '3' },
			})
		).toBe('320px');
	});

	it('uses auto when lazy', () => {
		expect(
			getEffectiveSizes({
				renderedWidth: null,
				imageSizes: '25vw',
				lazyLoad: true,
				config: { type: 'grid', gridType: '3' },
			})
		).toBe('auto');
	});

	it('falls back to column estimate when eager and no slot', () => {
		expect(
			getEffectiveSizes({
				renderedWidth: null,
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
				renderedWidth: null,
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

	describe('custom-grid cover crop (mirrors tests/test-gallery-image-sizes.php)', () => {
		const config = {
			type: 'custom-grid',
			columns: 12,
			enableResponsive: false,
		};
		const eager = (spanWidth, customGridCover, gallery = config) =>
			getEffectiveSizes({
				renderedWidth: null,
				lazyLoad: false,
				config: gallery,
				spanWidth,
				customGridCover,
			});
		const landscapeInTallTile = {
			spanHeight: 5,
			intrinsicWidth: 2400,
			intrinsicHeight: 2098,
		};

		it('declares the rendered width of a landscape photo in a tall tile', () => {
			expect(eager(3, landscapeInTallTile)).toBe(
				'(max-width: 600px) 47.66vw, (max-width: 1024px) 47.66vw, 47.66vw'
			);
		});

		it('keeps the tile width for a portrait photo in a wide tile', () => {
			expect(
				eager(5, {
					spanHeight: 3,
					intrinsicWidth: 1600,
					intrinsicHeight: 2133,
				})
			).toBe(
				'(max-width: 600px) 41.67vw, (max-width: 1024px) 41.67vw, 41.67vw'
			);
		});

		it('keeps span/12 when the height span is missing', () => {
			expect(
				eager(3, { intrinsicWidth: 2400, intrinsicHeight: 2098 })
			).toBe('(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw');
		});

		it('keeps span/12 when image dimensions are missing', () => {
			expect(eager(3, { spanHeight: 5 })).toBe(
				'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw'
			);
		});

		it('keeps span/12 for a letterboxed tile (no cover inputs)', () => {
			expect(eager(3, null)).toBe(
				'(max-width: 600px) 25vw, (max-width: 1024px) 25vw, 25vw'
			);
		});

		it('never exceeds 100vw', () => {
			expect(
				eager(8, {
					spanHeight: 12,
					intrinsicWidth: 3000,
					intrinsicHeight: 1000,
				})
			).toBe(
				'(max-width: 600px) 100vw, (max-width: 1024px) 100vw, 100vw'
			);
		});

		it('keeps mobile full-bleed', () => {
			expect(
				eager(3, landscapeInTallTile, {
					type: 'custom-grid',
					enableResponsive: true,
					mobileColumns: 1,
				})
			).toBe(
				'(max-width: 600px) 100vw, (max-width: 1024px) 47.66vw, 47.66vw'
			);
		});
	});
});
