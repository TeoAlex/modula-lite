/**
 * Seam: hydrate loading-effect enable flags from classic numerics.
 *
 * @package
 */

import { normalizeLoadingEffectsEnables } from './loadingEffectsEnableSideEffects';

describe('normalizeLoadingEffectsEnables', () => {
	it('turns Scale on when enableScale is missing and loadedScale is not 100', () => {
		const loadingEffects = { loadedScale: 150 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableScale).toBe(true);
	});

	it('turns Scale on when enableScale is Off but loadedScale is non-neutral (never authored)', () => {
		const loadingEffects = { enableScale: false, loadedScale: 150 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableScale).toBe(true);
		expect(loadingEffects.loadedScale).toBe(150);
	});

	it('keeps Scale Off when enableScale is Off and loadedScale is 100 (authored Off)', () => {
		const loadingEffects = { enableScale: false, loadedScale: 100 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableScale).toBe(false);
	});

	it('keeps Scale Off when enableScale is missing and loadedScale is 100', () => {
		const loadingEffects = { loadedScale: 100 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableScale).toBe(false);
	});

	it('keeps explicit Scale On', () => {
		const loadingEffects = { enableScale: true, loadedScale: 150 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableScale).toBe(true);
	});

	it('hydrates from null or empty enableScale the same as missing', () => {
		const fromNull = { enableScale: null, loadedScale: 120 };
		normalizeLoadingEffectsEnables(fromNull);
		expect(fromNull.enableScale).toBe(true);

		const fromEmpty = { enableScale: '', loadedScale: 80 };
		normalizeLoadingEffectsEnables(fromEmpty);
		expect(fromEmpty.enableScale).toBe(true);
	});

	it('turns Rotate on when Off with non-zero loadedRotate', () => {
		const loadingEffects = { enableRotate: false, loadedRotate: 15 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableRotate).toBe(true);
	});

	it('keeps Rotate Off when Off with loadedRotate 0', () => {
		const loadingEffects = { enableRotate: false, loadedRotate: 0 };
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableRotate).toBe(false);
	});

	it('turns Slide on when Off with non-zero H or V slide', () => {
		const fromH = {
			enableSlide: false,
			loadedHSlide: 20,
			loadedVSlide: 0,
		};
		normalizeLoadingEffectsEnables(fromH);
		expect(fromH.enableSlide).toBe(true);

		const fromV = {
			enableSlide: false,
			loadedHSlide: 0,
			loadedVSlide: -10,
		};
		normalizeLoadingEffectsEnables(fromV);
		expect(fromV.enableSlide).toBe(true);
	});

	it('keeps Slide Off when Off with both slide axes at 0', () => {
		const loadingEffects = {
			enableSlide: false,
			loadedHSlide: 0,
			loadedVSlide: 0,
		};
		normalizeLoadingEffectsEnables(loadingEffects);
		expect(loadingEffects.enableSlide).toBe(false);
	});
});
