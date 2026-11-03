/*
 * Seam: a visitor Showcase slide inside a lightbox host. A side photo's
 * click, Enter or Space only centres it; the lightbox, or the photo's custom
 * link, opens from the centre photo (editor-qa ticket 25). The host listens
 * natively, as `bindModulaGalleryLightbox` does on the gallery.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { createGalleryStore } from '../../store';
import { buildPreloadedState } from '../../utils/preloadState';
import { bindModulaLightboxActivation } from '../../lightbox/bindModulaLightboxActivation';
import { resolveModulaLightboxClickLink } from '../../lightbox/modulaGalleryLightbox';
import ShowcaseSlide from './ShowcaseSlide';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	link: 'https://example.test/custom',
	imgAttributes: { width: 300, height: 200 },
};

const state = buildPreloadedState(
	{
		settings: { general: { type: 'showcase' } },
		items: [item],
		metadata: { galleryId: 'showcase-side-click-test', displayContext: '' },
	},
	null
);

const SIDE_LIGHTBOX = { isActive: false, lightbox: 'fancybox' };
const CENTRE_LIGHTBOX = { isActive: true, lightbox: 'fancybox' };

describe('ShowcaseSlide side photo activation', () => {
	let mount;
	let root;
	let host;
	let unbind;
	let onSelect;
	let activate;

	/**
	 * @param {Object}  options
	 * @param {boolean} options.isActive Whether the slide is the centre photo.
	 * @param {string}  options.lightbox The gallery's click mode.
	 */
	async function renderSlide({ isActive, lightbox }) {
		await act(async () => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(
						'div',
						{ className: 'lightbox-host' },
						createElement(ShowcaseSlide, {
							itemKey: '5',
							itemData: item,
							config: { ...state.gallery.config, lightbox },
							width: 300,
							height: 200,
							isActive,
							lazy: false,
							onSelect,
						})
					)
				)
			);
		});
		host = mount.querySelector('.lightbox-host');
		unbind = bindModulaLightboxActivation(host, {
			config: () => ({ lightbox: 'fancybox' }),
			resolveLink: (event) => resolveModulaLightboxClickLink(event, host),
			activate,
		});
		return mount.querySelector('.modula-item-link');
	}

	/**
	 * @param {Element} link
	 * @return {boolean} Whether the browser may follow the link.
	 */
	function click(link) {
		let followed;
		act(() => {
			followed = link.dispatchEvent(
				new window.MouseEvent('click', {
					bubbles: true,
					cancelable: true,
				})
			);
		});
		return followed;
	}

	/**
	 * @param {Element} link
	 * @param {string}  key
	 */
	function press(link, key) {
		act(() => {
			link.dispatchEvent(
				new window.KeyboardEvent('keydown', {
					key,
					bubbles: true,
					cancelable: true,
				})
			);
		});
	}

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
		onSelect = jest.fn();
		activate = jest.fn();
	});

	afterEach(() => {
		unbind?.();
		act(() => root.unmount());
		mount.remove();
	});

	it('centres a side photo on click without opening the lightbox', async () => {
		const link = await renderSlide(SIDE_LIGHTBOX);
		expect(click(link)).toBe(false);
		expect(onSelect).toHaveBeenCalledTimes(1);
		expect(activate).not.toHaveBeenCalled();
	});

	it('opens the lightbox from the centre photo', async () => {
		const link = await renderSlide(CENTRE_LIGHTBOX);
		click(link);
		expect(activate).toHaveBeenCalledTimes(1);
		expect(activate.mock.calls[0][0]).toBe(link);
	});

	it('centres a side photo on Enter and Space without opening the lightbox', async () => {
		const link = await renderSlide(SIDE_LIGHTBOX);
		press(link, 'Enter');
		press(link, ' ');
		expect(onSelect).toHaveBeenCalledTimes(2);
		expect(activate).not.toHaveBeenCalled();
	});

	it('opens the lightbox on Enter from the centre photo', async () => {
		const link = await renderSlide(CENTRE_LIGHTBOX);
		press(link, 'Enter');
		expect(activate).toHaveBeenCalledTimes(1);
		expect(activate.mock.calls[0][1]).toEqual({ openedViaKeyboard: true });
	});

	it("keeps a side photo's touchend from the lightbox's double-tap gate", async () => {
		const link = await renderSlide(SIDE_LIGHTBOX);
		const hostTouchEnd = jest.fn();
		host.addEventListener('touchend', hostTouchEnd);
		act(() => {
			link.dispatchEvent(
				new window.Event('touchend', {
					bubbles: true,
					cancelable: true,
				})
			);
		});
		expect(hostTouchEnd).not.toHaveBeenCalled();
	});

	it('follows a custom link only from the centre photo', async () => {
		const side = await renderSlide({
			isActive: false,
			lightbox: 'external-url',
		});
		expect(side.classList.contains('modula-simple-link')).toBe(true);
		expect(click(side)).toBe(false);
		expect(onSelect).toHaveBeenCalledTimes(1);

		unbind();
		const centre = await renderSlide({
			isActive: true,
			lightbox: 'external-url',
		});
		expect(click(centre)).toBe(true);
		expect(activate).not.toHaveBeenCalled();
	});
});
