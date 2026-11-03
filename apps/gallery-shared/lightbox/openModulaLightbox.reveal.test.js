/**
 * Seam: a slide's content becomes ready in the Fancybox v6 lightbox
 * (`Carousel.contentReady`, which replaces v5's `reveal`).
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

/** Fancybox's `CarouselState` const enum is not exported at runtime. */
const CAROUSEL_INIT = 0;
const CAROUSEL_READY = 1;

/**
 * Opens the lightbox and returns the `on` handlers it gave Fancybox.
 *
 * @param {Object} [lightboxOpts]
 * @param {Object} [context]
 * @return {Promise<Object>} Fancybox `on` handlers.
 */
async function openAndReadHandlers(lightboxOpts = {}, context = {}) {
	const { openModulaLightbox } = await import('./lightboxOpenFacade.session');
	openModulaLightbox(
		[
			{ src: 'https://example.com/a.jpg', opts: {} },
			{ src: 'https://example.com/b.jpg', opts: {} },
		],
		lightboxOpts,
		0,
		context
	);
	return Fancybox.show.mock.calls[0][1].on;
}

/**
 * A Fancybox instance on `pageIndex`, with protection on and a native zoom
 * session, whose slide `slideIndex` has just loaded its image.
 *
 * @param {{ pageIndex: number, slideIndex: number, state?: number }} args
 */
function lightboxWithLoadedSlide({
	pageIndex,
	slideIndex,
	state = CAROUSEL_READY,
}) {
	const container = document.createElement('div');
	container.innerHTML =
		'<div class="fancybox__slide"><div class="f-zoomable"><img class="f-panzoom__content" src="https://example.com/b.jpg"></div></div>';
	document.body.appendChild(container);
	const carousel = {
		getState: () => state,
		getPageIndex: () => pageIndex,
	};
	const fancybox = {
		getContainer: () => container,
		getCarousel: () => carousel,
		getSlide: () => null,
		option: (name) => name === 'modulaImagesProtected',
		modulaNativeZoom: { bindSlide: jest.fn() },
	};
	return { container, carousel, fancybox, slide: { index: slideIndex } };
}

describe('lightbox slide content ready', () => {
	let revealed;
	const onReveal = (event) => revealed.push(event.detail);

	beforeEach(() => {
		Fancybox.show.mockClear();
		window.matchMedia = jest.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
			addEventListener: jest.fn(),
			removeEventListener: jest.fn(),
		}));
		revealed = [];
		document.addEventListener('modula_fancybox_Carousel_reveal', onReveal);
	});

	afterEach(() => {
		document.removeEventListener(
			'modula_fancybox_Carousel_reveal',
			onReveal
		);
		document.body.innerHTML = '';
	});

	it('dispatches modula_fancybox_Carousel_reveal with the slide whose content is ready', async () => {
		const on = await openAndReadHandlers();
		const { carousel, fancybox, slide } = lightboxWithLoadedSlide({
			pageIndex: 0,
			slideIndex: 1,
		});

		on['Carousel.contentReady'](fancybox, carousel, slide);

		expect(revealed).toHaveLength(1);
		expect(revealed[0].fancybox).toBe(fancybox);
		expect(revealed[0].payload).toBe(slide);
	});

	it('protects and rebinds zoom on the current slide when its image loads after it was selected', async () => {
		const on = await openAndReadHandlers();
		const { container, carousel, fancybox, slide } =
			lightboxWithLoadedSlide({ pageIndex: 1, slideIndex: 1 });

		on['Carousel.contentReady'](fancybox, carousel, slide);

		expect(container.querySelector('.fancybox-protected')).not.toBeNull();
		expect(fancybox.modulaNativeZoom.bindSlide).toHaveBeenCalledTimes(1);
	});

	it('leaves the current slide alone when a neighbouring slide preloads', async () => {
		const on = await openAndReadHandlers();
		const { container, carousel, fancybox, slide } =
			lightboxWithLoadedSlide({ pageIndex: 0, slideIndex: 1 });

		on['Carousel.contentReady'](fancybox, carousel, slide);

		expect(container.querySelector('.fancybox-protected')).toBeNull();
		expect(fancybox.modulaNativeZoom.bindSlide).not.toHaveBeenCalled();
	});

	it('leaves the opening slide to Carousel.ready when its content is ready first', async () => {
		const on = await openAndReadHandlers();
		const { carousel, fancybox, slide } = lightboxWithLoadedSlide({
			pageIndex: 0,
			slideIndex: 0,
			state: CAROUSEL_INIT,
		});

		on['Carousel.contentReady'](fancybox, carousel, slide);

		expect(fancybox.modulaNativeZoom.bindSlide).not.toHaveBeenCalled();
		expect(revealed).toHaveLength(1);
	});

	it('adds no zoom or protection in the editor preview', async () => {
		const on = await openAndReadHandlers({}, { editorPreview: true });
		const { container, carousel, fancybox, slide } =
			lightboxWithLoadedSlide({ pageIndex: 1, slideIndex: 1 });

		on['Carousel.contentReady'](fancybox, carousel, slide);

		expect(container.querySelector('.fancybox-protected')).toBeNull();
		expect(fancybox.modulaNativeZoom.bindSlide).not.toHaveBeenCalled();
		expect(revealed).toHaveLength(1);
	});

	it("still calls the caller's own Carousel.contentReady handler", async () => {
		const callerHandler = jest.fn();
		const on = await openAndReadHandlers({
			on: { 'Carousel.contentReady': callerHandler },
		});
		const { carousel, fancybox, slide } = lightboxWithLoadedSlide({
			pageIndex: 0,
			slideIndex: 1,
		});

		on['Carousel.contentReady'](fancybox, carousel, slide);

		expect(callerHandler).toHaveBeenCalledWith(fancybox, carousel, slide);
	});
});
