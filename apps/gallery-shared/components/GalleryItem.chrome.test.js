/*
 * Seam: a host's chrome on image tiles (`GalleryItemChromeContext`). A host
 * such as Pro's Album visitor frontend draws its own element on each tile,
 * above the image, with the image under the text placement either way. The
 * gallery provides none, so its tiles do not change.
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
import GalleryItem from './GalleryItem';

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
 * @param {string} contentPlacement `inside-image` or `below-image`.
 * @return {Object} Preloaded state of a grid gallery.
 */
function gridState(contentPlacement) {
	return buildPreloadedState(
		{
			settings: {
				general: { type: 'grid' },
				captions: { contentPlacement },
			},
			items: [item],
			metadata: { galleryId: 'chrome-test' },
		},
		null
	);
}

/**
 * @param {Object} itemData Tile item.
 * @return {import('react').ReactNode} The host's chrome for the tile.
 */
function hostChrome(itemData) {
	return createElement(
		'span',
		{ className: 'host-chrome' },
		`Item ${itemData.id}`
	);
}

describe('GalleryItem host chrome', () => {
	let mount;
	let root;

	/**
	 * @param {Object}        state          Preloaded state.
	 * @param {Function|null} [renderChrome] The host's chrome; none by default.
	 */
	function renderTile(state, renderChrome = null) {
		const tile = createElement(GalleryItem, {
			itemData: item,
			catalogIndex: 0,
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
								tile
							)
						: tile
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

	it('draws nothing of its own on a gallery tile', () => {
		renderTile(gridState('inside-image'));
		expect(mount.querySelector('.modula-item')).not.toBeNull();
		expect(mount.querySelector('.host-chrome')).toBeNull();
	});

	it("draws the host's chrome on the tile, after the image, with the text on the image", () => {
		renderTile(gridState('inside-image'), hostChrome);
		const chrome = mount.querySelector('.modula-item > .host-chrome');
		expect(chrome).not.toBeNull();
		expect(chrome.textContent).toBe('Item 5');
		// Outside the media shell, so "Zoom on hover" does not scale it.
		expect(
			mount.querySelector('.modula-item-hover-media .host-chrome')
		).toBeNull();
		expect(
			chrome.previousElementSibling.classList.contains(
				'modula-item-hover-media'
			)
		).toBe(true);
	});

	it("draws the host's chrome over the image, not on the caption, with the text under the image", () => {
		renderTile(gridState('below-image'), hostChrome);
		const chrome = mount.querySelector(
			'.modula-item-image-area > .host-chrome'
		);
		expect(chrome).not.toBeNull();
		expect(
			mount.querySelector('.modula-item-below-caption .host-chrome')
		).toBeNull();
	});
});
