/**
 * Seam: the Focus Point modal frames Creative tiles only on the packery
 * engine; Mosaic cells carry the photo's own ratio, so there is no crop.
 *
 * @jest-environment jsdom
 */

import {
	getCreativeGalleryItemFocusAspect,
	resolveCreativeGalleryTileAspect,
} from './creativeGalleryItemFocusAspect';

const item = { id: 7, width: 1200, height: 800 };
const items = [item, { id: 8, width: 800, height: 1200 }];
const packeryConfig = {
	type: 'creative-gallery',
	gutter: 10,
	height: [800, 800, 800],
	randomFactor: 0,
};

describe('creative focus aspect by engine', () => {
	it('frames a packery tile from the layout math when nothing is painted', () => {
		const aspect = resolveCreativeGalleryTileAspect({
			item,
			items,
			config: packeryConfig,
			galleryId: 1,
			containerWidth: 1000,
		});
		expect(aspect).not.toBeNull();
		expect(aspect.tileW).toBeGreaterThan(0);
		expect(aspect.tileH).toBeGreaterThan(0);
	});

	it('returns null on the mosaic engine, from both entry points', () => {
		const config = { ...packeryConfig, creativeEngine: 'mosaic' };
		expect(
			resolveCreativeGalleryTileAspect({
				item,
				items,
				config,
				galleryId: 1,
				containerWidth: 1000,
			})
		).toBeNull();
		expect(
			getCreativeGalleryItemFocusAspect({
				item,
				items,
				config,
				galleryId: 1,
				containerWidth: 1000,
			})
		).toBeNull();
	});
});
