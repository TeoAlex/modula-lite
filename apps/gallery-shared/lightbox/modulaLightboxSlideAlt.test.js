/**
 * Seam: the lightbox image alt Fancybox renders for a Modula slide.
 *
 * @jest-environment jsdom
 */

import {
	applyModulaLightboxSlideAlt,
	withModulaLightboxSlideAlt,
} from './modulaLightboxSlideAlt';

const CAPTION_HTML =
	'<span class="modula-caption-title">Project</span><p>Text</p>';

/**
 * A slide element as Fancybox's Zoomable leaves it: without its own alt, the
 * image takes the caption markup.
 *
 * @return {HTMLElement} Slide element.
 */
function zoomableSlideEl() {
	const el = document.createElement('div');
	el.innerHTML = '<img class="f-panzoom__content" />';
	el.querySelector('img').setAttribute('alt', CAPTION_HTML);
	return el;
}

describe('withModulaLightboxSlideAlt', () => {
	it('carries the plain alt on the slide, and an empty one without alt', () => {
		const slides = [
			{
				src: 'a.jpg',
				opts: { caption: CAPTION_HTML, alt: 'A <b>red</b> door' },
			},
			{ src: 'b.jpg', opts: { caption: CAPTION_HTML } },
		].map(withModulaLightboxSlideAlt);

		expect(slides.map((slide) => slide.alt)).toEqual(['A red door', '']);
		expect(slides[0].opts.alt).toBe('A red door');
	});
});

describe('applyModulaLightboxSlideAlt', () => {
	it('replaces the caption markup with the slide alt', () => {
		const el = zoomableSlideEl();

		applyModulaLightboxSlideAlt({ el, alt: 'A red door' });

		expect(el.querySelector('img').getAttribute('alt')).toBe('A red door');
	});

	it('leaves an empty alt when the image has none', () => {
		const el = zoomableSlideEl();

		applyModulaLightboxSlideAlt({ el, alt: '' });

		expect(el.querySelector('img').getAttribute('alt')).toBe('');
	});

	it('gives the image and its Panzoom clone the slide alt', () => {
		// Panzoom puts its `is-clone` copy first, before the image itself.
		const el = document.createElement('div');
		el.innerHTML =
			'<img class="f-panzoom__content is-clone" /><div><img class="f-panzoom__content" /></div>';
		for (const image of el.querySelectorAll('img')) {
			image.setAttribute('alt', CAPTION_HTML);
		}

		applyModulaLightboxSlideAlt({ el, alt: '' });

		expect(
			[...el.querySelectorAll('img')].map((image) =>
				image.getAttribute('alt')
			)
		).toEqual(['', '']);
	});

	it('ignores a slide without a Zoomable image, such as a video', () => {
		const el = document.createElement('div');

		expect(() =>
			applyModulaLightboxSlideAlt({ el, alt: '' })
		).not.toThrow();
		expect(() => applyModulaLightboxSlideAlt({})).not.toThrow();
	});
});
