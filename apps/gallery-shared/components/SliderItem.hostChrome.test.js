/*
 * Seam: a host's chrome on a slider slide (`GalleryItemChromeContext`). A
 * host such as Pro's Album visitor frontend draws its own element on each
 * slide's image (a member's download button), once; the gallery provides
 * none, so its slides do not change.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Provider } from 'react-redux';
import { createGalleryStore } from '../store';
import { buildPreloadedState } from '../utils/preloadState';
import { GalleryItemChromeContext } from '../context/GalleryItemChromeContext';
import SliderItem from './SliderItem';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	imgAttributes: { width: 300, height: 200 },
};

/**
 * @param {Object} slider `slider.*` settings.
 * @return {Object} Preloaded state of a slider at the visitor.
 */
function sliderState(slider) {
	return buildPreloadedState(
		{
			settings: { general: { type: 'slider' }, slider },
			items: [item],
			metadata: { galleryId: 'slide-host-chrome-test' },
		},
		null
	);
}

/**
 * @param {Object} itemData Slide item.
 * @return {import('react').ReactNode} The host's chrome for the slide.
 */
function hostChrome(itemData) {
	return createElement(
		'span',
		{ className: 'host-chrome' },
		`Item ${itemData.id}`
	);
}

describe('SliderItem host chrome', () => {
	let mount;
	let root;

	/**
	 * @param {Object}        slider         `slider.*` settings.
	 * @param {Function|null} [renderChrome] The host's chrome; none by default.
	 */
	function renderSlide(slider, renderChrome = null) {
		const state = sliderState(slider);
		const slide = createElement(SliderItem, {
			itemData: item,
			config: state.gallery.config,
		});
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					renderChrome
						? createElement(
								GalleryItemChromeContext.Provider,
								{ value: renderChrome },
								slide
							)
						: slide
				)
			);
		});
	}

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	it.each([
		['without a caption', { imageInfo: false }],
		[
			'with its caption on the image',
			{ imageInfo: true, imageInfoPosition: 'bot_inside' },
		],
	])(
		"draws a host's chrome once on a slide %s, on its image",
		(label, slider) => {
			renderSlide(slider, hostChrome);
			const chrome = mount.querySelectorAll('.host-chrome');
			expect(chrome).toHaveLength(1);
			expect(chrome[0].textContent).toBe('Item 5');
			expect(
				chrome[0].closest('.modula-slider-image-wrapper')
			).not.toBeNull();
		}
	);

	it('keeps a gallery slide without chrome', () => {
		renderSlide({ imageInfo: false });
		expect(mount.querySelector('.host-chrome')).toBeNull();
		expect(mount.querySelector('.f-carousel__slide')).not.toBeNull();
	});
});
