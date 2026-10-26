/*
 * Seam: a host's own content for image tiles (`GalleryItemContentContext`).
 * A host such as Pro's Album visitor frontend draws a tile's content itself
 * (an album's classic hover effect, in the album template's markup) inside
 * the gallery's tile, which keeps its layout, classes and the host's chrome.
 * The host gets the link the gallery would draw, to put where its markup
 * needs it. The gallery provides none, so its tiles do not change.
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
import { GalleryItemContentContext } from '../context/GalleryItemContentContext';
import GalleryItem from './GalleryItem';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const item = {
	id: 5,
	title: 'Sea',
	src: 'https://example.test/sea-300x200.jpg',
	url: 'https://example.test/sea.jpg',
	link: 'https://example.test/sea/',
	linkAttributes: { 'data-host-member': '5' },
	itemClasses: ['modula-item', 'host-tile'],
	imgAttributes: { width: 300, height: 200 },
};

/**
 * @param {string} contentPlacement `inside-image` or `below-image`.
 * @return {Object} Preloaded state of a grid gallery whose tiles go to their URL.
 */
function gridState(contentPlacement) {
	return buildPreloadedState(
		{
			settings: {
				general: { type: 'grid' },
				captions: { contentPlacement },
				lightbox: { lightbox: 'external-url' },
			},
			items: [item],
			metadata: { galleryId: 'content-test' },
		},
		null
	);
}

/** @type {Array<{ item: Object, link: Object|null }>} */
let hostCalls = [];

/**
 * @param {Object}            tileItem The tile's item.
 * @param {{ link: ?Object }} tile     The link the gallery would draw.
 * @return {import('react').ReactNode} The host's content for the tile.
 */
function hostContent(tileItem, tile) {
	hostCalls.push({ item: tileItem, link: tile.link });
	return createElement(
		'div',
		{ className: 'host-content' },
		tile.link ? createElement('a', { ...tile.link }) : null,
		`Item ${tileItem.id}`
	);
}

/**
 * @param {Object} itemData Tile item.
 * @return {import('react').ReactNode} The host's chrome for the tile.
 */
function hostChrome(itemData) {
	return createElement('span', { className: 'host-chrome' }, itemData.id);
}

describe('GalleryItem host content', () => {
	let mount;
	let root;

	/**
	 * @param {Object}        state           Preloaded state.
	 * @param {Function|null} [renderContent] The host's content; none by default.
	 */
	function renderTile(state, renderContent = null) {
		const tile = createElement(GalleryItem, {
			itemData: item,
			catalogIndex: 0,
			config: state.gallery.config,
		});
		const withChrome = createElement(
			GalleryItemChromeContext.Provider,
			{ value: hostChrome },
			tile
		);
		act(() => {
			root.render(
				createElement(
					Provider,
					{ store: createGalleryStore(state) },
					renderContent
						? createElement(
								GalleryItemContentContext.Provider,
								{ value: renderContent },
								withChrome
							)
						: withChrome
				)
			);
		});
	}

	beforeEach(() => {
		hostCalls = [];
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	it('keeps the gallery tile without a host', () => {
		renderTile(gridState('inside-image'));
		expect(
			mount.querySelector('.modula-item > .modula-item-hover-media')
		).not.toBeNull();
		expect(mount.querySelector('.host-content')).toBeNull();
	});

	it("draws the host's content in the gallery tile, in place of its link, media and text, with the host's chrome after it", () => {
		renderTile(gridState('inside-image'), hostContent);
		const tile = mount.querySelector('.modula-item');
		expect(tile.classList.contains('host-tile')).toBe(true);
		expect(tile.getAttribute('data-modula-image-id')).toBe('5');
		expect(Array.from(tile.children, (child) => child.className)).toEqual([
			'host-content',
			'host-chrome',
		]);
		expect(tile.querySelector('.modula-item-hover-media')).toBeNull();
		expect(tile.querySelector('.figc')).toBeNull();
	});

	it('hands the host the link the gallery would draw', () => {
		renderTile(gridState('inside-image'), hostContent);
		expect(hostCalls.length).toBeGreaterThan(0);
		const { item: tileItem, link } = hostCalls[hostCalls.length - 1];
		expect(tileItem.id).toBe(5);
		expect(link).toEqual(
			expect.objectContaining({
				href: 'https://example.test/sea/',
				'data-host-member': '5',
				'aria-label': 'Sea',
			})
		);
		const anchor = mount.querySelector('.host-content > a');
		expect(anchor.getAttribute('href')).toBe('https://example.test/sea/');
		expect(anchor.classList.contains('modula-item-link')).toBe(true);
	});

	it('leaves a tile whose text sits under the image to the gallery', () => {
		renderTile(gridState('below-image'), hostContent);
		expect(mount.querySelector('.host-content')).toBeNull();
		expect(
			mount.querySelector('.modula-item-below-caption')
		).not.toBeNull();
	});
});
