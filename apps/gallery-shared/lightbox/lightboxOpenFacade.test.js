/**
 * Seam: lightbox open facade — bind / open / close / active-for-gallery.
 *
 * @jest-environment jsdom
 */

jest.mock('@fancyapps/ui/dist/fancybox/fancybox.js', () => ({
	Fancybox: {
		show: jest.fn(() => ({
			getContainer: () => null,
			getCarousel: () => null,
		})),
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

describe('lightbox open facade', () => {
	beforeEach(() => {
		Fancybox.show.mockClear();
		Fancybox.close.mockClear();
		window.matchMedia = jest.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
			addEventListener: jest.fn(),
			removeEventListener: jest.fn(),
			addListener: jest.fn(),
			removeListener: jest.fn(),
			dispatchEvent: jest.fn(),
		}));
	});

	it('exposes bind surface without loader/prepare; session adds open/close', async () => {
		const bindFacade = await import('./lightboxOpenFacade');
		const session = await import('./lightboxOpenFacade.session');

		expect(typeof bindFacade.bindModulaGalleryLightbox).toBe('function');
		expect(typeof bindFacade.openModulaGalleryLightboxAtRoot).toBe(
			'function'
		);
		expect(typeof bindFacade.useModulaGalleryLightbox).toBe('function');
		expect(bindFacade.openModulaLightbox).toBeUndefined();
		expect(bindFacade.loadModulaLightboxModule).toBeUndefined();
		expect(bindFacade.prepareModulaLightboxV6).toBeUndefined();

		expect(typeof session.openModulaLightbox).toBe('function');
		expect(typeof session.closeModulaLightbox).toBe('function');
		expect(typeof session.isModulaLightboxActiveForGalleryElement).toBe(
			'function'
		);
		expect(session.openModulaGalleryLightboxAtRoot).toBeUndefined();
		expect(session.loadModulaLightboxModule).toBeUndefined();
		expect(session.prepareModulaLightboxV6).toBeUndefined();
	});

	it('openModulaLightbox shows Fancybox with slides and start index', async () => {
		const { openModulaLightbox, closeModulaLightbox } = await import(
			'./lightboxOpenFacade.session'
		);

		const slides = [
			{ src: 'https://example.com/a.jpg', opts: {} },
			{ src: 'https://example.com/b.jpg', opts: {} },
		];
		const host = document.createElement('div');
		host.className = 'modula modula-gallery';

		openModulaLightbox(slides, {}, 1, {
			galleryHostEl: host,
			openedViaKeyboard: false,
		});

		expect(Fancybox.show).toHaveBeenCalledTimes(1);
		const [shownSlides, shownOpts] = Fancybox.show.mock.calls[0];
		expect(shownSlides).toHaveLength(2);
		expect(shownSlides[0].src).toBe('https://example.com/a.jpg');
		expect(shownOpts.startIndex).toBe(1);
		// Pointer opens skip placeFocusBack so :focus-within hover does not stick.
		expect(shownOpts.placeFocusBack).toBe(false);

		closeModulaLightbox();
		expect(Fancybox.close).toHaveBeenCalled();
	});

	describe('grid image decoded at thumbnail size (Safari, support #51396)', () => {
		const fullUrl = 'https://example.com/seeds-02.jpg?mip=1';

		/**
		 * @param {number} naturalWidth Width the browser decoded the grid image at.
		 * @return {HTMLElement} Gallery host whose tile shares the slide URL.
		 */
		function renderSharedUrlGallery(naturalWidth) {
			const host = document.createElement('div');
			host.className = 'modula modula-gallery';
			host.innerHTML = `<div class="modula-item"><a class="modula-item-link" data-image-id="42"></a><img class="pic wp-image-42" src="${fullUrl}" width="1200"></div>`;
			const img = host.querySelector('img.pic');
			Object.defineProperty(img, 'naturalWidth', { value: naturalWidth });
			Object.defineProperty(img, 'complete', { value: true });
			return host;
		}

		/**
		 * @param {HTMLElement} host
		 * @param {Object}      [context]
		 * @return {Promise<Object>} The slide Fancybox received.
		 */
		async function openAndReadShownSlide(host, context = {}) {
			const { openModulaLightbox, closeModulaLightbox } = await import(
				'./lightboxOpenFacade.session'
			);
			openModulaLightbox(
				[{ src: fullUrl, opts: { image_id: '42', thumb: fullUrl } }],
				{},
				0,
				{ galleryHostEl: host, ...context }
			);
			const [shownSlides] = Fancybox.show.mock.calls[0];
			closeModulaLightbox();
			return shownSlides[0];
		}

		it('leaves a correctly decoded slide unchanged', async () => {
			const slide = await openAndReadShownSlide(
				renderSharedUrlGallery(1200)
			);

			expect(slide.src).toBe(fullUrl);
			expect(slide.downloadSrc).toBeUndefined();
		});

		it('displays an undersized slide from a fresh URL and downloads the original', async () => {
			const slide = await openAndReadShownSlide(
				renderSharedUrlGallery(255)
			);

			expect(slide.src).toBe(`${fullUrl}&modula-fresh=1`);
			expect(slide.downloadSrc).toBe(fullUrl);
			expect(slide.thumbSrc).toBe(fullUrl);
			expect(slide.image_id).toBe('42');
		});

		it('leaves the editor preview unchanged', async () => {
			const slide = await openAndReadShownSlide(
				renderSharedUrlGallery(255),
				{ editorPreview: true }
			);

			expect(slide.src).toBe(fullUrl);
		});
	});

	it('opens the selected video identity when column DOM order differs from catalog order', async () => {
		const { openModulaGalleryLightboxFromClick } = await import(
			'./modulaGalleryLightbox'
		);
		const host = document.createElement('div');
		host.className = 'modula modula-gallery';
		// Masonry columns may expose the third catalog item second in the DOM.
		host.innerHTML = [
			'video_template_1',
			'video_template_3',
			'video_template_2',
		]
			.map(
				(id) =>
					`<div class="modula-item"><a class="modula-item-link" data-image-id="${id}"><img class="pic" src="https://example.com/poster.jpg"></a></div>`
			)
			.join('');
		document.body.appendChild(host);
		try {
			await openModulaGalleryLightboxFromClick({
				rootEl: host,
				clickedLink: host.querySelector(
					'[data-image-id="video_template_3"]'
				),
				config: { lightbox: 'fancybox' },
				items: [1, 2, 3].map((id) => ({
					id: `video_template_${id}`,
					video_template: 1,
					video_url: `https://example.com/${id}.mp4`,
					src: 'https://example.com/poster.jpg',
				})),
			});
			const [slides, options] = Fancybox.show.mock.calls[0];
			expect(slides[options.startIndex].src).toBe(
				'https://example.com/3.mp4'
			);
		} finally {
			host.remove();
		}
	});

	it('tracks active gallery host until close', async () => {
		const {
			openModulaLightbox,
			closeModulaLightbox,
			isModulaLightboxActiveForGalleryElement,
		} = await import('./lightboxOpenFacade.session');

		const gallery = document.createElement('div');
		gallery.className = 'modula modula-gallery';
		const host = document.createElement('div');
		gallery.appendChild(host);

		const other = document.createElement('div');
		other.className = 'modula modula-gallery';

		openModulaLightbox(
			[{ src: 'https://example.com/a.jpg', opts: {} }],
			{},
			0,
			{
				galleryHostEl: host,
			}
		);

		expect(isModulaLightboxActiveForGalleryElement(gallery)).toBe(true);
		expect(isModulaLightboxActiveForGalleryElement(host)).toBe(true);
		expect(isModulaLightboxActiveForGalleryElement(other)).toBe(false);

		closeModulaLightbox();
		expect(isModulaLightboxActiveForGalleryElement(gallery)).toBe(false);
	});

	it('preserves the first selected item across concurrent galleries', async () => {
		const { openModulaGalleryLightboxAtRoot } = await import(
			'./lightboxOpenFacade'
		);
		const host = document.createElement('div');
		host.className = 'modula modula-gallery';
		host.innerHTML = [1, 2]
			.map(
				(index) =>
					`<div class="modula-item"><a class="modula-item-link"><img class="pic" src="https://example.com/${index}.jpg"></a></div>`
			)
			.join('');
		document.body.appendChild(host);
		let resolveItems;
		const items = new Promise((resolve) => {
			resolveItems = resolve;
		});
		const config = { lightbox: 'fancybox' };
		const first = openModulaGalleryLightboxAtRoot(host, config, 1, {
			resolveItems: () => items,
			settings: { lightbox: { toolbar: false, showNavigation: false } },
		});
		const other = host.cloneNode(true);
		document.body.appendChild(other);
		const repeated = openModulaGalleryLightboxAtRoot(other, config, 0);
		resolveItems([]);
		await Promise.all([first, repeated]);
		expect(Fancybox.show).toHaveBeenCalledTimes(1);
		expect(Fancybox.show.mock.calls[0][1].startIndex).toBe(1);
		expect(Fancybox.show.mock.calls[0][1].Carousel.Toolbar.enabled).toBe(
			false
		);
		host.remove();
		other.remove();
	});

	it.each(['close', 'unbind', 'destroy'])(
		'cancels a pending action on %s without opening a stale session',
		async (action) => {
			const facade = await import('./lightboxOpenFacade');
			const host = document.createElement('div');
			host.className = 'modula modula-gallery';
			host.innerHTML =
				'<div class="modula-item"><a class="modula-item-link"><img class="pic" src="https://example.com/1.jpg"></a></div>';
			document.body.appendChild(host);
			let release;
			const items = new Promise((resolve) => {
				release = resolve;
			});
			const config = { lightbox: 'fancybox' };
			const child = document.createElement('div');
			host.appendChild(child);
			const unbind = facade.bindModulaGalleryLightbox(child, config);
			const opening = facade.openModulaGalleryLightboxAtRoot(
				host,
				config,
				0,
				{ resolveItems: () => items }
			);
			if (action === 'close') {
				facade.closeModulaLightbox();
			}
			if (action === 'unbind') {
				unbind();
			}
			if (action === 'destroy') {
				facade.cancelModulaGalleryLightboxOpen(host);
			}
			release([]);
			expect(await opening).toBe(false);
			expect(Fancybox.show).not.toHaveBeenCalled();
			unbind();
			host.remove();
		}
	);
});
