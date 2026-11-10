/**
 * Seam: grouped settings + extras → gallery config.
 *
 * @package
 */

import fs from 'fs';
import path from 'path';
import { resolveGalleryLayoutType } from '../layouts/layoutTypes';
import {
	deriveGalleryConfig,
	galleryConfigExtrasFromPreloadData,
} from './deriveGalleryConfig';

describe('deriveGalleryConfig', () => {
	it.each([false, true])(
		'uses runtime Freeform availability %p without changing authored settings',
		(available) => {
			const data = {
				settings: { general: { type: 'freeform' } },
				metadata: {
					fallbackToDefaultTypes: available
						? []
						: ['freeform', 'bento'],
				},
			};
			const config = deriveGalleryConfig(
				data.settings,
				galleryConfigExtrasFromPreloadData(data, 42)
			);
			expect(resolveGalleryLayoutType(config)).toBe(
				available ? 'freeform' : 'grid'
			);
			expect(data.settings.general.type).toBe('freeform');
			expect(config.columns).toBe(available ? 12 : 3);
		}
	);

	it.each([
		[[], 'bento'],
		[['freeform', 'bento'], 'grid'],
	])(
		'renders Bento as Masonry only when the site lists it as falling back (%p)',
		(fallbackToDefaultTypes, expected) => {
			const data = {
				settings: { general: { type: 'bento' } },
				metadata: { fallbackToDefaultTypes },
			};
			const config = deriveGalleryConfig(
				data.settings,
				galleryConfigExtrasFromPreloadData(data, 42)
			);
			expect(resolveGalleryLayoutType(config)).toBe(expected);
			expect(data.settings.general.type).toBe('bento');
		}
	);

	it('keeps a Pro type when the bootstrap names no fallback (Pro album shells)', () => {
		expect(resolveGalleryLayoutType({ type: 'bento' })).toBe('bento');
		expect(resolveGalleryLayoutType({ type: 'freeform' })).toBe('freeform');
	});
	it('uses masonry 3 columns when gridType is omitted, not justified automatic', () => {
		const config = deriveGalleryConfig({
			general: { type: 'grid' },
		});
		expect(config.grid_type).toBe('3');
		expect(config.columns).toBe(3);
	});

	it('uses masonry 3 columns when type and gridType are omitted', () => {
		const config = deriveGalleryConfig({ general: {} });
		expect(config.type).toBe('grid');
		expect(config.grid_type).toBe('3');
		expect(config.columns).toBe(3);
	});

	it('keeps authored automatic gridType for justified masonry', () => {
		const config = deriveGalleryConfig({
			general: { type: 'grid' },
			layout: { gridType: 'automatic' },
		});
		expect(config.grid_type).toBe('automatic');
	});

	it('puts gallery type from grouped settings on gallery config', () => {
		const config = deriveGalleryConfig({
			general: { type: 'uniform-grid' },
		});
		expect(config.type).toBe('uniform-grid');
	});

	it('puts preview viewport extra on gallery config', () => {
		const config = deriveGalleryConfig(
			{ general: { type: 'grid' } },
			{ previewViewport: 'mobile' }
		);
		expect(config.previewViewport).toBe('mobile');
	});

	it.each([false, true])(
		'carries zoom availability %p from bootstrap through settings derivation',
		(active) => {
			const data = {
				settings: {
					lightbox: { toolbar: true, zoom: true },
					zoom: { enableZoom: false },
				},
				metadata: { zoomExtensionActive: active },
			};
			const config = deriveGalleryConfig(
				data.settings,
				galleryConfigExtrasFromPreloadData(data, 42)
			);
			expect(config.lightboxOpts.modulaZoomExtensionActive).toBe(active);
			expect(
				config.lightboxOpts.Carousel.Zoomable.Panzoom.gestures === false
			).toBe(active);
		}
	);

	it('uses legacy config when grouped settings are empty', () => {
		const config = deriveGalleryConfig(
			{},
			{ legacyConfig: { type: 'custom-grid', columns: 4 } }
		);
		expect(config.type).toBe('custom-grid');
		expect(config.columns).toBe(4);
	});

	it('is not re-exported from the public preview or runtime entry', () => {
		const previewSrc = fs.readFileSync(
			path.join(__dirname, '../preview.js'),
			'utf8'
		);
		const runtimeSrc = fs.readFileSync(
			path.join(__dirname, '../runtime.js'),
			'utf8'
		);
		expect(previewSrc).not.toMatch(/deriveGalleryConfig/);
		expect(runtimeSrc).not.toMatch(/deriveGalleryConfig/);
	});
});
