/**
 * Seam: the lightbox opener sizes each image slide's caption to the image
 * whenever Fancybox reports that the image's displayed size may have changed.
 *
 * @jest-environment jsdom
 */

jest.mock('@fancyapps/ui/dist/fancybox/fancybox.js', () => ({
	Fancybox: {
		show: jest.fn(() => null),
		close: jest.fn(),
	},
}));

jest.mock('@fancyapps/ui/dist/fancybox/fancybox.hash.js', () => ({
	Hash: { setup: jest.fn() },
}));

jest.mock('dompurify', () => ({
	__esModule: true,
	default: {
		sanitize: (html) => html,
	},
}));

jest.mock('./modulaLightboxStyles', () => ({}));

import { Fancybox } from '@fancyapps/ui/dist/fancybox/fancybox.js';

/**
 * Opens the lightbox and returns the `on` handlers it gave Fancybox.
 *
 * @param {Object} [lightboxOpts]
 * @return {Promise<Object>} Fancybox `on` handlers.
 */
async function openAndReadHandlers(lightboxOpts = {}) {
	const { openModulaLightbox } = await import('./lightboxOpenFacade.session');
	openModulaLightbox(
		[{ src: 'https://example.com/a.jpg', opts: {} }],
		lightboxOpts,
		0,
		{}
	);
	return Fancybox.show.mock.calls[0][1].on;
}

/**
 * An image slide with a caption whose Panzoom wrapper renders `imageWidth` wide.
 *
 * @param {number} imageWidth
 * @return {Object} Fancybox slide.
 */
function imageSlide(imageWidth) {
	const el = document.createElement('div');
	el.innerHTML = '<div class="f-panzoom__wrapper"></div>';
	const wrapper = el.firstElementChild;
	wrapper.getBoundingClientRect = () => ({ width: imageWidth });
	const captionEl = document.createElement('div');
	captionEl.className = 'f-caption';
	el.appendChild(captionEl);
	return {
		index: 0,
		el,
		captionEl,
		panzoomRef: { getWrapper: () => wrapper },
	};
}

describe('lightbox caption width', () => {
	beforeEach(() => {
		Fancybox.show.mockClear();
		window.matchMedia = jest.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
			addEventListener: jest.fn(),
			removeEventListener: jest.fn(),
		}));
	});

	it.each([
		'Carousel.attachSlideEl',
		'Carousel.panzoom:ready',
		'Carousel.panzoom:refresh',
	])('fits the caption to the image on %s', async (eventName) => {
		const on = await openAndReadHandlers();
		const slide = imageSlide(360);

		on[eventName]({}, {}, slide);

		expect(slide.captionEl.style.width).toBe('360px');
	});

	it.each(['Carousel.panzoom:ready', 'Carousel.panzoom:refresh'])(
		"still calls the caller's own %s handler",
		async (eventName) => {
			const callerHandler = jest.fn();
			const on = await openAndReadHandlers({
				on: { [eventName]: callerHandler },
			});
			const slide = imageSlide(360);

			on[eventName]({}, {}, slide);

			expect(callerHandler).toHaveBeenCalledWith({}, {}, slide);
		}
	);
});
