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
		expect(typeof session.openModulaGalleryLightboxAtRoot).toBe('function');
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
});
