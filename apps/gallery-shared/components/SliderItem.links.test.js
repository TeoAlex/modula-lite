/*
 * Seam: a slider slide's tile link. A gallery slider has no tile link: its
 * click mode is always "No link", because the slider is the viewer. A Pro
 * Slider album asks for "Go to URL" (album-frontend ticket 02), so its member
 * slides link as its grid tiles do. The settings-editor preview never renders
 * navigable tile links, as for `GalleryItem`.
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
import SliderItem from './SliderItem';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	imgAttributes: { width: 300, height: 200 },
	link: 'https://example.test/sea-page/',
	linkAttributes: { 'data-member': '5' },
};

/**
 * @param {Object} [lightbox] Overrides for `lightbox.*`.
 * @param {Object} [metadata] Gallery metadata.
 * @return {Object} Preloaded state of a slider gallery.
 */
function sliderState(lightbox = {}, metadata = {}) {
	return buildPreloadedState(
		{
			settings: {
				general: { type: 'slider' },
				lightbox: { lightbox: 'external-url', ...lightbox },
			},
			items: [item],
			metadata: { galleryId: 'slider-test', ...metadata },
		},
		null
	);
}

describe('SliderItem tile link', () => {
	let mount;
	let root;

	/**
	 * @param {Object} state  Preloaded state.
	 * @param {Object} config Config the slide renders with.
	 */
	function renderSlide(state, config) {
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					createElement(SliderItem, { itemData: item, config })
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

	it('renders no link on a gallery slider, whatever its click mode', () => {
		const state = sliderState();
		expect(state.gallery.config.lightbox).toBe('no-link');
		renderSlide(state, state.gallery.config);
		expect(mount.querySelector('.modula-item')).not.toBeNull();
		expect(mount.querySelectorAll('a')).toHaveLength(0);
	});

	it('links the slide when its config asks for "Go to URL"', () => {
		const state = sliderState();
		renderSlide(state, {
			...state.gallery.config,
			lightbox: 'external-url',
		});
		const link = mount.querySelector('a[data-member="5"]');
		expect(link).not.toBeNull();
		expect(link.getAttribute('href')).toBe(
			'https://example.test/sea-page/'
		);
	});

	it('renders no navigable link in the settings-editor preview', () => {
		const state = sliderState(
			{},
			{ displayContext: 'settings-editor-preview' }
		);
		renderSlide(state, {
			...state.gallery.config,
			lightbox: 'external-url',
		});
		expect(mount.querySelectorAll('a[href]')).toHaveLength(0);
	});
});
