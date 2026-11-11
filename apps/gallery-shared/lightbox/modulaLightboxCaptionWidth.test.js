/**
 * Seam: the width a Beta lightbox caption takes from its slide's image.
 *
 * @jest-environment jsdom
 */

import {
	fitModulaLightboxCaptionToImage,
	resolveLightboxCaptionWidth,
} from './modulaLightboxCaptionWidth';

describe('resolveLightboxCaptionWidth', () => {
	it('takes the width of the displayed image', () => {
		expect(resolveLightboxCaptionWidth(640.5)).toBe(640.5);
	});

	it('is never narrower than 200px', () => {
		expect(resolveLightboxCaptionWidth(120)).toBe(200);
	});

	it('has no width while the image is not laid out', () => {
		expect(resolveLightboxCaptionWidth(0)).toBeNull();
		expect(resolveLightboxCaptionWidth(Number.NaN)).toBeNull();
		expect(resolveLightboxCaptionWidth(undefined)).toBeNull();
	});
});

/**
 * A Fancybox slide with a caption and, when `imageWidth` is given, a Panzoom
 * wrapper rendered at that width.
 *
 * @param {{ imageWidth?: number, caption?: boolean }} args
 * @return {Object} Fancybox slide.
 */
function slideWithImage({ imageWidth, caption = true } = {}) {
	const el = document.createElement('div');
	const slide = { el };
	if (caption) {
		slide.captionEl = document.createElement('div');
		slide.captionEl.className = 'f-caption';
		el.appendChild(slide.captionEl);
	}
	if (typeof imageWidth === 'number') {
		const wrapper = document.createElement('div');
		wrapper.getBoundingClientRect = () => ({ width: imageWidth });
		slide.panzoomRef = { getWrapper: () => wrapper };
	}
	return slide;
}

describe('fitModulaLightboxCaptionToImage', () => {
	it('sizes the caption to the image and marks it for centring', () => {
		const slide = slideWithImage({ imageWidth: 480 });

		fitModulaLightboxCaptionToImage(slide);

		expect(slide.captionEl.style.width).toBe('480px');
		expect(
			slide.captionEl.classList.contains(
				'modula-lightbox-caption-fits-image'
			)
		).toBe(true);
	});

	it('leaves the caption of a slide without an image wrapper alone', () => {
		const slide = slideWithImage();

		fitModulaLightboxCaptionToImage(slide);

		expect(slide.captionEl.style.width).toBe('');
		expect(slide.captionEl.className).toBe('f-caption');
	});

	it('leaves the caption alone while the image has no size yet', () => {
		const slide = slideWithImage({ imageWidth: 0 });

		fitModulaLightboxCaptionToImage(slide);

		expect(slide.captionEl.style.width).toBe('');
	});

	it('does nothing for a slide without a caption', () => {
		expect(() =>
			fitModulaLightboxCaptionToImage(
				slideWithImage({ imageWidth: 480, caption: false })
			)
		).not.toThrow();
	});
});
