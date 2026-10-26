/**
 * Seam: the native lightbox zoom binds to the current slide's image.
 *
 * @jest-environment jsdom
 */

import { attachModulaNativeLightboxZoom } from './modulaNativeLightboxZoom';

/**
 * A lightbox whose earlier slides stay in the DOM before the current one,
 * as Fancybox v6 keeps neighbours attached.
 *
 * @param {number} currentIndex
 */
function lightboxOnSlide(currentIndex) {
	const container = document.createElement('div');
	const slides = [0, 1, 2].map((index) => {
		const el = document.createElement('div');
		el.className = 'fancybox__slide f-zoomable';
		el.innerHTML = `<div class="f-panzoom__viewport"><img class="f-panzoom__content" src="https://example.com/${index}.jpg"></div>`;
		container.appendChild(el);
		return { index, el, type: 'image' };
	});
	document.body.appendChild(container);
	const fancybox = {
		getContainer: () => container,
		getSlide: () => slides[currentIndex],
		option: (name) =>
			name === 'mzoom' ? { zoomType: 'window', zoomOnHover: 1 } : null,
	};
	const imageOf = (index) => slides[index].el.querySelector('img');
	return { fancybox, imageOf };
}

describe('native lightbox zoom', () => {
	beforeEach(() => {
		window.matchMedia = jest.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
		}));
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it("binds to the current slide's image, not an earlier slide's", () => {
		const { fancybox, imageOf } = lightboxOnSlide(2);

		attachModulaNativeLightboxZoom(fancybox);
		imageOf(0).dispatchEvent(new Event('load'));
		imageOf(2).dispatchEvent(new Event('load'));

		expect(imageOf(2).classList).toContain('modula-native-zoom-image');
		expect(imageOf(0).classList).not.toContain('modula-native-zoom-image');
	});
});
