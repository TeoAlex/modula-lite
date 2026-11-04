import {
	CREATIVE_ENGINE_MOSAIC,
	CREATIVE_ENGINE_PACKERY,
	isMosaicCreativeEngine,
	isMosaicWide,
	resolveCreativeEngine,
} from './creativeEngine';

describe('resolveCreativeEngine', () => {
	it('is packery for a missing, empty or unknown value, so existing galleries keep their look', () => {
		expect(resolveCreativeEngine(undefined)).toBe(CREATIVE_ENGINE_PACKERY);
		expect(resolveCreativeEngine({})).toBe(CREATIVE_ENGINE_PACKERY);
		expect(resolveCreativeEngine({ creativeEngine: '' })).toBe(
			CREATIVE_ENGINE_PACKERY
		);
		expect(resolveCreativeEngine({ creativeEngine: 'tiled' })).toBe(
			CREATIVE_ENGINE_PACKERY
		);
		expect(resolveCreativeEngine({ creativeEngine: 'packery' })).toBe(
			CREATIVE_ENGINE_PACKERY
		);
	});

	it('is mosaic only for the exact value', () => {
		expect(resolveCreativeEngine({ creativeEngine: 'mosaic' })).toBe(
			CREATIVE_ENGINE_MOSAIC
		);
		expect(isMosaicCreativeEngine({ creativeEngine: 'mosaic' })).toBe(true);
		expect(isMosaicCreativeEngine({ creativeEngine: 'Mosaic' })).toBe(
			false
		);
	});
});

describe('isMosaicWide', () => {
	it('is wide strictly above 1000px, as Jetpack’s content-width rule', () => {
		expect(isMosaicWide(1000)).toBe(false);
		expect(isMosaicWide(1001)).toBe(true);
		expect(isMosaicWide(0)).toBe(false);
		expect(isMosaicWide(undefined)).toBe(false);
	});
});
