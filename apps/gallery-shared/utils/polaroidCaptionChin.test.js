/**
 * Seam: polaroid chin metrics for below-image captions.
 *
 * @package
 */

import {
	POLAROID_CHIN_MIN_HEIGHT,
	resolvePolaroidChinInset,
	resolvePolaroidChinTopSpacing,
	resolvePolaroidEffectiveChinHeight,
	resolvePolaroidChinTitleSize,
	resolvePolaroidChinCaptionSize,
} from './polaroidCaptionChin';

describe('resolvePolaroidChinInset', () => {
	it('uses below-image padding when greater than 0', () => {
		expect(resolvePolaroidChinInset(12, 10)).toBe(10);
	});

	it('falls back to frame-derived inset when padding is 0 or omitted', () => {
		expect(resolvePolaroidChinInset(12, 0)).toBe(8);
		expect(resolvePolaroidChinInset(12)).toBe(8);
		expect(resolvePolaroidChinInset(4)).toBe(6);
	});
});

describe('resolvePolaroidChinTopSpacing', () => {
	it('uses below-image spacing when provided', () => {
		expect(resolvePolaroidChinTopSpacing(11)).toBe(11);
		expect(resolvePolaroidChinTopSpacing(0)).toBe(0);
	});

	it('defaults to 4 when spacing is omitted', () => {
		expect(resolvePolaroidChinTopSpacing()).toBe(4);
		expect(resolvePolaroidChinTopSpacing(undefined)).toBe(4);
	});
});

describe('resolvePolaroidChinTitleSize / caption size', () => {
	it('applies authored sizes without a 13px cap', () => {
		expect(resolvePolaroidChinTitleSize(28)).toBe(28);
		expect(resolvePolaroidChinCaptionSize(22)).toBe(22);
	});

	it('falls back to 12 when size is missing or zero', () => {
		expect(resolvePolaroidChinTitleSize(0)).toBe(12);
		expect(resolvePolaroidChinCaptionSize(undefined)).toBe(12);
	});
});

describe('resolvePolaroidEffectiveChinHeight', () => {
	it('grows with larger title size and spacing/padding', () => {
		const tight = resolvePolaroidEffectiveChinHeight(36, {
			topSpacing: 4,
			inset: 8,
			titleFontSize: 12,
			captionFontSize: 12,
		});
		const roomy = resolvePolaroidEffectiveChinHeight(36, {
			topSpacing: 11,
			inset: 10,
			titleFontSize: 28,
			captionFontSize: 16,
		});
		expect(tight).toBeGreaterThanOrEqual(POLAROID_CHIN_MIN_HEIGHT);
		expect(roomy).toBeGreaterThan(tight);
		expect(roomy).toBeGreaterThan(44);
	});
});
